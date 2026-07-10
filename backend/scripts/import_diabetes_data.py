#!/usr/bin/env python3
"""CLI entrypoint for importing the UCI diabetes dataset CSV into SAWA.

Usage:
    python scripts/import_diabetes_data.py                      # import ALL rows
    python scripts/import_diabetes_data.py --limit 20000        # import first 20000 rows (testing)
    python scripts/import_diabetes_data.py --csv /path/to.csv   # override CSV path
"""
import argparse
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.db.base import SessionLocal
from app.services.import_service import run_import

DEFAULT_CSV_PATH = Path(__file__).resolve().parents[2] / "data" / "diabetic_data.csv"


def main():
    parser = argparse.ArgumentParser(description="Import diabetic_data.csv into SAWA.")
    parser.add_argument("--limit", type=int, default=None, help="Only import the first N rows (default: import all rows).")
    parser.add_argument("--csv", type=str, default=str(DEFAULT_CSV_PATH), help="Path to diabetic_data.csv")
    parser.add_argument("--seed", type=int, default=42, help="Random seed for reproducible hospital/status assignment.")
    args = parser.parse_args()

    csv_path = Path(args.csv)
    if not csv_path.exists():
        print(f"ERROR: CSV file not found at {csv_path}")
        sys.exit(1)

    db = SessionLocal()
    start = time.time()
    try:
        result = run_import(db, str(csv_path), limit=args.limit, seed=args.seed)
    finally:
        db.close()
    elapsed = time.time() - start

    print(f"\nImport finished in {elapsed:.1f}s.")
    print(result)


if __name__ == "__main__":
    main()
