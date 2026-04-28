#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
COPY THIS FILE OUTSIDE the Next.js project (e.g. D:\\tools\\tareekh-convert\\convert.py).
Implement build_book_text() with your OCR cleanup + chapter splitting logic.

Output target inside repo (set env or use --output):
  .../data/raw/history/tareekh-full.txt

Then run ingest from repo root:
  npm run ingest:tareekh -- --input data/raw/history/tareekh-full.txt --out data/history/tareekh-ul-khulafa --write-index
"""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path


def build_book_text(raw: str) -> str:
    """
    Replace this stub: map raw OCR / merged pages → ingest-format string.

    Return UTF-8 text with blocks like:

      @@@@ CHAPTER:muqadima
      title_ur: ...
      title_en: ...
      ---
      # Heading|||Heading EN
      ...

    Chapter ids must match: muqadima, abu-bakr, umar, uthman, ali,
    umayyad, abbasid, major-rulers
    """
    raise NotImplementedError(
        "Implement build_book_text() with your conversion logic, "
        "or paste formatted output manually into tareekh-full.txt."
    )


def default_output_path() -> Path:
    env = os.environ.get("TAREEKH_INGEST_OUT", "").strip()
    if env:
        return Path(env)
    # Fallback: assume stub copied next to repo parent — user should set TAREEKH_INGEST_OUT
    here = Path(__file__).resolve()
    return here.parent / "data" / "raw" / "history" / "tareekh-full.txt"


def main() -> None:
    p = argparse.ArgumentParser(description="Convert raw book text → tareekh ingest format")
    p.add_argument("--input", "-i", required=True, help="Plain text from OCR / export (UTF-8)")
    p.add_argument(
        "--output",
        "-o",
        default=None,
        help="Where to write tareekh-full.txt (default: $TAREEKH_INGEST_OUT or see script)",
    )
    args = p.parse_args()

    inp = Path(args.input)
    raw = inp.read_text(encoding="utf-8", errors="replace")
    out_text = build_book_text(raw)

    out_path = Path(args.output) if args.output else default_output_path()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(out_text, encoding="utf-8", newline="\n")
    print(f"Wrote {out_path} ({len(out_text)} chars)")


if __name__ == "__main__":
    try:
        main()
    except NotImplementedError as e:
        print(str(e), file=sys.stderr)
        sys.exit(2)
