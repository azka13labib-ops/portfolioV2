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


def make_client(tmp_path: Path) -> TestClient:
    settings = Settings(
        storage_dir=tmp_path / "uploads",
        database_path=tmp_path / "kiosk.db",
        agent_token="test-agent-token",
    )
    return TestClient(create_app(settings))


def paid_order(client: TestClient, tmp_path: Path, copies: int) -> dict:
    path = tmp_path / "sample.pdf"
    build_sample(path)
    created = client.post(
        "/api/v1/orders",
        files={"file": ("sample.pdf", path.read_bytes(), "application/pdf")},
        data={"copies": str(copies)},
    )
    assert created.status_code == 201, created.text
    order = created.json()
    assert client.post(f"/api/v1/orders/{order['id']}/pay/test").status_code == 200
    return order


def test_partial_failure_reprints_only_the_remainder(tmp_path: Path) -> None:
    client = make_client(tmp_path)
    order = paid_order(client, tmp_path, copies=3)

    job = client.get("/api/v1/agent/jobs/next", headers=AGENT_HEADERS).json()
    assert job["printed_copies"] == 0
    assert job["copies_to_print"] == 3

    # Agent spooled 1 of 3 copies, then failed.
    failed = client.post(
        f"/api/v1/agent/jobs/{order['id']}/complete",
        headers=AGENT_HEADERS,
        json={"success": False, "error": "Printer mati", "printed_copies": 1},
    )
    assert failed.json()["status"] == "FAILED"
    assert failed.json()["printed_copies"] == 1

    requeued = client.post(f"/api/v1/orders/{order['id']}/reprint")
    assert requeued.json()["status"] == "LUNAS"

    job2 = client.get("/api/v1/agent/jobs/next", headers=AGENT_HEADERS).json()
    assert job2["printed_copies"] == 1
    assert job2["copies_to_print"] == 2

    done = client.post(
        f"/api/v1/agent/jobs/{order['id']}/complete",
        headers=AGENT_HEADERS,
        json={"success": True},
    )
    assert done.json()["status"] == "PRINTED"
    assert done.json()["printed_copies"] == 3


def test_reprint_after_all_copies_printed_finalizes_without_reprinting(
    tmp_path: Path,
) -> None:
    client = make_client(tmp_path)
    order = paid_order(client, tmp_path, copies=2)

    client.get("/api/v1/agent/jobs/next", headers=AGENT_HEADERS)
    client.post(
        f"/api/v1/agent/jobs/{order['id']}/complete",
        headers=AGENT_HEADERS,
        json={"success": False, "error": "Lapor telat", "printed_copies": 2},
    )

    finalized = client.post(f"/api/v1/orders/{order['id']}/reprint")
    assert finalized.json()["status"] == "PRINTED"
    assert finalized.json()["printed_copies"] == 2
    assert (
        client.get("/api/v1/agent/jobs/next", headers=AGENT_HEADERS).status_code
        == 204
    )
    assert list((tmp_path / "uploads").glob("*.pdf")) == []
