from __future__ import annotations

import sys
from pathlib import Path

from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

from app.config import Settings  # noqa: E402
from app.main import create_app  # noqa: E402
from make_sample_pdf import build_sample  # noqa: E402

AGENT_HEADERS = {"X-Agent-Token": "test-agent-token"}
CASHIER_HEADERS = {"X-Cashier-Token": "test-cashier-token"}


def make_client(tmp_path: Path, **overrides) -> TestClient:
    settings = Settings(
        storage_dir=tmp_path / "uploads",
        database_path=tmp_path / "kiosk.db",
        agent_token="test-agent-token",
        cashier_token="test-cashier-token",
        voucher_codes=("GRATIS1",),
        webhook_secret="hook-secret",
        **overrides,
    )
    return TestClient(create_app(settings))


def sample_bytes(tmp_path: Path) -> bytes:
    path = tmp_path / "sample.pdf"
    build_sample(path)
    return path.read_bytes()


def create_order(client: TestClient, tmp_path: Path) -> dict:
    response = client.post(
        "/api/v1/orders",
        files={"file": ("sample.pdf", sample_bytes(tmp_path), "application/pdf")},
        data={"copies": "1"},
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_user_can_cancel_pending_order_and_file_is_deleted(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    order = create_order(client, tmp_path)
    assert len(list((tmp_path / "uploads").glob("*.pdf"))) == 1

    cancelled = client.post(f"/api/v1/orders/{order['id']}/cancel")
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "EXPIRED"
    assert list((tmp_path / "uploads").glob("*.pdf")) == []
    assert (
        client.get("/api/v1/agent/jobs/next", headers=AGENT_HEADERS).status_code
        == 204
    )


def test_paid_order_cannot_be_cancelled(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    order = create_order(client, tmp_path)
    client.post(f"/api/v1/orders/{order['id']}/pay/test")

    response = client.post(f"/api/v1/orders/{order['id']}/cancel")
    assert response.status_code == 409


def test_cashier_lookup_requires_token(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    order = create_order(client, tmp_path)

    assert (
        client.get(f"/api/v1/cashier/orders/by-code/{order['code']}").status_code
        == 401
    )
    wrong = client.get(
        f"/api/v1/cashier/orders/by-code/{order['code']}",
        headers={"X-Cashier-Token": "salah"},
    )
    assert wrong.status_code == 401

    found = client.get(
        f"/api/v1/cashier/orders/by-code/{order['code'].lower()}",
        headers=CASHIER_HEADERS,
    )
    assert found.status_code == 200
    assert found.json()["id"] == order["id"]


def test_cashier_can_mark_pending_order_paid(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    order = create_order(client, tmp_path)

    paid = client.post(
        f"/api/v1/cashier/orders/{order['id']}/mark-paid",
        headers=CASHIER_HEADERS,
    )
    assert paid.status_code == 200
    assert paid.json()["status"] == "LUNAS"
    assert paid.json()["payment_method"] == "cashier"

    job = client.get("/api/v1/agent/jobs/next", headers=AGENT_HEADERS)
    assert job.status_code == 200 and job.json()["id"] == order["id"]


def test_cashier_cannot_pay_expired_order(tmp_path: Path) -> None:
    client = make_client(tmp_path, order_ttl_minutes=-1)
    order = create_order(client, tmp_path)

    response = client.post(
        f"/api/v1/cashier/orders/{order['id']}/mark-paid",
        headers=CASHIER_HEADERS,
    )
    assert response.status_code == 410
