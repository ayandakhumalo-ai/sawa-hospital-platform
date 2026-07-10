"""Parses IDS_mapping.csv (three stacked lookup tables separated by blank lines)
and exposes them as id->description maps for the frontend to render human-readable
admission type / discharge disposition / admission source labels."""
import csv
import os
from pathlib import Path
from typing import Dict

from fastapi import APIRouter

router = APIRouter(prefix="/lookups", tags=["lookups"])

# backend/app/api/routers/lookups.py -> parents[3] == backend/ -> parents[4] == project root (sawa/)
_PROJECT_ROOT = Path(__file__).resolve().parents[4]
DEFAULT_IDS_MAPPING_PATH = _PROJECT_ROOT / "data" / "IDS_mapping.csv"
IDS_MAPPING_PATH = Path(os.environ.get("IDS_MAPPING_CSV", str(DEFAULT_IDS_MAPPING_PATH)))

_SECTION_KEYS = ["admission_type", "discharge_disposition", "admission_source"]


def parse_ids_mapping(path: Path) -> Dict[str, Dict[str, str]]:
    """Parses the stacked lookup CSV into {section_key: {id: description}}."""
    result: Dict[str, Dict[str, str]] = {key: {} for key in _SECTION_KEYS}
    if not path.exists():
        return result

    with open(path, newline="", encoding="utf-8") as f:
        reader = csv.reader(f)
        rows = list(reader)

    section_idx = -1
    header_seen = False
    for row in rows:
        if not row or all((cell or "").strip() == "" for cell in row):
            # blank line separates sections; next non-blank row is a new header
            header_seen = False
            continue
        if not header_seen:
            # this row is a header like "admission_type_id,description"
            header_seen = True
            section_idx += 1
            continue
        if section_idx < 0 or section_idx >= len(_SECTION_KEYS):
            continue
        key = _SECTION_KEYS[section_idx]
        id_value = (row[0] or "").strip()
        description = (row[1].strip() if len(row) > 1 else "").strip()
        if id_value == "":
            continue
        result[key][id_value] = description

    return result


@router.get("")
def get_lookups():
    return parse_ids_mapping(IDS_MAPPING_PATH)
