from __future__ import annotations

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

from app.config import Settings  # noqa: E402
from app.main import create_app  # noqa: E402
from make_sample_pdf import build_sample  # noqa: E402

AGENT_HEADERS = {"X-Agent-Token": "test-agent-token"}


@pytest.fixture()
def client(tmp_path: Path) -> TestClient:
    settings = Settings(
        storage_dir=tmp_path / "uploads",
        database_path=tmp_path / "kiosk.db",
        agent_token="test-agent-token",
        voucher_codes=("GRATIS1",),
        webhook_secret="hook-secret",
    )
    return TestClient(create_app(settings))


@pytest.fixture()
def sample_bytes(tmp_path: Path) -> bytes:
    path = tmp_path / "sample.pdf"
    build_sample(path)
    return path.read_bytes()


def create_order(client: TestClient, sample_bytes: bytes, copies: int = 2) -> dict:
    response = client.post(
        "/api/v1/orders",
        files={"file": ("sample.pdf", sample_bytes, "application/pdf")},
        data={"copies": str(copies)},
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_full_flow_upload_pay_agent_print_autodelete(
    client: TestClient, sample_bytes: bytes, tmp_path: Path
) -> None:
    order = create_order(client, sample_bytes)
    assert order["status"] == "PENDING"
    assert order["total_pages"] == 3
    assert order["price_per_copy_idr"] == 2500
    assert order["total_price_idr"] == 5000
    assert "file_path" not in order

    # Agent sees nothing before payment, and needs its token.
    assert client.get("/api/v1/agent/jobs/next").status_code == 401
    assert (
        client.get("/api/v1/agent/jobs/next", headers=AGENT_HEADERS).status_code
        == 204
    )

    paid = client.post(f"/api/v1/orders/{order['id']}/pay/test")
    assert paid.json()["status"] == "LUNAS"

    job = client.get("/api/v1/agent/jobs/next", headers=AGENT_HEADERS).json()
    assert job["id"] == order["id"]
    assert job["copies"] == 2
    # Claimed jobs are not handed out twice.
    assert (
        client.get("/api/v1/agent/jobs/next", headers=AGENT_HEADERS).status_code
        == 204
    )

    download = client.get(job["download_path"], headers=AGENT_HEADERS)
    assert download.status_code == 200
    assert download.content.startswith(b"%PDF")

    done = client.post(
        f"/api/v1/agent/jobs/{order['id']}/complete",
        headers=AGENT_HEADERS,
        json={"success": True},
    )
    assert done.json()["status"] == "PRINTED"
    # Privacy: the server copy is deleted after successful spooling.
    assert list((tmp_path / "uploads").glob("*.pdf")) == []


def test_voucher_single_use(client: TestClient, sample_bytes: bytes) -> None:
    first = create_order(client, sample_bytes, copies=1)
    paid = client.post(
        f"/api/v1/orders/{first['id']}/pay/voucher", json={"code": "gratis1"}
    )
    assert paid.json()["status"] == "LUNAS"
    assert paid.json()["payment_method"] == "voucher"

    second = create_order(client, sample_bytes, copies=1)
    reused = client.post(
        f"/api/v1/orders/{second['id']}/pay/voucher", json={"code": "GRATIS1"}
    )
    assert reused.status_code == 422

    invalid = client.post(
        f"/api/v1/orders/{second['id']}/pay/voucher", json={"code": "NGACO"}
    )
    assert invalid.status_code == 422


def test_failed_print_keeps_file_and_reprint_requeues(
    client: TestClient, sample_bytes: bytes, tmp_path: Path
) -> None:
    order = create_order(client, sample_bytes, copies=1)
    client.post(f"/api/v1/orders/{order['id']}/pay/test")
    client.get("/api/v1/agent/jobs/next", headers=AGENT_HEADERS)
    failed = client.post(
        f"/api/v1/agent/jobs/{order['id']}/complete",
        headers=AGENT_HEADERS,
        json={"success": False, "error": "Printer offline"},
    )
    assert failed.json()["status"] == "FAILED"
    assert len(list((tmp_path / "uploads").glob("*.pdf"))) == 1

    requeued = client.post(f"/api/v1/orders/{order['id']}/reprint")
    assert requeued.json()["status"] == "LUNAS"


def test_webhook_marks_paid(client: TestClient, sample_bytes: bytes) -> None:
    order = create_order(client, sample_bytes, copies=1)
    bad = client.post(
        "/api/v1/webhooks/payment",
        headers={"X-Webhook-Secret": "salah"},
        json={"order_id": order["id"], "status": "settlement"},
    )
    assert bad.status_code == 401

    ok = client.post(
        "/api/v1/webhooks/payment",
        headers={"X-Webhook-Secret": "hook-secret"},
        json={"order_id": order["id"], "status": "settlement"},
    )
    assert ok.status_code == 200
    assert client.get(f"/api/v1/orders/{order['id']}").json()["status"] == "LUNAS"


def test_rejects_unsupported_extension(client: TestClient) -> None:
    response = client.post(
        "/api/v1/orders",
        files={"file": ("jahat.exe", b"MZ....", "application/octet-stream")},
    )
    assert response.status_code == 415
