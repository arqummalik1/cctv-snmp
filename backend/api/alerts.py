from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from database.database import get_db
from models.alert import Alert, EventType, Severity, AlertSource
from models.device import Device
from models.node import Node
from pydantic import BaseModel
from datetime import datetime

router = APIRouter()


# Pydantic models
class AlertResponse(BaseModel):
    id: int
    device_id: int
    node_id: int
    event_type: str
    severity: str
    source: str
    timestamp: datetime
    message: str
    device_name: str = None
    node_name: str = None

    class Config:
        from_attributes = True


@router.get("/", response_model=List[AlertResponse])
async def get_alerts(
    skip: int = 0,
    limit: int = 100,
    device_id: Optional[int] = None,
    node_id: Optional[int] = None,
    severity: Optional[Severity] = None,
    event_type: Optional[EventType] = None,
    source: Optional[AlertSource] = None,
    db: Session = Depends(get_db)
):
    """Get alerts with optional filters"""
    query = db.query(Alert).join(Device).join(Node).order_by(Alert.timestamp.desc())
    
    if device_id:
        query = query.filter(Alert.device_id == device_id)
    if node_id:
        query = query.filter(Alert.node_id == node_id)
    if severity:
        query = query.filter(Alert.severity == severity)
    if event_type:
        query = query.filter(Alert.event_type == event_type)
    if source:
        query = query.filter(Alert.source == source)
    
    alerts = query.offset(skip).limit(limit).all()
    
    result = []
    for alert in alerts:
        alert_dict = {
            "id": alert.id,
            "device_id": alert.device_id,
            "node_id": alert.node_id,
            "event_type": alert.event_type.value,
            "severity": alert.severity.value,
            "source": alert.source.value,
            "timestamp": alert.timestamp,
            "message": alert.message,
            "device_name": alert.device.name if alert.device else None,
            "node_name": alert.node.name if alert.node else None
        }
        result.append(AlertResponse(**alert_dict))
    
    return result


@router.get("/{alert_id}", response_model=AlertResponse)
async def get_alert(alert_id: int, db: Session = Depends(get_db)):
    """Get a specific alert"""
    alert = db.query(Alert).join(Device).join(Node).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    
    alert_dict = {
        "id": alert.id,
        "device_id": alert.device_id,
        "node_id": alert.node_id,
        "event_type": alert.event_type.value,
        "severity": alert.severity.value,
        "source": alert.source.value,
        "timestamp": alert.timestamp,
        "message": alert.message,
        "device_name": alert.device.name if alert.device else None,
        "node_name": alert.node.name if alert.node else None
    }
    
    return AlertResponse(**alert_dict)


@router.get("/stats/summary")
async def get_alerts_summary(db: Session = Depends(get_db)):
    """Get alert statistics for dashboard"""
    total_alerts = db.query(Alert).count()
    critical_alerts = db.query(Alert).filter(Alert.severity == Severity.CRITICAL).count()
    warning_alerts = db.query(Alert).filter(Alert.severity == Severity.WARNING).count()
    info_alerts = db.query(Alert).filter(Alert.severity == Severity.INFO).count()
    
    # Recent alerts (last 24 hours)
    recent_time = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    recent_alerts = db.query(Alert).filter(Alert.timestamp >= recent_time).count()
    
    return {
        "total_alerts": total_alerts,
        "critical_alerts": critical_alerts,
        "warning_alerts": warning_alerts,
        "info_alerts": info_alerts,
        "recent_alerts": recent_alerts
    }


@router.delete("/cleanup")
async def cleanup_old_alerts(days: int = 30, db: Session = Depends(get_db)):
    """Clean up alerts older than specified days"""
    cutoff_date = datetime.utcnow() - timedelta(days=days)
    deleted_count = db.query(Alert).filter(Alert.timestamp < cutoff_date).delete()
    db.commit()
    
    return {"message": f"Deleted {deleted_count} old alerts"}
