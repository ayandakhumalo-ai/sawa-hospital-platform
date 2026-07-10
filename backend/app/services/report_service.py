"""Builds report datasets (admissions, discharges, bed-utilization, transfers,
readmissions) and exports them to PDF (reportlab) or Excel (openpyxl via pandas)."""
import io
from datetime import date, datetime
from typing import Any, Dict, List, Optional

import pandas as pd
from reportlab.lib import colors
from reportlab.lib.pagesizes import landscape, letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.models import (
    Admission,
    AdmissionStatus,
    Bed,
    BedStatus,
    Hospital,
    Transfer,
    Ward,
)

VALID_REPORT_TYPES = ["admissions", "discharges", "bed-utilization", "transfers", "readmissions"]


def build_report(
    db: Session,
    report_type: str,
    hospital_id: Optional[int] = None,
    ward_id: Optional[int] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
) -> Dict[str, Any]:
    if report_type not in VALID_REPORT_TYPES:
        raise ValueError(f"Unknown report type: {report_type}")

    hospitals = {h.id: h.name for h in db.query(Hospital).all()}

    if report_type in ("admissions", "discharges", "readmissions"):
        query = db.query(Admission)
        if hospital_id is not None:
            query = query.filter(Admission.hospital_id == hospital_id)
        if ward_id is not None:
            ward = db.get(Ward, ward_id)
            if ward is not None:
                query = query.filter(Admission.hospital_id == ward.hospital_id)
        date_col = Admission.discharge_date if report_type == "discharges" else Admission.admission_date
        if date_from is not None:
            query = query.filter(date_col >= date_from)
        if date_to is not None:
            query = query.filter(date_col <= date_to)
        if report_type == "discharges":
            query = query.filter(Admission.status == AdmissionStatus.Discharged)
        if report_type == "readmissions":
            query = query.filter(Admission.readmitted == "<30")

        rows = query.order_by(Admission.admission_date.desc()).limit(5000).all()
        columns = [
            "encounter_id",
            "patient_nbr",
            "hospital",
            "admission_date",
            "discharge_date",
            "status",
            "time_in_hospital",
            "readmitted",
        ]
        data = [
            {
                "encounter_id": a.encounter_id,
                "patient_nbr": a.patient_nbr,
                "hospital": hospitals.get(a.hospital_id, ""),
                "admission_date": a.admission_date.isoformat() if a.admission_date else None,
                "discharge_date": a.discharge_date.isoformat() if a.discharge_date else None,
                "status": a.status.value,
                "time_in_hospital": a.time_in_hospital,
                "readmitted": a.readmitted,
            }
            for a in rows
        ]
        counts_by_hospital: Dict[str, int] = {}
        for row in data:
            counts_by_hospital[row["hospital"] or "Unknown"] = counts_by_hospital.get(row["hospital"] or "Unknown", 0) + 1
        chart = [{"label": k, "value": v} for k, v in counts_by_hospital.items()]
        return {"title": report_type.replace("-", " ").title(), "columns": columns, "rows": data, "chart": chart}

    if report_type == "bed-utilization":
        bed_query = db.query(Bed)
        if hospital_id is not None:
            bed_query = bed_query.filter(Bed.hospital_id == hospital_id)
        if ward_id is not None:
            bed_query = bed_query.filter(Bed.ward_id == ward_id)
        beds = bed_query.all()
        ward_map = {w.id: w for w in db.query(Ward).all()}

        by_ward: Dict[int, List[Bed]] = {}
        for b in beds:
            by_ward.setdefault(b.ward_id, []).append(b)

        columns = ["ward", "hospital", "total_beds", "available", "occupied", "cleaning", "maintenance", "reserved", "occupancy_pct"]
        data = []
        for ward_id_key, ward_beds in by_ward.items():
            ward = ward_map.get(ward_id_key)
            total = len(ward_beds)
            occupied = sum(1 for b in ward_beds if b.status == BedStatus.Occupied)
            data.append(
                {
                    "ward": ward.name if ward else str(ward_id_key),
                    "hospital": hospitals.get(ward.hospital_id, "") if ward else "",
                    "total_beds": total,
                    "available": sum(1 for b in ward_beds if b.status == BedStatus.Available),
                    "occupied": occupied,
                    "cleaning": sum(1 for b in ward_beds if b.status == BedStatus.Cleaning),
                    "maintenance": sum(1 for b in ward_beds if b.status == BedStatus.Maintenance),
                    "reserved": sum(1 for b in ward_beds if b.status == BedStatus.Reserved),
                    "occupancy_pct": round((occupied / total) * 100, 1) if total else 0.0,
                }
            )
        chart = [{"label": row["ward"], "value": row["occupancy_pct"]} for row in data]
        return {"title": "Bed Utilization", "columns": columns, "rows": data, "chart": chart}

    if report_type == "transfers":
        query = db.query(Transfer)
        if hospital_id is not None:
            query = query.filter(
                (Transfer.source_hospital_id == hospital_id) | (Transfer.destination_hospital_id == hospital_id)
            )
        if date_from is not None:
            query = query.filter(Transfer.requested_at >= date_from)
        if date_to is not None:
            query = query.filter(Transfer.requested_at <= date_to)
        rows = query.order_by(Transfer.requested_at.desc()).limit(5000).all()
        columns = ["id", "patient_nbr", "source_hospital", "destination_hospital", "status", "requested_at"]
        data = [
            {
                "id": t.id,
                "patient_nbr": t.patient_nbr,
                "source_hospital": hospitals.get(t.source_hospital_id, ""),
                "destination_hospital": hospitals.get(t.destination_hospital_id, ""),
                "status": t.status.value,
                "requested_at": t.requested_at.isoformat() if t.requested_at else None,
            }
            for t in rows
        ]
        counts_by_status: Dict[str, int] = {}
        for row in data:
            counts_by_status[row["status"]] = counts_by_status.get(row["status"], 0) + 1
        chart = [{"label": k, "value": v} for k, v in counts_by_status.items()]
        return {"title": "Transfers", "columns": columns, "rows": data, "chart": chart}

    raise ValueError(f"Unhandled report type: {report_type}")


def export_pdf(report: Dict[str, Any]) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=landscape(letter))
    styles = getSampleStyleSheet()
    elements = [
        Paragraph(f"SAWA Report: {report['title']}", styles["Title"]),
        Paragraph(f"Generated: {datetime.utcnow().isoformat()} UTC", styles["Normal"]),
        Spacer(1, 12),
    ]

    columns = report["columns"]
    table_data = [columns] + [[str(row.get(c, "")) for c in columns] for row in report["rows"][:1000]]
    if len(table_data) == 1:
        table_data.append(["No data"] + [""] * (len(columns) - 1))

    table = Table(table_data, repeatRows=1)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1f3a5f")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTSIZE", (0, 0), (-1, -1), 7),
                ("GRID", (0, 0), (-1, -1), 0.25, colors.grey),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f0f0f0")]),
            ]
        )
    )
    elements.append(table)
    doc.build(elements)
    return buffer.getvalue()


def export_excel(report: Dict[str, Any]) -> bytes:
    buffer = io.BytesIO()
    df = pd.DataFrame(report["rows"], columns=report["columns"])
    with pd.ExcelWriter(buffer, engine="openpyxl") as writer:
        df.to_excel(writer, index=False, sheet_name=report["title"][:31] or "Report")
    return buffer.getvalue()
