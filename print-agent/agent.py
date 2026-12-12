"""Local Print Agent — runs on the Windows PC attached to the printer.

Pull model: the agent polls the backend for paid (LUNAS) jobs, downloads the
PDF to a temp file, silent-prints it through SumatraPDF, reports the result,
and always deletes the local copy. No inbound ports on the kiosk PC, no
browser printing, no dialogs.

Configuration via environment variables:
    BACKEND_URL       default http://127.0.0.1:8000
    AGENT_TOKEN       must match the backend's AGENT_TOKEN
    PRINTER_NAME      exact Windows printer name, e.g. "Bullzip PDF Printer"
    SUMATRA_PDF_PATH  optional; auto-detected in the usual install locations
    PRINT_SETTINGS    SumatraPDF print-settings, default "fit"
    POLL_SECONDS      default 3
    PRINT_DRY_RUN     1 = log the print command instead of printing
                      (for testing the full flow without a printer)
    AGENT_ONCE        1 = process at most one job, then exit

Standard library only: no pip install needed on the printer PC.
"""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

BACKEND_URL = os.getenv("BACKEND_URL", "http://127.0.0.1:8000").rstrip("/")
AGENT_TOKEN = os.getenv("AGENT_TOKEN", "dev-agent-token-change-me")
PRINTER_NAME = os.getenv("PRINTER_NAME", "")
PRINT_SETTINGS = os.getenv("PRINT_SETTINGS", "fit")
POLL_SECONDS = float(os.getenv("POLL_SECONDS", "3"))
DRY_RUN = os.getenv("PRINT_DRY_RUN", "").lower() in {"1", "true", "yes"}
RUN_ONCE = os.getenv("AGENT_ONCE", "").lower() in {"1", "true", "yes"}


def log(message: str) -> None:
    print(f"[print-agent] {message}", flush=True)


class PrintFailure(RuntimeError):
    """Raised when one copy fails after earlier copies already reached the
    spooler, carrying how many copies were successfully spooled."""

    def __init__(self, message: str, printed: int) -> None:
        super().__init__(message)
        self.printed = printed


