from __future__ import annotations

from dataclasses import asdict, dataclass

import pymupdf as fitz

from .config import Settings


class PdfAnalysisError(ValueError):
    """Raised when a PDF cannot be analysed (corrupt, encrypted, empty)."""


@dataclass(frozen=True)
class PageAnalysis:
    page: int  # 1-based
    type: str  # "bw" | "color"
    colored_pixel_ratio: float
    price_idr: int


@dataclass(frozen=True)
class PdfAnalysis:
    total_pages: int
    bw_pages: int
    color_pages: int
    total_price_idr: int
    pages: list[PageAnalysis]

    def to_dict(self) -> dict:
        return asdict(self)


def _colored_pixel_ratio(
    page: fitz.Page, settings: Settings, page_number: int
) -> float:
    """Render the page at low DPI and measure how many pixels are coloured.

    Rendering (instead of inspecting vector operators) is deliberate: it
    sees the final pixels the printer would produce, including scanned
    images, embedded photos, and transparency.
    """
    zoom = settings.analysis_dpi / 72.0
    width = max(1, int(page.rect.width * zoom))
    height = max(1, int(page.rect.height * zoom))
    if width * height > settings.max_render_pixels:
        raise PdfAnalysisError(
            f"Halaman {page_number} terlalu besar untuk dianalisis "
            f"({width}×{height} piksel). Perkecil ukuran halaman lalu upload ulang."
        )
    pixmap = page.get_pixmap(
        matrix=fitz.Matrix(zoom, zoom),
        colorspace=fitz.csRGB,
        alpha=False,
    )
    samples = pixmap.samples  # bytes, RGB triplets, row-major
    stride = pixmap.n  # components per pixel (3 for RGB)
    if stride < 3 or not samples:
        return 0.0

    delta_threshold = settings.color_channel_delta

    # Sample every 2nd pixel: plenty for a ratio estimate, ~4x faster on
    # large pages. The ratio, not the absolute count, drives the decision.
    step = stride * 2
    colored = 0
    sampled = 0
    for i in range(0, len(samples) - 2, step):
        r = samples[i]
        g = samples[i + 1]
        b = samples[i + 2]
        sampled += 1
        hi = r if r >= g and r >= b else (g if g >= b else b)
        lo = r if r <= g and r <= b else (g if g <= b else b)
        if hi - lo >= delta_threshold:
            colored += 1

    return colored / sampled if sampled else 0.0


def analyze_pdf_bytes(data: bytes, settings: Settings) -> PdfAnalysis:
    if not data.startswith(b"%PDF"):
        raise PdfAnalysisError("File bukan PDF yang valid.")

    try:
        doc = fitz.open(stream=data, filetype="pdf")
    except Exception as exc:  # PyMuPDF raises several error types
        raise PdfAnalysisError(f"PDF tidak bisa dibuka: {exc}") from exc

    try:
        if doc.needs_pass:
            raise PdfAnalysisError(
                "PDF terproteksi password. Hapus password-nya lalu upload ulang."
            )
        if doc.page_count == 0:
            raise PdfAnalysisError("PDF tidak punya halaman.")
        if doc.page_count > settings.max_pages:
            raise PdfAnalysisError(
                f"PDF punya {doc.page_count} halaman, melebihi batas "
                f"{settings.max_pages} halaman. Pecah dokumen lalu upload ulang."
            )

        pages: list[PageAnalysis] = []
        bw_pages = 0
        color_pages = 0
        total_price = 0

        for index in range(doc.page_count):
            ratio = _colored_pixel_ratio(doc.load_page(index), settings, index + 1)
            is_color = ratio >= settings.color_pixel_ratio_threshold
            price = settings.price_color_idr if is_color else settings.price_bw_idr
            if is_color:
                color_pages += 1
            else:
                bw_pages += 1
            total_price += price
            pages.append(
                PageAnalysis(
                    page=index + 1,
                    type="color" if is_color else "bw",
                    colored_pixel_ratio=round(ratio, 6),
                    price_idr=price,
                )
            )

        return PdfAnalysis(
            total_pages=doc.page_count,
            bw_pages=bw_pages,
            color_pages=color_pages,
            total_price_idr=total_price,
            pages=pages,
        )
    finally:
        doc.close()
