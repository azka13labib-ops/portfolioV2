"""CLI (Windows): list installed printer names exactly as Windows sees them.

Usage (from backend/):
    python scripts/list_printers.py
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.printing import PrintError, list_printers_windows  # noqa: E402


def main() -> int:
    try:
        printers = list_printers_windows()
    except PrintError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1

    if not printers:
        print("Tidak ada printer terinstall.")
        return 1

    print("Printer terinstall:")
    for name in printers:
        print(f"  - {name}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