def _request(
    method: str, path: str, payload: dict | None = None
) -> tuple[int, bytes]:
    data = json.dumps(payload).encode() if payload is not None else None
    request = urllib.request.Request(
        BACKEND_URL + path,
        data=data,
        method=method,
        headers={
            "X-Agent-Token": AGENT_TOKEN,
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return response.status, response.read()
    except urllib.error.HTTPError as exc:
        return exc.code, exc.read()


def find_sumatra_pdf() -> str | None:
    candidates = [
        os.getenv("SUMATRA_PDF_PATH"),
        shutil.which("SumatraPDF.exe"),
        shutil.which("SumatraPDF"),
        r"C:\Program Files\SumatraPDF\SumatraPDF.exe",
        r"C:\Program Files (x86)\SumatraPDF\SumatraPDF.exe",
    ]
    local_app_data = os.getenv("LOCALAPPDATA")
    if local_app_data:
        candidates.append(str(Path(local_app_data) / "SumatraPDF" / "SumatraPDF.exe"))
    for candidate in candidates:
        if candidate and Path(candidate).is_file():
            return str(candidate)
    return None


def build_print_command(
    pdf_path: Path, sumatra_path: str, print_settings: str
) -> list[str]:
    command = [sumatra_path, "-print-to", PRINTER_NAME]
    if print_settings:
        command += ["-print-settings", print_settings]
    command += ["-silent", str(pdf_path)]
    return command


def print_pdf(pdf_path: Path, copies: int, print_settings: str) -> None:
    """Send the PDF to the spooler once per copy. Raises on failure."""
    if not PRINTER_NAME:
        raise RuntimeError(
            'PRINTER_NAME belum diset. Contoh: $env:PRINTER_NAME = "Bullzip PDF Printer"'
        )
    sumatra = find_sumatra_pdf()
    if sumatra is None and not DRY_RUN:
        raise RuntimeError(
            "SumatraPDF.exe tidak ditemukan. Install SumatraPDF atau set "
            "SUMATRA_PDF_PATH."
        )
    command = build_print_command(
        pdf_path, sumatra or "SumatraPDF.exe", print_settings
    )
    for copy_index in range(1, copies + 1):
        if DRY_RUN:
            log(f"DRY-RUN copy {copy_index}/{copies}: {' '.join(command)}")
            continue
        if sys.platform != "win32":
            raise RuntimeError(
                "Silent print hanya jalan di Windows. "
                "Set PRINT_DRY_RUN=1 untuk tes alur di OS lain."
            )
        completed = subprocess.run(
            command, capture_output=True, text=True, timeout=120, check=False
        )
        if completed.returncode != 0:
            raise PrintFailure(
                f"SumatraPDF gagal (exit {completed.returncode}): "
                f"{completed.stderr.strip() or completed.stdout.strip()}",
                printed=copy_index - 1,
            )
        log(f"Copy {copy_index}/{copies} masuk spooler printer '{PRINTER_NAME}'.")


def process_one_job() -> bool:
    """Claim and print one job. Returns True if a job was processed."""
    status, body = _request("GET", "/api/v1/agent/jobs/next")
    if status == 204:
        return False
    if status != 200:
        raise RuntimeError(f"Backend menolak polling job: HTTP {status} {body[:200]!r}")

    job = json.loads(body)
    base_printed = int(job.get("printed_copies", 0))
    to_print = int(job.get("copies_to_print", job["copies"]))
    log(
        f"Job {job['code']} ({job['filename']}, {job['copies']} copy, "
        f"{to_print} sisa) diklaim."
    )

    tmp_file: Path | None = None
    try:
        status, pdf_bytes = _request("GET", job["download_path"])
        if status != 200:
            raise RuntimeError(f"Download file job gagal: HTTP {status}")
        with tempfile.NamedTemporaryFile(
            prefix="kiosk-job-", suffix=".pdf", delete=False
        ) as handle:
            handle.write(pdf_bytes)
            tmp_file = Path(handle.name)

        job_print_settings = job.get("print_settings") or PRINT_SETTINGS
        print_pdf(tmp_file, to_print, job_print_settings)
    except Exception as exc:
        printed = base_printed
        if isinstance(exc, PrintFailure):
            printed += exc.printed
        log(
            f"Job {job['code']} GAGAL setelah {printed}/{job['copies']} copy: {exc}"
        )
        _request(
            "POST",
            f"/api/v1/agent/jobs/{job['id']}/complete",
            {
                "success": False,
                "error": str(exc),
                "printed_copies": printed,
            },
        )
        return True
    finally:
        # Privacy: the local copy never outlives the print attempt. On
        # failure the server keeps its copy so the user can reprint.
        if tmp_file is not None:
            tmp_file.unlink(missing_ok=True)

    status, _ = _request(
        "POST",
        f"/api/v1/agent/jobs/{job['id']}/complete",
        {"success": True, "printed_copies": job["copies"]},
    )
    if status != 200:
        log(
            f"PERINGATAN: job {job['code']} tercetak tapi laporan sukses "
            f"ditolak backend (HTTP {status}). Cek status order manual."
        )
    else:
        log(f"Job {job['code']} selesai, file lokal & server sudah dihapus.")
    return True


def main() -> int:
    log(
        f"Mulai. Backend={BACKEND_URL} Printer={PRINTER_NAME or '(belum diset)'} "
        f"DryRun={DRY_RUN}"
    )
    if AGENT_TOKEN == "dev-agent-token-change-me":
        log("PERINGATAN: masih pakai AGENT_TOKEN default. Ganti sebelum dipakai beneran.")
    while True:
        try:
            processed = process_one_job()
        except Exception as exc:
            log(f"Error polling: {exc}. Coba lagi dalam {POLL_SECONDS:.0f} detik.")
            processed = False
        if RUN_ONCE:
            return 0
        if not processed:
            time.sleep(POLL_SECONDS)


if __name__ == "__main__":
    raise SystemExit(main())
