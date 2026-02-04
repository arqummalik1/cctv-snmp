from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum, Text
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from database.database import Base


class EventType(enum.Enum):
    UP = "UP"
    DOWN = "DOWN"
    SNMP_TRAP = "SNMP_TRAP"
    STREAM_LOST = "STREAM_LOST"


class Severity(enum.Enum):
    INFO = "INFO"
    WARNING = "WARNING"
    CRITICAL = "CRITICAL"


class AlertSource(enum.Enum):
    POLLING = "POLLING"
    TRAP = "TRAP"
    STREAMING = "STREAMING"


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    device_id = Column(Integer, ForeignKey("devices.id"), nullable=False)
    node_id = Column(Integer, ForeignKey("nodes.id"), nullable=False)
    event_type = Column(Enum(EventType), nullable=False)
    severity = Column(Enum(Severity), nullable=False)
    source = Column(Enum(AlertSource), nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    message = Column(Text, nullable=False)
    
    # Relationships
    device = relationship("Device", back_populates="alerts")
    node = relationship("Node")
    
    def __repr__(self):
        return f"<Alert(id={self.id}, device_id={self.device_id}, type='{self.event_type.value}', severity='{self.severity.value}')>"
