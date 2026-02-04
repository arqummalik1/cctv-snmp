from sqlalchemy import Column, Integer, String, DateTime, Boolean, ForeignKey, Enum, Text
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from database.database import Base


class DeviceType(enum.Enum):
    CCTV = "CCTV"
    SWITCH = "SWITCH"
    NODE = "NODE"


class DeviceStatus(enum.Enum):
    UP = "UP"
    DOWN = "DOWN"
    UNKNOWN = "UNKNOWN"


class SNMPVersion(enum.Enum):
    V1 = "v1"
    V2C = "v2c"


class Device(Base):
    __tablename__ = "devices"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    device_type = Column(Enum(DeviceType), nullable=False)
    node_id = Column(Integer, ForeignKey("nodes.id"), nullable=False)
    ip_address = Column(String(45), nullable=False, index=True)  # IPv6 compatible
    rtsp_url = Column(String(500))  # For CCTV cameras
    snmp_enabled = Column(Boolean, default=False)
    snmp_version = Column(Enum(SNMPVersion), default=SNMPVersion.V2C)
    snmp_community = Column(String(100), default="public")
    monitoring_interval = Column(Integer, default=30)  # seconds
    status = Column(Enum(DeviceStatus), default=DeviceStatus.UNKNOWN)
    last_checked = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    node = relationship("Node", back_populates="devices")
    alerts = relationship("Alert", back_populates="device", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Device(id={self.id}, name='{self.name}', type='{self.device_type.value}', ip='{self.ip_address}')>"
