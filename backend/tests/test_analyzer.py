from __future__ import annotations

import sys
from pathlib import Path

import pymupdf as fitz
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

from app.analyzer import PdfAnalysisError, analyze_pdf_bytes  # noqa: E402
from app.config import Settings  # noqa: E402
from make_sample_pdf import build_sample  # noqa: E402


@pytest.fixture()
def sample_bytes(tmp_path: Path) -> bytes:
    path = tmp_path / "sample.pdf"
    build_sample(path)
    return path.read_bytes()


def test_sample_pdf_classification_and_pricing(sample_bytes: bytes) -> None:
    result = analyze_pdf_bytes(sample_bytes, Settings())

    assert result.total_pages == 3
    assert result.bw_pages == 2
    assert result.color_pages == 1
    assert result.total_price_idr == 2 * 500 + 1500
    assert [page.type for page in result.pages] == ["bw", "color", "bw"]


def test_rejects_non_pdf() -> None:
    with pytest.raises(PdfAnalysisError):
        analyze_pdf_bytes(b"ini bukan pdf", Settings())


def test_rejects_password_protected_pdf(tmp_path: Path) -> None:
    doc = fitz.open()
    doc.new_page()
    path = tmp_path / "locked.pdf"
    doc.save(
        path,
        encryption=fitz.PDF_ENCRYPT_AES_256,
        owner_pw="owner-secret",
        user_pw="user-secret",
    )
    doc.close()

    with pytest.raises(PdfAnalysisError):
        analyze_pdf_bytes(path.read_bytes(), Settings())
