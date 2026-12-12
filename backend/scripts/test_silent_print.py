"""CLI (Windows): test silent print through SumatraPDF.

Dry-run by default: prints the exact command without printing anything.
Add --execute to actually send the job to the printer spooler.

Usage (from backend/):
    python scripts/test_silent_print.py samples/sample.pdf --printer "Bullzip PDF Printer"
    python scripts/test_silent_print.py samples/sample.pdf --printer "Bullzip PDF Printer" --execute
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.printing import PrintError, silent_print  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description="Tes silent print SumatraPDF")
    parser.add_argument("pdf", help="Path file PDF yang akan dicetak")
    parser.add_argument(
        "--printer",
        default=os.getenv("DEFAULT_PRINTER"),
        help='Nama printer persis seperti di Windows, mis. "Bullzip PDF Printer"',
    )
    parser.add_argument(
        "--sumatra",
        default=os.getenv("SUMATRA_PDF_PATH"),
        help="Path SumatraPDF.exe (default: cari otomatis)",
    )
    parser.add_argument(
        "--settings",
        default=os.getenv("PRINT_SETTINGS", "fit"),
        help='SumatraPDF print-settings, default "fit"',
    )
    parser.add_argument(
        "--execute",
        action="store_true",
        help="Benar-benar kirim ke printer. Tanpa flag ini hanya dry-run.",
    )
    args = parser.parse_args()

    if not args.printer:
        print(
            'Error: --printer wajib diisi (atau set DEFAULT_PRINTER). '
            "Lihat nama printer dengan: python scripts/list_printers.py",
            file=sys.stderr,
        )
        return 2

    try:
        result = silent_print(
            args.pdf,
            printer_name=args.printer,
            sumatra_path=args.sumatra,
            print_settings=args.settings,
            dry_run=not args.execute,
        )
    except (PrintError, subprocess.TimeoutExpired) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1

    print(
        json.dumps(
            {
                "executed": result.executed,
                "returncode": result.returncode,
                "command": result.command,
            },
            indent=2,
        )
    )
    if not result.executed:
        print("\nDry-run saja, belum mencetak. Tambahkan --execute untuk tes beneran.")
    else:
        print("\nJob terkirim ke spooler. Cek output printer virtual / fisik kamu.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
