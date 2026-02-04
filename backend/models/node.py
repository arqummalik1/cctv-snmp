from sqlalchemy import Column, Integer, String, DateTime, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from database.database import Base


class Node(Base):
    __tablename__ = "nodes"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    location_description = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationship with devices
    devices = relationship("Device", back_populates="node", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Node(id={self.id}, name='{self.name}')>"
