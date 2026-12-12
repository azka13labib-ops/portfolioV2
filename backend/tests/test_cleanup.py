from __future__ import annotations

import sys
from pathlib import Path

import pymupdf as fitz
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

from app.config import Settings  # noqa: E402
from app.main import create_app  # noqa: E402
from make_sample_pdf import build_sample  # noqa: E402

AGENT_HEADERS = {"X-Agent-Token": "test-agent-token"}


def make_client(tmp_path: Path, **overrides) -> tuple[TestClient, Settings]:
    settings = Settings(
        storage_dir=tmp_path / "uploads",
        database_path=tmp_path / "kiosk.db",
        agent_token="test-agent-token",
        voucher_codes=("GRATIS1",),
        webhook_secret="hook-secret",
        **overrides,
    )
    return TestClient(create_app(settings)), settings


def sample_bytes(tmp_path: Path) -> bytes:
    path = tmp_path / "sample.pdf"
    build_sample(path)
    return path.read_bytes()


def paid_and_claimed(client: TestClient, tmp_path: Path) -> dict:
    response = client.post(
        "/api/v1/orders",
        files={"file": ("sample.pdf", sample_bytes(tmp_path), "application/pdf")},
        data={"copies": "1"},
    )
    assert response.status_code == 201, response.text
    order = response.json()
    assert client.post(f"/api/v1/orders/{order['id']}/pay/test").status_code == 200
    job = client.get("/api/v1/agent/jobs/next", headers=AGENT_HEADERS)
    assert job.status_code == 200 and job.json()["id"] == order["id"]
    return order


def test_lifespan_starts_and_stops_cleanly(tmp_path: Path) -> None:
    client, _ = make_client(tmp_path)
    with client:
        assert client.get("/health").json() == {"status": "ok"}


def test_stale_printing_job_is_reclaimed(tmp_path: Path) -> None:
    client, _ = make_client(tmp_path)
    order = paid_and_claimed(client, tmp_path)

    store = client.app.state.store
    reclaimed = store.reclaim_stale_printing(-1)  # lease already expired
    assert [job["id"] for job in reclaimed] == [order["id"]]

    assert (
        client.get(f"/api/v1/orders/{order['id']}").json()["status"] == "FAILED"
    )


def test_failed_order_expires_and_file_is_deleted(tmp_path: Path) -> None:
    client, _ = make_client(tmp_path, failed_retention_minutes=-1)
    order = paid_and_claimed(client, tmp_path)

    failed = client.post(
        f"/api/v1/agent/jobs/{order['id']}/complete",
        headers=AGENT_HEADERS,
        json={"success": False, "error": "Printer offline"},
    )
    assert failed.json()["status"] == "FAILED"
    assert len(list((tmp_path / "uploads").glob("*.pdf"))) == 1

    # Any order lookup triggers cleanup; a negative retention means the
    # reprint window is already over.
    expired = client.get(f"/api/v1/orders/{order['id']}").json()
    assert expired["status"] == "EXPIRED"
    assert list((tmp_path / "uploads").glob("*.pdf")) == []


def test_reprint_without_file_is_rejected(tmp_path: Path) -> None:
    client, _ = make_client(tmp_path)
    order = paid_and_claimed(client, tmp_path)
    client.post(
        f"/api/v1/agent/jobs/{order['id']}/complete",
        headers=AGENT_HEADERS,
        json={"success": False, "error": "Printer offline"},
    )
    for path in (tmp_path / "uploads").glob("*.pdf"):
        path.unlink()

    response = client.post(f"/api/v1/orders/{order['id']}/reprint")
    assert response.status_code == 410
    assert (
        client.get(f"/api/v1/orders/{order['id']}").json()["status"] == "EXPIRED"
    )


def test_rejects_pdf_over_max_pages(tmp_path: Path) -> None:
    client, _ = make_client(tmp_path, max_pages=1)
    response = client.post(
        "/api/v1/orders",
        files={"file": ("sample.pdf", sample_bytes(tmp_path), "application/pdf")},
    )
    assert response.status_code == 422
    assert "halaman" in response.json()["detail"].lower()


def test_rejects_page_too_large_to_render(tmp_path: Path) -> None:
    doc = fitz.open()
    doc.new_page(width=2000, height=2000)
    path = tmp_path / "huge.pdf"
    doc.save(path)
    doc.close()

    client, _ = make_client(tmp_path, max_render_pixels=1_000)
    response = client.post(
        "/api/v1/orders",
        files={"file": ("huge.pdf", path.read_bytes(), "application/pdf")},
    )
    assert response.status_code == 422
    assert "terlalu besar" in response.json()["detail"].lower()
