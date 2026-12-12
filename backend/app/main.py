from __future__ import annotations

import asyncio
import io
import re
import secrets
import string
import time
import uuid
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

import qrcode
from fastapi import (
    Depends,
    FastAPI,
    File,
    Form,
    Header,
    HTTPException,
    Request,
    Response,
    UploadFile,
)
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel

from .analyzer import PdfAnalysisError, analyze_pdf_bytes
from .config import Settings
from .conversion import ConversionError, convert_docx_to_pdf
from .db import OrderStore, new_expiry


class VoucherRequest(BaseModel):
    code: str


class CompleteRequest(BaseModel):
    success: bool
    error: str | None = None
    # How many copies the agent managed to spool before failing (partial
    # print), so a reprint can skip the ones already printed.
    printed_copies: int | None = None


class WebhookRequest(BaseModel):
    order_id: str
    status: str


def _parse_page_spec(spec: str, total_pages: int) -> list[int]:
    """Parse '1-3,5' into sorted unique page numbers. Empty = all pages."""
    spec = spec.strip()
    if not spec:
        return list(range(1, total_pages + 1))
    if len(spec) > 200:
        raise ValueError("Rentang halaman terlalu panjang.")
    selected: set[int] = set()
    for part in spec.split(","):
        part = part.strip()
        if not part:
            continue
        match = re.fullmatch(r"(\d+)(?:\s*-\s*(\d+))?", part)
        if match is None:
            raise ValueError(f"Rentang halaman tidak valid: {part}")
        start = int(match.group(1))
        end = int(match.group(2) or start)
        if start < 1 or end < start:
            raise ValueError(f"Rentang halaman tidak valid: {part}")
        if end > total_pages:
            raise ValueError(f"Halaman {end} melebihi total {total_pages}.")
        selected.update(range(start, end + 1))
    if not selected:
        raise ValueError("Pilih minimal satu halaman.")
    return sorted(selected)


def _format_page_spec(pages: list[int]) -> str:
    """Compress [1,2,3,5] into '1-3,5' for SumatraPDF print-settings."""
    parts: list[str] = []
    start = prev = pages[0]
    for page in pages[1:]:
        if page == prev + 1:
            prev = page
            continue
        parts.append(str(start) if start == prev else f"{start}-{prev}")
        start = prev = page
    parts.append(str(start) if start == prev else f"{start}-{prev}")
    return ",".join(parts)


_VALID_ORIENTATIONS = {"auto", "portrait", "landscape"}


def _apply_print_options(
    result: Any,
    page_range: str,
    orientation: str,
    force_bw: bool,
    settings: Settings,
) -> dict[str, Any]:
    """Apply page range, orientation, and force_bw pricing to an analysis result."""
    clean_orientation = (orientation or "auto").strip().lower()
    if clean_orientation not in _VALID_ORIENTATIONS:
        raise ValueError("Orientasi harus 'auto', 'portrait', atau 'landscape'.")
    selected = _parse_page_spec(page_range, result.total_pages)
    selected_set = set(selected)
    selected_pages = [page for page in result.pages if page.page in selected_set]
    if force_bw:
        bw_pages = len(selected_pages)
        color_pages = 0
        price_per_copy = bw_pages * settings.price_bw_idr
    else:
        bw_pages = sum(1 for page in selected_pages if page.type == "bw")
        color_pages = sum(1 for page in selected_pages if page.type == "color")
        price_per_copy = sum(page.price_idr for page in selected_pages)
    pages = [
        {
            **page.__dict__,
            "included": page.page in selected_set,
            "effective_type": "bw" if force_bw else page.type,
            "effective_price_idr": settings.price_bw_idr if force_bw else page.price_idr,
        }
        for page in result.pages
    ]
    return {
        "total_pages": result.total_pages,
        "selected_pages": len(selected),
        "page_spec": _format_page_spec(selected) if page_range.strip() else None,
        "orientation": clean_orientation,
        "force_bw": bool(force_bw),
        "bw_pages": bw_pages,
        "color_pages": color_pages,
        "total_price_idr": price_per_copy,
        "pages": pages,
    }


