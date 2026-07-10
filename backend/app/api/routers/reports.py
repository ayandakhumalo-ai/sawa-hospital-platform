"""Report endpoints: JSON dataset + PDF/Excel export, for
admissions | discharges | bed-utilization | transfers | readmissions."""
from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.core.security import require_role
from app.db.base import get_db
from app.models.models import UserRole
from app.services.report_service import VALID_REPORT_TYPES, build_report, export_excel, export_pdf

router = APIRouter(prefix="/reports", tags=["reports"])


def _validate_type(report_type: str):
    if report_type not in VALID_REPORT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid report type '{report_type}'. Must be one of {VALID_REPORT_TYPES}",
        )


@router.get(
    "/{report_type}",
    dependencies=[Depends(require_role(UserRole.head_of_quality, UserRole.bed_manager))],
)
def get_report(
    report_type: str,
    hospital_id: Optional[int] = None,
    ward_id: Optional[int] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    db: Session = Depends(get_db),
):
    _validate_type(report_type)
    return build_report(db, report_type, hospital_id, ward_id, date_from, date_to)


@router.get(
    "/{report_type}/export",
    dependencies=[Depends(require_role(UserRole.head_of_quality, UserRole.bed_manager))],
)
def export_report(
    report_type: str,
    format: str = Query(pattern="^(pdf|excel)$"),
    hospital_id: Optional[int] = None,
    ward_id: Optional[int] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    db: Session = Depends(get_db),
):
    _validate_type(report_type)
    report = build_report(db, report_type, hospital_id, ward_id, date_from, date_to)

    if format == "pdf":
        content = export_pdf(report)
        media_type = "application/pdf"
        filename = f"{report_type}.pdf"
    else:
        content = export_excel(report)
        media_type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        filename = f"{report_type}.xlsx"

    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
