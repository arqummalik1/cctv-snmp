from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from database.database import get_db
from models.device import Device, DeviceType, DeviceStatus, SNMPVersion
from models.node import Node
from models.alert import Alert, EventType, Severity, AlertSource
from pydantic import BaseModel
from datetime import datetime

router = APIRouter()


# Pydantic models
class DeviceCreate(BaseModel):
    name: str
    device_type: DeviceType
    node_id: int
    ip_address: str
    rtsp_url: Optional[str] = None
    snmp_enabled: bool = False
    snmp_version: SNMPVersion = SNMPVersion.V2C
    snmp_community: str = "public"
    monitoring_interval: int = 30


class DeviceUpdate(BaseModel):
    name: Optional[str] = None
    device_type: Optional[DeviceType] = None
    node_id: Optional[int] = None
    ip_address: Optional[str] = None
    rtsp_url: Optional[str] = None
    snmp_enabled: Optional[bool] = None
    snmp_version: Optional[SNMPVersion] = None
    snmp_community: Optional[str] = None
    monitoring_interval: Optional[int] = None


class DeviceResponse(BaseModel):
    id: int
    name: str
    device_type: str
    node_id: int
    ip_address: str
    rtsp_url: Optional[str] = None
    snmp_enabled: bool
    snmp_version: str
    snmp_community: str
    monitoring_interval: int
    status: str
    last_checked: Optional[datetime] = None
    created_at: datetime
    node_name: str = None

    class Config:
        from_attributes = True


@router.post("/", response_model=DeviceResponse)
async def create_device(device: DeviceCreate, db: Session = Depends(get_db)):
    """Create a new device"""
    # Verify node exists
    node = db.query(Node).filter(Node.id == device.node_id).first()
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")
    
    db_device = Device(
        name=device.name,
        device_type=device.device_type,
        node_id=device.node_id,
        ip_address=device.ip_address,
        rtsp_url=device.rtsp_url,
        snmp_enabled=device.snmp_enabled,
        snmp_version=device.snmp_version,
        snmp_community=device.snmp_community,
        monitoring_interval=device.monitoring_interval
    )
    db.add(db_device)
    db.commit()
    db.refresh(db_device)
    
    # Add node name for response
    response_dict = db_device.__dict__.copy()
    response_dict['node_name'] = node.name
    response_dict['device_type'] = db_device.device_type.value
    response_dict['snmp_version'] = db_device.snmp_version.value
    response_dict['status'] = db_device.status.value
    
    return DeviceResponse(**response_dict)


@router.get("/", response_model=List[DeviceResponse])
async def get_devices(
    skip: int = 0, 
    limit: int = 100, 
    node_id: Optional[int] = None,
    device_type: Optional[DeviceType] = None,
    status: Optional[DeviceStatus] = None,
    db: Session = Depends(get_db)
):
    """Get all devices with optional filters"""
    query = db.query(Device).join(Node)
    
    if node_id:
        query = query.filter(Device.node_id == node_id)
    if device_type:
        query = query.filter(Device.device_type == device_type)
    if status:
        query = query.filter(Device.status == status)
    
    devices = query.offset(skip).limit(limit).all()
    
    result = []
    for device in devices:
        response_dict = {
            "id": device.id,
            "name": device.name,
            "device_type": device.device_type.value,
            "node_id": device.node_id,
            "ip_address": device.ip_address,
            "rtsp_url": device.rtsp_url,
            "snmp_enabled": device.snmp_enabled,
            "snmp_version": device.snmp_version.value,
            "snmp_community": device.snmp_community,
            "monitoring_interval": device.monitoring_interval,
            "status": device.status.value,
            "last_checked": device.last_checked,
            "created_at": device.created_at,
            "node_name": device.node.name
        }
        result.append(DeviceResponse(**response_dict))
    
    return result


@router.get("/{device_id}", response_model=DeviceResponse)
async def get_device(device_id: int, db: Session = Depends(get_db)):
    """Get a specific device"""
    device = db.query(Device).join(Node).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    response_dict = {
        "id": device.id,
        "name": device.name,
        "device_type": device.device_type.value,
        "node_id": device.node_id,
        "ip_address": device.ip_address,
        "rtsp_url": device.rtsp_url,
        "snmp_enabled": device.snmp_enabled,
        "snmp_version": device.snmp_version.value,
        "snmp_community": device.snmp_community,
        "monitoring_interval": device.monitoring_interval,
        "status": device.status.value,
        "last_checked": device.last_checked,
        "created_at": device.created_at,
        "node_name": device.node.name
    }
    
    return DeviceResponse(**response_dict)


@router.put("/{device_id}", response_model=DeviceResponse)
async def update_device(device_id: int, device_update: DeviceUpdate, db: Session = Depends(get_db)):
    """Update a device"""
    db_device = db.query(Device).filter(Device.id == device_id).first()
    if not db_device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    update_data = device_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_device, field, value)
    
    db_device.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(db_device)
    
    # Add node name for response
    node = db.query(Node).filter(Node.id == db_device.node_id).first()
    response_dict = {
        "id": db_device.id,
        "name": db_device.name,
        "device_type": db_device.device_type.value,
        "node_id": db_device.node_id,
        "ip_address": db_device.ip_address,
        "rtsp_url": db_device.rtsp_url,
        "snmp_enabled": db_device.snmp_enabled,
        "snmp_version": db_device.snmp_version.value,
        "snmp_community": db_device.snmp_community,
        "monitoring_interval": db_device.monitoring_interval,
        "status": db_device.status.value,
        "last_checked": db_device.last_checked,
        "created_at": db_device.created_at,
        "node_name": node.name if node else None
    }
    
    return DeviceResponse(**response_dict)


@router.delete("/{device_id}")
async def delete_device(device_id: int, db: Session = Depends(get_db)):
    """Delete a device"""
    db_device = db.query(Device).filter(Device.id == device_id).first()
    if not db_device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    db.delete(db_device)
    db.commit()
    return {"message": "Device deleted successfully"}


@router.post("/{device_id}/refresh")
async def refresh_device_status(device_id: int, db: Session = Depends(get_db)):
    """Manually refresh device status"""
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    # This will trigger immediate status check
    # The actual checking logic will be implemented in the polling engine
    device.last_checked = datetime.utcnow()
    db.commit()
    
    return {"message": "Device refresh queued", "device_id": device_id}