def _public_order(order: dict[str, Any], settings: Settings) -> dict[str, Any]:
    """Order as the frontend sees it: never leak the server file path."""
    return {
        "id": order["id"],
        "code": order["code"],
        "filename": order["filename"],
        "total_pages": order["total_pages"],
        "selected_pages": order.get("selected_pages", order["total_pages"]),
        "page_spec": order.get("page_spec"),
        "orientation": order.get("orientation", "auto"),
        "force_bw": bool(order.get("force_bw", 0)),
        "bw_pages": order["bw_pages"],
        "color_pages": order["color_pages"],
        "copies": order["copies"],
        "printed_copies": order.get("printed_copies", 0),
        "pricing": {
            "bw_idr": settings.price_bw_idr,
            "color_idr": settings.price_color_idr,
        },
        "price_per_copy_idr": order["price_per_copy_idr"],
        "total_price_idr": order["total_price_idr"],
        "status": order["status"],
        "payment_method": order["payment_method"],
        "last_error": order["last_error"],
        "pages": order["pages"],
        "created_at": order["created_at"],
        "expires_at": order["expires_at"],
        "paid_at": order["paid_at"],
        "printed_at": order["printed_at"],
    }


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings.from_env()
    settings.storage_dir.mkdir(parents=True, exist_ok=True)
    store = OrderStore(settings.database_path)

    # Simple per-IP upload rate limit (in-memory; single-process kiosk).
    upload_hits: dict[str, deque[float]] = defaultdict(deque)

    def check_rate_limit(request: Request) -> None:
        ip = request.client.host if request.client else "unknown"
        now = time.monotonic()
        hits = upload_hits[ip]
        while hits and hits[0] < now - 3600:
            hits.popleft()
        if len(hits) >= 60:
            raise HTTPException(
                status_code=429, detail="Terlalu banyak upload. Coba lagi nanti."
            )
        hits.append(now)
        # Keep the per-IP table from growing without bound over a long day.
        if len(upload_hits) > 1024:
            for key in [k for k, value in upload_hits.items() if not value]:
                del upload_hits[key]

    def cleanup_expired() -> None:
        # A claimed job whose agent never reported back must not stay in
        # PRINTING forever; move it to FAILED so it can be reprinted.
        store.reclaim_stale_printing(settings.printing_lease_minutes)
        # Files are deleted once an order leaves its active window: unpaid
        # past TTL, or failed past the reprint retention window.
        expired = store.expire_unpaid() + store.expire_failed(
            settings.failed_retention_minutes
        )
        for order in expired:
            Path(order["file_path"]).unlink(missing_ok=True)

    def get_order_or_404(order_id: str) -> dict[str, Any]:
        cleanup_expired()
        order = store.get_order(order_id)
        if order is None:
            raise HTTPException(status_code=404, detail="Order tidak ditemukan.")
        return order

    def require_agent(
        x_agent_token: str | None = Header(default=None),
    ) -> None:
        if not x_agent_token or not secrets.compare_digest(
            x_agent_token, settings.agent_token
        ):
            raise HTTPException(status_code=401, detail="Token agent tidak valid.")

    def require_cashier(
        x_cashier_token: str | None = Header(default=None),
    ) -> None:
        if not x_cashier_token or not secrets.compare_digest(
            x_cashier_token, settings.cashier_token
        ):
            raise HTTPException(status_code=401, detail="Token kasir tidak valid.")

    async def read_upload(file: UploadFile) -> bytes:
        max_bytes = settings.max_upload_mb * 1024 * 1024
        data = await file.read(max_bytes + 1)
        if len(data) > max_bytes:
            raise HTTPException(
                status_code=413,
                detail=f"File melebihi batas {settings.max_upload_mb} MB.",
            )
        if not data:
            raise HTTPException(status_code=400, detail="File kosong.")
        return data

    def to_pdf_bytes(filename: str, data: bytes) -> bytes:
        suffix = Path(filename).suffix.lower()
        if suffix == ".pdf":
            return data
        if suffix == ".docx":
            try:
                return convert_docx_to_pdf(data, settings)
            except ConversionError as exc:
                raise HTTPException(status_code=422, detail=str(exc)) from exc
        raise HTTPException(
            status_code=415, detail="Hanya file .pdf atau .docx yang diterima."
        )

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        async def ticker() -> None:
            # Periodic housekeeping so expiry does not depend on incoming
            # requests (the kiosk can sit idle overnight). The work is a
            # couple of SQLite statements plus unlinks, so run it inline.
            while True:
                try:
                    cleanup_expired()
                except Exception:  # never let housekeeping kill the server
                    pass
                await asyncio.sleep(60)

        task = asyncio.create_task(ticker())
        try:
            yield
        finally:
            task.cancel()
            try:
                await task
            except asyncio.CancelledError:
                pass
            store.close()

    app = FastAPI(
        title="Web-to-Print Kiosk API", version="1.0.0", lifespan=lifespan
    )
    app.state.settings = settings
    app.state.store = store

    # The phone browser calls this API from whatever LAN origin the frontend
    # was served on, so CORS is open for the kiosk MVP. No cookies are used.
    # Tighten allow_origins before exposing this beyond the local network.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # -- public ----------------------------------------------------------
    @app.get("/health")
    def health() -> dict:
        return {"status": "ok"}

    @app.get("/api/v1/kiosk/qr")
    def kiosk_qr(url: str) -> Response:
        if not url.startswith(("http://", "https://")) or len(url) > 500:
            raise HTTPException(status_code=400, detail="URL tidak valid.")
        image = qrcode.make(url)
        buffer = io.BytesIO()
        image.save(buffer, format="PNG")
        return Response(content=buffer.getvalue(), media_type="image/png")

    @app.post("/api/v1/analyze")
    async def analyze(
        request: Request,
        file: UploadFile = File(...),
        page_range: str = Form(default=""),
        orientation: str = Form(default="auto"),
        force_bw: bool = Form(default=False),
    ) -> dict:
        """Price check only; nothing is stored."""
        check_rate_limit(request)
        raw = await read_upload(file)
        data = await run_in_threadpool(to_pdf_bytes, file.filename or "", raw)
        try:
            result = await run_in_threadpool(analyze_pdf_bytes, data, settings)
        except PdfAnalysisError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        try:
            analysis = _apply_print_options(
                result, page_range, orientation, force_bw, settings
            )
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        return {
            "filename": file.filename,
            "pricing": {
                "bw_idr": settings.price_bw_idr,
                "color_idr": settings.price_color_idr,
            },
            **analysis,
        }

    @app.post("/api/v1/orders", status_code=201)
    async def create_order(
        request: Request,
        file: UploadFile = File(...),
        copies: int = Form(default=1),
        page_range: str = Form(default=""),
        orientation: str = Form(default="auto"),
        force_bw: bool = Form(default=False),
    ) -> dict:
        check_rate_limit(request)
        cleanup_expired()
        if copies < 1 or copies > settings.max_copies:
            raise HTTPException(
                status_code=422,
                detail=f"Jumlah copy harus 1-{settings.max_copies}.",
            )
        filename = Path(file.filename or "dokumen.pdf").name
        raw = await read_upload(file)
        pdf_bytes = await run_in_threadpool(to_pdf_bytes, filename, raw)
        try:
            result = await run_in_threadpool(analyze_pdf_bytes, pdf_bytes, settings)
        except PdfAnalysisError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

        try:
            applied = _apply_print_options(
                result, page_range, orientation, force_bw, settings
            )
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        price_per_copy = applied["total_price_idr"]

        order_id = uuid.uuid4().hex
        code = "".join(
            secrets.choice(string.ascii_uppercase + string.digits) for _ in range(6)
        )
        file_path = settings.storage_dir / f"{order_id}.pdf"
        file_path.write_bytes(pdf_bytes)
        created_at, expires_at = new_expiry(settings.order_ttl_minutes)
        try:
            order = store.create_order(
                {
                    "id": order_id,
                    "code": code,
                    "filename": filename,
                    "file_path": str(file_path),
                    "total_pages": applied["total_pages"],
                    "selected_pages": applied["selected_pages"],
                    "page_spec": applied["page_spec"],
                    "orientation": applied["orientation"],
                    "force_bw": applied["force_bw"],
                    "bw_pages": applied["bw_pages"],
                    "color_pages": applied["color_pages"],
                    "copies": copies,
                    "price_per_copy_idr": price_per_copy,
                    "total_price_idr": price_per_copy * copies,
                    "pages": applied["pages"],
                    "created_at": created_at,
                    "expires_at": expires_at,
                }
            )
        except Exception:
            file_path.unlink(missing_ok=True)
            raise
        return _public_order(order, settings)

    @app.get("/api/v1/orders/{order_id}")
    def get_order(order_id: str) -> dict:
        return _public_order(get_order_or_404(order_id), settings)

    @app.post("/api/v1/orders/{order_id}/pay/test")
    def pay_test(order_id: str) -> dict:
        if not settings.enable_test_payment:
            raise HTTPException(
                status_code=403, detail="Pembayaran simulasi dimatikan."
            )
        order = get_order_or_404(order_id)
        if order["status"] == "PENDING":
            updated = store.transition(
                order_id, ("PENDING",), "LUNAS", payment_method="test"
            )
            if updated is not None:
                order = updated
        elif order["status"] == "EXPIRED":
            raise HTTPException(
                status_code=410, detail="Order kedaluwarsa. Upload ulang file-nya."
            )
        return _public_order(order, settings)

    @app.post("/api/v1/orders/{order_id}/pay/voucher")
    def pay_voucher(order_id: str, payload: VoucherRequest) -> dict:
        order = get_order_or_404(order_id)
        if order["status"] == "EXPIRED":
            raise HTTPException(
                status_code=410, detail="Order kedaluwarsa. Upload ulang file-nya."
            )
        if order["status"] != "PENDING":
            return _public_order(order, settings)
        code = payload.code.strip().upper()
        valid_codes = {voucher.upper() for voucher in settings.voucher_codes}
        if code not in valid_codes:
            raise HTTPException(status_code=422, detail="Kode voucher tidak valid.")
        outcome = store.redeem_voucher(code, order_id)
        if outcome == "used":
            raise HTTPException(
                status_code=422, detail="Kode voucher sudah pernah dipakai."
            )
        if outcome != "ok":
            raise HTTPException(
                status_code=409, detail="Order tidak bisa dibayar saat ini."
            )
        return _public_order(get_order_or_404(order_id), settings)

    @app.post("/api/v1/orders/{order_id}/reprint")
    def reprint(order_id: str) -> dict:
        order = get_order_or_404(order_id)
        if order["status"] != "FAILED":
            raise HTTPException(
                status_code=409, detail="Hanya order gagal cetak yang bisa diulang."
            )
        if order.get("printed_copies", 0) >= order["copies"]:
            # Every copy made it to the spooler before the failure was
            # reported; there is nothing left to print.
            updated = store.transition(order_id, ("FAILED",), "PRINTED")
            Path(order["file_path"]).unlink(missing_ok=True)
            return _public_order(updated or order, settings)
        if not Path(order["file_path"]).is_file():
            store.transition(order_id, ("FAILED",), "EXPIRED")
            raise HTTPException(
                status_code=410,
                detail="File order sudah dihapus, tidak bisa dicetak ulang. Upload ulang.",
            )
        updated = store.transition(order_id, ("FAILED",), "LUNAS")
        return _public_order(updated or order, settings)

    @app.post("/api/v1/orders/{order_id}/cancel")
    def cancel_order(order_id: str) -> dict:
        """User abandons an unpaid order: delete the file immediately."""
        order = get_order_or_404(order_id)
        if order["status"] != "PENDING":
            raise HTTPException(
                status_code=409,
                detail="Order sudah dibayar/diproses, tidak bisa dibatalkan.",
            )
        updated = store.transition(order_id, ("PENDING",), "EXPIRED")
        Path(order["file_path"]).unlink(missing_ok=True)
        return _public_order(updated or order, settings)

    # -- cashier (manual payment at the counter) -------------------------
    @app.get(
        "/api/v1/cashier/orders/by-code/{code}",
        dependencies=[Depends(require_cashier)],
    )
    def cashier_lookup(code: str) -> dict:
        order = store.get_order_by_code(code)
        if order is None:
            raise HTTPException(status_code=404, detail="Kode order tidak ditemukan.")
        return _public_order(order, settings)

    @app.post(
        "/api/v1/cashier/orders/{order_id}/mark-paid",
        dependencies=[Depends(require_cashier)],
    )
    def cashier_mark_paid(order_id: str) -> dict:
        """Let the cashier settle an order manually (e.g. cash payment)."""
        order = get_order_or_404(order_id)
        if order["status"] == "EXPIRED":
            raise HTTPException(
                status_code=410, detail="Order kedaluwarsa. Upload ulang file-nya."
            )
        if order["status"] == "PENDING":
            updated = store.transition(
                order_id, ("PENDING",), "LUNAS", payment_method="cashier"
            )
            if updated is not None:
                order = updated
        return _public_order(order, settings)

    @app.post("/api/v1/webhooks/payment")
    def payment_webhook(
        payload: WebhookRequest,
        x_webhook_secret: str | None = Header(default=None),
    ) -> dict:
        """Seam for Midtrans/Xendit: their notification handler verifies the
        gateway signature, then forwards {order_id, status} here with the
        shared secret. Accepted paid statuses cover both gateways' vocab."""
        if not settings.webhook_secret:
            raise HTTPException(
                status_code=503, detail="Webhook belum dikonfigurasi (WEBHOOK_SECRET)."
            )
        if not x_webhook_secret or not secrets.compare_digest(
            x_webhook_secret, settings.webhook_secret
        ):
            raise HTTPException(status_code=401, detail="Secret webhook tidak valid.")
        if payload.status.lower() not in {"paid", "lunas", "settlement", "capture"}:
            return {"ignored": True}
        order = get_order_or_404(payload.order_id)
        if order["status"] == "PENDING":
            store.transition(
                payload.order_id, ("PENDING",), "LUNAS", payment_method="webhook"
            )
        return {"ok": True}

    # -- print agent -----------------------------------------------------
    @app.get(
        "/api/v1/agent/jobs/next",
        dependencies=[Depends(require_agent)],
        response_model=None,
    )
    def next_job() -> Response | dict:
        cleanup_expired()
        job = store.claim_next_paid()
        if job is None:
            return Response(status_code=204)
        page_spec = job.get("page_spec")
        orientation = job.get("orientation", "auto")
        force_bw = bool(job.get("force_bw", 0))
        parts: list[str] = []
        if page_spec:
            parts.append(page_spec)
        if settings.print_settings:
            parts.append(settings.print_settings)
        if orientation in {"portrait", "landscape"}:
            parts.append(orientation)
        if force_bw:
            parts.append("monochrome")
        print_settings = ",".join(parts)
        return {
            "id": job["id"],
            "code": job["code"],
            "filename": job["filename"],
            "copies": job["copies"],
            "printed_copies": job.get("printed_copies", 0),
            "copies_to_print": max(
                0, job["copies"] - job.get("printed_copies", 0)
            ),
            "page_spec": page_spec,
            "orientation": orientation,
            "force_bw": force_bw,
            "print_settings": print_settings,
            "download_path": f"/api/v1/agent/jobs/{job['id']}/file",
        }

    @app.get(
        "/api/v1/agent/jobs/{order_id}/file", dependencies=[Depends(require_agent)]
    )
    def job_file(order_id: str) -> FileResponse:
        order = get_order_or_404(order_id)
        if order["status"] != "PRINTING":
            raise HTTPException(
                status_code=409, detail="Job belum diklaim agent ini."
            )
        path = Path(order["file_path"])
        if not path.is_file():
            raise HTTPException(status_code=410, detail="File job sudah tidak ada.")
        return FileResponse(path, media_type="application/pdf", filename="job.pdf")

    @app.post(
        "/api/v1/agent/jobs/{order_id}/complete",
        dependencies=[Depends(require_agent)],
    )
    def complete_job(order_id: str, payload: CompleteRequest) -> dict:
        order = get_order_or_404(order_id)
        if order["status"] != "PRINTING":
            raise HTTPException(status_code=409, detail="Job tidak sedang dicetak.")
        if payload.success:
            updated = store.transition(order_id, ("PRINTING",), "PRINTED")
            if updated is not None:
                store.set_printed_copies(order_id, order["copies"])
                updated = store.get_order(order_id) or updated
            # Privacy: once the spooler has it, the server copy is gone.
            Path(order["file_path"]).unlink(missing_ok=True)
        else:
            printed = order.get("printed_copies", 0)
            if payload.printed_copies is not None:
                printed = max(
                    printed, min(order["copies"], payload.printed_copies)
                )
            updated = store.transition(
                order_id,
                ("PRINTING",),
                "FAILED",
                last_error=(payload.error or "Print gagal.")[:500],
            )
            if updated is not None:
                store.set_printed_copies(order_id, printed)
                updated = store.get_order(order_id) or updated
        return _public_order(updated or order, settings)

    return app


app = create_app()
