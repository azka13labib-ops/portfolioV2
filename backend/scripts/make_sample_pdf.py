"""Generate a 3-page sample: B&W text, colour page, greyscale page.

Expected analysis: 3 pages, 2 B&W, 1 colour, total Rp 2.500
(at the default Rp 500 / Rp 1.500 pricing).
"""

from __future__ import annotations

import sys
from pathlib import Path

import pymupdf as fitz

A4 = (595, 842)


def build_sample(path: Path) -> None:
    doc = fitz.open()

    page = doc.new_page(width=A4[0], height=A4[1])
    page.insert_text((72, 100), "Halaman 1 - teks hitam putih", fontsize=16)
    page.insert_text((72, 140), "Dokumen contoh untuk tes analisis.", fontsize=12)

    page = doc.new_page(width=A4[0], height=A4[1])
    page.insert_text((72, 100), "Halaman 2 - berwarna", fontsize=16)
    page.draw_rect(fitz.Rect(72, 140, 320, 320), fill=(0.85, 0.15, 0.15))
    page.draw_circle(fitz.Point(430, 230), 70, fill=(0.1, 0.35, 0.9))

    page = doc.new_page(width=A4[0], height=A4[1])
    page.insert_text((72, 100), "Halaman 3 - abu-abu (tetap B&W)", fontsize=16)
    page.draw_rect(fitz.Rect(72, 140, 320, 320), fill=(0.55, 0.55, 0.55))

    path.parent.mkdir(parents=True, exist_ok=True)
    doc.save(path)
    doc.close()


if __name__ == "__main__":
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("samples/sample.pdf")
    build_sample(target)
    print(f"Sample PDF dibuat: {target}")
