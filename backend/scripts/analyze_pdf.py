"""CLI: analyse a PDF file and print the result as JSON.

Usage (from backend/):
    python scripts/analyze_pdf.py samples/sample.pdf
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.analyzer import PdfAnalysisError, analyze_pdf_bytes  # noqa: E402
from app.config import Settings  # noqa: E402


def main() -> int:
    if len(sys.argv) != 2:
        print("Usage: python scripts/analyze_pdf.py <file.pdf>", file=sys.stderr)
        return 2

    path = Path(sys.argv[1])
    if not path.is_file():
        print(f"File tidak ditemukan: {path}", file=sys.stderr)
        return 2

    settings = Settings.from_env()
    try:
        result = analyze_pdf_bytes(path.read_bytes(), settings)
    except PdfAnalysisError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1

    print(json.dumps(result.to_dict(), indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
