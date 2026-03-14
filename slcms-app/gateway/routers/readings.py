"""Sensor readings endpoints."""

import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func, cast, Date
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import get_db, LocomotiveReading, Threshold, User
from models.schemas import ReadingOut, ReadingCreate
from middleware.auth import get_current_user
from routers.trains import evaluate_health

router = APIRouter()


@router.get("", response_model=dict)
async def get_readings(
    pnr: str = Query(...),
    date: str = Query(..., pattern=r"^\d{4}-\d{2}-\d{2}$"),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    """Get sensor readings for a train on a specific date."""
    try:
        selected_date = datetime.strptime(date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format")

    # Get thresholds
    th_result = await db.execute(select(Threshold).where(Threshold.id == 1))
    th = th_result.scalar_one_or_none()
    thresholds = {
        "temp_warning": th.temp_warning if th else 80.0,
        "temp_critical": th.temp_critical if th else 90.0,
        "vib_warning": th.vib_warning if th else 6.0,
        "vib_critical": th.vib_critical if th else 8.0,
        "pressure_warning": th.pressure_warning if th else 4.0,
        "pressure_critical": th.pressure_critical if th else 3.0,
    }

    result = await db.execute(
        select(LocomotiveReading)
        .where(LocomotiveReading.train_pnr == pnr)
        .where(cast(LocomotiveReading.timestamp, Date) == selected_date)
        .order_by(LocomotiveReading.timestamp.asc())
    )
    readings = result.scalars().all()

    data = []
    for r in readings:
        status = evaluate_health(r.temperature, r.vibration, r.brake_pressure, thresholds)
        data.append({
            "timestamp": r.timestamp.isoformat() if isinstance(r.timestamp, datetime) else r.timestamp,
            "temperature": r.temperature,
            "vibration": r.vibration,
            "brake_pressure": r.brake_pressure,
            "fuel_consumption": r.fuel_consumption or 0.0,
            "speed": r.speed or 0.0,
            "train_pnr": r.train_pnr,
            "status": status,
        })

    statuses = [d["status"] for d in data]
    overall = "Good"
    if "Critical" in statuses:
        overall = "Critical"
    elif "Warning" in statuses:
        overall = "Warning"

    labels = []
    for d in data:
        ts = d["timestamp"]
        if isinstance(ts, str):
            try:
                labels.append(datetime.fromisoformat(ts).strftime("%H:%M:%S"))
            except ValueError:
                labels.append(ts)
        else:
            labels.append(ts.strftime("%H:%M:%S"))

    chart_data = {
        "labels": labels,
        "temperature": [d["temperature"] for d in data],
        "vibration": [d["vibration"] for d in data],
        "brake_pressure": [d["brake_pressure"] for d in data],
    }

    return {"data": data, "chart_data": chart_data, "overall_status": overall}


@router.post("", status_code=201)
async def add_reading(
    reading: ReadingCreate,
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    """Add a manual sensor reading."""
    new_reading = LocomotiveReading(
        timestamp=datetime.utcnow(),
        temperature=reading.temperature,
        vibration=reading.vibration,
        brake_pressure=reading.brake_pressure,
        fuel_consumption=reading.fuel_consumption,
        speed=reading.speed,
        latitude=reading.latitude,
        longitude=reading.longitude,
        train_pnr=reading.train_pnr,
    )
    db.add(new_reading)
    await db.commit()
    return {"status": "success", "message": "Reading added"}


@router.get("/stats")
async def get_reading_stats(
    pnr: str = Query(...),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    """Get aggregated stats for a train's readings."""
    result = await db.execute(
        select(
            func.avg(LocomotiveReading.temperature).label("avg_temp"),
            func.max(LocomotiveReading.temperature).label("max_temp"),
            func.min(LocomotiveReading.temperature).label("min_temp"),
            func.avg(LocomotiveReading.vibration).label("avg_vib"),
            func.max(LocomotiveReading.vibration).label("max_vib"),
            func.avg(LocomotiveReading.brake_pressure).label("avg_pressure"),
            func.min(LocomotiveReading.brake_pressure).label("min_pressure"),
            func.count(LocomotiveReading.id).label("total_readings"),
        ).where(LocomotiveReading.train_pnr == pnr)
    )
    row = result.one()
    return {
        "train_pnr": pnr,
        "avg_temperature": round(float(row.avg_temp or 0), 1),
        "max_temperature": round(float(row.max_temp or 0), 1),
        "min_temperature": round(float(row.min_temp or 0), 1),
        "avg_vibration": round(float(row.avg_vib or 0), 1),
        "max_vibration": round(float(row.max_vib or 0), 1),
        "avg_brake_pressure": round(float(row.avg_pressure or 0), 1),
        "min_brake_pressure": round(float(row.min_pressure or 0), 1),
        "total_readings": row.total_readings,
    }
