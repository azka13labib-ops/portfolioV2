from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.printing import build_print_command  # noqa: E402


def test_build_print_command_is_silent_and_targeted() -> None:
    command = build_print_command(
        pdf_path=r"C:\kiosk\job.pdf",
        printer_name="Bullzip PDF Printer",
        sumatra_path=r"C:\Program Files\SumatraPDF\SumatraPDF.exe",
        print_settings="fit",
    )

    assert command == [
        r"C:\Program Files\SumatraPDF\SumatraPDF.exe",
        "-print-to",
        "Bullzip PDF Printer",
        "-print-settings",
        "fit",
        "-silent",
        r"C:\kiosk\job.pdf",
    ]
