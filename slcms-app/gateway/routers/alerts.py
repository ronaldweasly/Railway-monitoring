"""Alert endpoints."""

import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import get_db, Alert, User
from models.schemas import AlertOut, AlertAcknowledge
from middleware.auth import get_current_user

router = APIRouter()


@router.get("", response_model=list[AlertOut])
async def list_alerts(
    pnr: str | None = None,
    severity: str | None = None,
    acknowledged: bool | None = None,
    limit: int = Query(default=50, le=200),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    """List alerts with optional filters."""
    query = select(Alert).order_by(Alert.timestamp.desc()).limit(limit)
    if pnr:
        query = query.where(Alert.train_pnr == pnr)
    if severity:
        query = query.where(Alert.severity == severity)
    if acknowledged is not None:
        query = query.where(Alert.acknowledged == acknowledged)

    result = await db.execute(query)
    alerts = result.scalars().all()
    return [AlertOut.model_validate(a) for a in alerts]


@router.put("/{alert_id}/acknowledge", response_model=AlertOut)
async def acknowledge_alert(
    alert_id: int,
    data: AlertAcknowledge,
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    result = await db.execute(select(Alert).where(Alert.id == alert_id))
    alert = result.scalar_one_or_none()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    alert.acknowledged = True
    alert.acknowledged_at = datetime.utcnow()
    alert.acknowledged_by = data.acknowledged_by
    await db.commit()
    await db.refresh(alert)
    return AlertOut.model_validate(alert)


@router.get("/history", response_model=list[AlertOut])
async def alert_history(
    pnr: str | None = None,
    limit: int = Query(default=100, le=500),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    query = select(Alert).order_by(Alert.timestamp.desc()).limit(limit)
    if pnr:
        query = query.where(Alert.train_pnr == pnr)
    result = await db.execute(query)
    alerts = result.scalars().all()
    return [AlertOut.model_validate(a) for a in alerts]
