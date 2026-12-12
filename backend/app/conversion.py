from __future__ import annotations

import os
import shutil
import subprocess
import tempfile
from pathlib import Path

from .config import Settings


class ConversionError(ValueError):
    pass


_COMMON_LIBREOFFICE_PATHS = (
    r"C:\Program Files\LibreOffice\program\soffice.exe",
    r"C:\Program Files (x86)\LibreOffice\program\soffice.exe",
)


def find_libreoffice(settings: Settings) -> str | None:
    candidates = [
        settings.libreoffice_path,
        os.getenv("LIBREOFFICE_PATH"),
        shutil.which("soffice"),
        shutil.which("soffice.exe"),
        shutil.which("libreoffice"),
        *_COMMON_LIBREOFFICE_PATHS,
    ]
    for candidate in candidates:
        if candidate and Path(candidate).is_file():
            return str(candidate)
    return None


def convert_docx_to_pdf(data: bytes, settings: Settings) -> bytes:
    """Convert .docx to PDF with headless LibreOffice.

    LibreOffice is an external install (free) rather than a Python
    dependency because faithful DOCX rendering needs a real office engine.
    """
    soffice = find_libreoffice(settings)
    if soffice is None:
        raise ConversionError(
            "Konversi .docx butuh LibreOffice terinstall di server. "
            "Install LibreOffice atau upload file PDF langsung."
        )

    with tempfile.TemporaryDirectory(prefix="kiosk-docx-") as tmp:
        tmp_path = Path(tmp)
        source = tmp_path / "input.docx"
        source.write_bytes(data)
        try:
            completed = subprocess.run(
                [
                    soffice,
                    "--headless",
                    "--norestore",
                    "--convert-to",
                    "pdf",
                    "--outdir",
                    str(tmp_path),
                    str(source),
                ],
                capture_output=True,
                text=True,
                timeout=120,
                check=False,
            )
        except subprocess.TimeoutExpired as exc:
            raise ConversionError("Konversi .docx kehabisan waktu.") from exc

        converted = tmp_path / "input.pdf"
        if completed.returncode != 0 or not converted.is_file():
            raise ConversionError(
                "Gagal mengonversi .docx ke PDF. Pastikan file tidak rusak."
            )
        return converted.read_bytes()
