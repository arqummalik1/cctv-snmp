from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from database.database import get_db
from models.node import Node
from models.device import Device
from pydantic import BaseModel
from datetime import datetime

router = APIRouter()


# Pydantic models
class NodeCreate(BaseModel):
    name: str
    location_description: str = None


class NodeUpdate(BaseModel):
    name: str = None
    location_description: str = None


class NodeResponse(BaseModel):
    id: int
    name: str
    location_description: str = None
    created_at: datetime
    device_count: int = 0

    class Config:
        from_attributes = True


class NodeWithDevices(NodeResponse):
    devices: List[dict] = []

    class Config:
        from_attributes = True


@router.post("/", response_model=NodeResponse)
async def create_node(node: NodeCreate, db: Session = Depends(get_db)):
    """Create a new node"""
    db_node = Node(
        name=node.name,
        location_description=node.location_description
    )
    db.add(db_node)
    db.commit()
    db.refresh(db_node)
    return db_node


@router.get("/", response_model=List[NodeResponse])
async def get_nodes(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    """Get all nodes with device count"""
    nodes = db.query(Node).offset(skip).limit(limit).all()
    
    # Add device count for each node
    result = []
    for node in nodes:
        device_count = db.query(Device).filter(Device.node_id == node.id).count()
        node_dict = {
            "id": node.id,
            "name": node.name,
            "location_description": node.location_description,
            "created_at": node.created_at,
            "device_count": device_count
        }
        result.append(NodeResponse(**node_dict))
    
    return result


@router.get("/{node_id}", response_model=NodeWithDevices)
async def get_node(node_id: int, db: Session = Depends(get_db)):
    """Get a specific node with its devices"""
    node = db.query(Node).filter(Node.id == node_id).first()
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")
    
    # Get devices for this node
    devices = db.query(Device).filter(Device.node_id == node_id).all()
    device_list = []
    for device in devices:
        device_list.append({
            "id": device.id,
            "name": device.name,
            "device_type": device.device_type.value,
            "ip_address": device.ip_address,
            "status": device.status.value,
            "last_checked": device.last_checked
        })
    
    node_dict = {
        "id": node.id,
        "name": node.name,
        "location_description": node.location_description,
        "created_at": node.created_at,
        "device_count": len(device_list),
        "devices": device_list
    }
    
    return NodeWithDevices(**node_dict)


@router.put("/{node_id}", response_model=NodeResponse)
async def update_node(node_id: int, node_update: NodeUpdate, db: Session = Depends(get_db)):
    """Update a node"""
    db_node = db.query(Node).filter(Node.id == node_id).first()
    if not db_node:
        raise HTTPException(status_code=404, detail="Node not found")
    
    update_data = node_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_node, field, value)
    
    db.commit()
    db.refresh(db_node)
    
    # Add device count
    device_count = db.query(Device).filter(Device.node_id == node_id).count()
    node_dict = {
        "id": db_node.id,
        "name": db_node.name,
        "location_description": db_node.location_description,
        "created_at": db_node.created_at,
        "device_count": device_count
    }
    
    return NodeResponse(**node_dict)


@router.delete("/{node_id}")
async def delete_node(node_id: int, db: Session = Depends(get_db)):
    """Delete a node"""
    db_node = db.query(Node).filter(Node.id == node_id).first()
    if not db_node:
        raise HTTPException(status_code=404, detail="Node not found")
    
    db.delete(db_node)
    db.commit()
    return {"message": "Node deleted successfully"}
