from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]


def _int_env(name: str, default: int) -> int:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    return int(raw)


def _float_env(name: str, default: float) -> float:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    return float(raw)


def _bool_env(name: str, default: bool) -> bool:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _list_env(name: str, default: tuple[str, ...]) -> tuple[str, ...]:
    raw = os.getenv(name)
    if raw is None:
        return default
    return tuple(item.strip() for item in raw.split(",") if item.strip())


@dataclass(frozen=True)
class Settings:
    """Runtime settings. Override with environment variables in production."""

    price_bw_idr: int = 500
    price_color_idr: int = 1500
    max_upload_mb: int = 25
    analysis_dpi: int = 100

    # Hard limits so one upload cannot exhaust the kiosk. A PDF is rendered
    # page by page during analysis, so both the page count and the rendered
    # pixel area need a ceiling (a single huge page can allocate gigabytes).
    max_pages: int = 200
    max_render_pixels: int = 40_000_000

    # A pixel counts as coloured when its RGB channels differ by at least
    # this much. 32 ignores the slight chroma noise JPEG scans introduce
    # into otherwise grey pages, while still catching real colour.
    color_channel_delta: int = 32

    # A page counts as colour when at least this fraction of sampled pixels
    # is coloured (0.001 = 0.1%). A small coloured logo/header therefore
    # still bills as colour, which matches how print shops charge.
    color_pixel_ratio_threshold: float = 0.001

    sumatra_pdf_path: str | None = None
    default_printer: str | None = None
    print_settings: str = "fit"
    libreoffice_path: str | None = None

    # Orders / storage
    storage_dir: Path = field(
        default_factory=lambda: PROJECT_ROOT / "storage" / "uploads"
    )
    database_path: Path = field(
        default_factory=lambda: PROJECT_ROOT / "storage" / "kiosk.db"
    )
    order_ttl_minutes: int = 30
    max_copies: int = 20

    # Operational safety: a claimed job that never reports back (agent crash,
    # network drop, PC reboot) is moved to FAILED after this lease. A FAILED
    # order keeps its file for a reprint only for this long, then expires.
    printing_lease_minutes: int = 15
    failed_retention_minutes: int = 120

    # Payment (MVP). Test payment and vouchers stand in for a real gateway;
    # the webhook endpoint is the seam where Midtrans/Xendit plugs in.
    enable_test_payment: bool = True
    voucher_codes: tuple[str, ...] = ("PRINTGRATIS",)
    webhook_secret: str = ""

    # Local Print Agent authentication. MUST be changed outside local dev:
    # set AGENT_TOKEN on the backend and the same value on the agent.
    agent_token: str = "dev-agent-token-change-me"

    # Cashier (admin) authentication for manual payment / order lookup.
    # MUST be changed outside local dev.
    cashier_token: str = "dev-cashier-token-change-me"

    @classmethod
    def from_env(cls) -> "Settings":
        storage_dir = os.getenv("STORAGE_DIR")
        database_path = os.getenv("DATABASE_PATH")
        return cls(
            price_bw_idr=_int_env("PRICE_BW_IDR", 500),
            price_color_idr=_int_env("PRICE_COLOR_IDR", 1500),
            max_upload_mb=_int_env("MAX_UPLOAD_MB", 25),
            analysis_dpi=_int_env("ANALYSIS_DPI", 100),
            max_pages=_int_env("MAX_PAGES", 200),
            max_render_pixels=_int_env("MAX_RENDER_PIXELS", 40_000_000),
            color_channel_delta=_int_env("COLOR_CHANNEL_DELTA", 32),
            color_pixel_ratio_threshold=_float_env(
                "COLOR_PIXEL_RATIO_THRESHOLD", 0.001
            ),
            sumatra_pdf_path=os.getenv("SUMATRA_PDF_PATH") or None,
            default_printer=os.getenv("DEFAULT_PRINTER") or None,
            print_settings=os.getenv("PRINT_SETTINGS", "fit"),
            libreoffice_path=os.getenv("LIBREOFFICE_PATH") or None,
            storage_dir=Path(storage_dir)
            if storage_dir
            else PROJECT_ROOT / "storage" / "uploads",
            database_path=Path(database_path)
            if database_path
            else PROJECT_ROOT / "storage" / "kiosk.db",
            order_ttl_minutes=_int_env("ORDER_TTL_MINUTES", 30),
            max_copies=_int_env("MAX_COPIES", 20),
            printing_lease_minutes=_int_env("PRINTING_LEASE_MINUTES", 15),
            failed_retention_minutes=_int_env("FAILED_RETENTION_MINUTES", 120),
            enable_test_payment=_bool_env("ENABLE_TEST_PAYMENT", True),
            voucher_codes=_list_env("VOUCHER_CODES", ("PRINTGRATIS",)),
            webhook_secret=os.getenv("WEBHOOK_SECRET", ""),
            agent_token=os.getenv("AGENT_TOKEN", "dev-agent-token-change-me"),
            cashier_token=os.getenv(
                "CASHIER_TOKEN", "dev-cashier-token-change-me"
            ),
        )
