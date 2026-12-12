from __future__ import annotations

import os
import shutil
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path


class PrintError(RuntimeError):
    pass


@dataclass(frozen=True)
class PrintResult:
    command: list[str]
    executed: bool
    returncode: int | None
    stdout: str
    stderr: str


_COMMON_SUMATRA_PATHS = (
    r"C:\Program Files\SumatraPDF\SumatraPDF.exe",
    r"C:\Program Files (x86)\SumatraPDF\SumatraPDF.exe",
)


def find_sumatra_pdf(explicit_path: str | None = None) -> str:
    """Locate SumatraPDF.exe: explicit config, env, PATH, then defaults."""
    candidates = [
        explicit_path,
        os.getenv("SUMATRA_PDF_PATH"),
        shutil.which("SumatraPDF.exe"),
        shutil.which("SumatraPDF"),
        *_COMMON_SUMATRA_PATHS,
    ]
    # Per-user install location used by the SumatraPDF installer.
    local_app_data = os.getenv("LOCALAPPDATA")
    if local_app_data:
        candidates.append(
            str(Path(local_app_data) / "SumatraPDF" / "SumatraPDF.exe")
        )

    for candidate in candidates:
        if candidate and Path(candidate).is_file():
            return str(candidate)

    raise PrintError(
        "SumatraPDF.exe tidak ditemukan. Install SumatraPDF lalu set "
        "SUMATRA_PDF_PATH ke path SumatraPDF.exe."
    )


def list_printers_windows() -> list[str]:
    """List installed printer names on Windows via PowerShell."""
    if sys.platform != "win32":
        raise PrintError("list_printers_windows hanya jalan di Windows.")

    completed = subprocess.run(
        [
            "powershell",
            "-NoProfile",
            "-NonInteractive",
            "-Command",
            "Get-Printer | Select-Object -ExpandProperty Name",
        ],
        capture_output=True,
        text=True,
        timeout=30,
        check=False,
    )
    if completed.returncode != 0:
        raise PrintError(
            f"Gagal mengambil daftar printer: {completed.stderr.strip()}"
        )
    return [line.strip() for line in completed.stdout.splitlines() if line.strip()]


def build_print_command(
    pdf_path: str | Path,
    printer_name: str,
    sumatra_path: str,
    print_settings: str = "fit",
) -> list[str]:
    """Build the SumatraPDF silent-print command.

    -print-to <printer>  send straight to that printer's spooler
    -print-settings      e.g. "fit", "noscale", "1-3,fit", "duplex"
    -silent              no dialogs, no error popups
    No window.print(), no print dialog: this is the whole point.
    """
    command = [sumatra_path, "-print-to", printer_name]
    if print_settings:
        command += ["-print-settings", print_settings]
    command += ["-silent", str(pdf_path)]
    return command


def silent_print(
    pdf_path: str | Path,
    printer_name: str,
    sumatra_path: str | None = None,
    print_settings: str = "fit",
    dry_run: bool = False,
    timeout_seconds: int = 120,
) -> PrintResult:
    pdf = Path(pdf_path)
    if not pdf.is_file():
        raise PrintError(f"File PDF tidak ditemukan: {pdf}")
    if not printer_name.strip():
        raise PrintError("Nama printer kosong.")

    try:
        resolved_sumatra = find_sumatra_pdf(sumatra_path)
    except PrintError:
        if not dry_run:
            raise
        # Dry-run stays useful before SumatraPDF is installed: show the
        # command that would run, with the expected executable name.
        resolved_sumatra = sumatra_path or "SumatraPDF.exe"
    command = build_print_command(pdf, printer_name, resolved_sumatra, print_settings)

    if dry_run:
        return PrintResult(
            command=command, executed=False, returncode=None, stdout="", stderr=""
        )

    if sys.platform != "win32":
        raise PrintError(
            "Silent print hanya bisa dieksekusi di Windows (PC yang terhubung "
            "ke printer). Gunakan dry_run=True untuk melihat command-nya."
        )

    completed = subprocess.run(
        command,
        capture_output=True,
        text=True,
        timeout=timeout_seconds,
        check=False,
    )
    if completed.returncode != 0:
        raise PrintError(
            "SumatraPDF gagal mengirim ke printer "
            f"(exit code {completed.returncode}): "
            f"{completed.stderr.strip() or completed.stdout.strip()}"
        )

    return PrintResult(
        command=command,
        executed=True,
        returncode=completed.returncode,
        stdout=completed.stdout,
        stderr=completed.stderr,
    )
