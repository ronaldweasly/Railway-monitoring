"""Train CRUD and location endpoints."""

import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import get_db, Train, LocomotiveReading, Threshold
from models.schemas import TrainOut, TrainLocationOut
from middleware.auth import get_current_user, User

# Route data (same as existing app.py ROUTES)
ROUTES = {
    'DELHI_MUMBAI': [
        [28.6139, 77.2090], [28.50, 77.24], [27.1767, 78.0081], [26.2183, 78.1828],
        [25.4358, 78.5685], [24.25, 78.43], [23.2599, 77.4126], [22.7196, 75.8577],
        [22.30, 75.30], [21.1702, 72.8311], [20.25, 72.90], [19.2183, 72.8631],
        [19.0760, 72.8777],
    ],
    'MUMBAI_CHENNAI': [
        [19.0760, 72.8777], [18.5204, 73.8567], [17.68, 75.90], [17.30, 76.83],
        [16.82, 77.35], [15.13, 76.92], [14.46, 77.60], [14.68, 78.82],
        [13.62, 79.41], [13.0827, 80.2707],
    ],
    'KOLKATA_DELHI': [
        [22.5726, 88.3639], [23.38, 87.32], [23.8041, 86.4412], [24.80, 85.00],
        [25.3176, 82.9739], [25.43, 81.84], [26.4499, 80.3319], [27.48, 78.58],
        [28.6139, 77.2090],
    ],
    'CHENNAI_HYDERABAD': [
        [13.0827, 80.2707], [14.44, 79.98], [15.50, 80.04], [16.5062, 80.6480],
        [17.00, 81.77], [17.3850, 78.4867],
    ],
    'BANGALORE_MUMBAI': [
        [12.9716, 77.5946], [13.92, 77.50], [14.82, 76.92], [15.33, 76.47],
        [15.8497, 74.4977], [16.85, 74.58], [17.65, 74.01], [18.5204, 73.8567],
        [19.0760, 72.8777],
    ],
    'HYDERABAD_BANGALORE': [
        [17.3850, 78.4867], [16.20, 77.78], [15.82, 77.27], [14.4673, 77.5942],
        [13.63, 77.49], [12.9716, 77.5946],
    ],
    'PUNE_AHMEDABAD': [
        [18.5204, 73.8567], [19.08, 73.26], [19.29, 73.08], [19.75, 72.75],
        [21.1702, 72.8311], [21.76, 72.90], [22.30, 73.18], [22.69, 72.86],
        [23.0225, 72.5714],
    ],
    'AHMEDABAD_DELHI': [
        [23.0225, 72.5714], [23.58, 72.93], [24.28, 72.85], [24.89, 74.62],
        [26.29, 74.63], [26.9124, 75.7873], [27.50, 76.62], [28.4595, 77.0266],
        [28.6139, 77.2090],
    ],
}


def evaluate_health(temp: float, vib: float, pressure: float, thresholds: dict) -> str:
    if (temp > thresholds["temp_critical"] or vib > thresholds["vib_critical"]
            or pressure < thresholds["pressure_critical"]):
        return "Critical"
    if (temp > thresholds["temp_warning"] or vib > thresholds["vib_warning"]
            or pressure < thresholds["pressure_warning"]):
        return "Warning"
    return "Good"


router = APIRouter()


@router.get("", response_model=list[TrainOut])
async def list_trains(db: AsyncSession = Depends(get_db), _user: User = Depends(get_current_user)):
    result = await db.execute(select(Train).order_by(Train.name))
    trains = result.scalars().all()
    return [TrainOut.model_validate(t) for t in trains]


@router.get("/locations", response_model=list[TrainLocationOut])
async def get_train_locations(
    pnr: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    query = select(Train)
    if pnr:
        query = query.where(Train.pnr == pnr)
    result = await db.execute(query)
    trains = result.scalars().all()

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

    locations = []
    for train in trains:
        # Get latest reading for health
        r_result = await db.execute(
            select(LocomotiveReading)
            .where(LocomotiveReading.train_pnr == train.pnr)
            .order_by(LocomotiveReading.id.desc())
            .limit(1)
        )
        latest = r_result.scalar_one_or_none()
        health_status = "Good"
        if latest:
            health_status = evaluate_health(
                latest.temperature, latest.vibration, latest.brake_pressure, thresholds
            )

        route_name = train.route_name or "DELHI_MUMBAI"
        route = ROUTES.get(route_name, ROUTES["DELHI_MUMBAI"])

        locations.append(TrainLocationOut(
            pnr=train.pnr,
            name=train.name,
            location=train.current_location,
            latitude=train.latitude,
            longitude=train.longitude,
            speed=train.speed,
            status=train.status,
            health_status=health_status,
            route=route,
            route_index=train.route_index,
            direction=train.direction,
        ))
    return locations


@router.get("/{pnr}", response_model=TrainOut)
async def get_train(pnr: str, db: AsyncSession = Depends(get_db), _user: User = Depends(get_current_user)):
    result = await db.execute(select(Train).where(Train.pnr == pnr))
    train = result.scalar_one_or_none()
    if not train:
        raise HTTPException(status_code=404, detail="Train not found")
    return TrainOut.model_validate(train)
