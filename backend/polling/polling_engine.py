import asyncio
import logging
from datetime import datetime, timedelta
from typing import List
from sqlalchemy.orm import Session
from database.database import SessionLocal
from models.device import Device, DeviceStatus, SNMPVersion
from models.alert import Alert, EventType, Severity, AlertSource
from snmp.snmp_client import SNMPClient
from utils.ping_checker import PingChecker

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class PollingEngine:
    def __init__(self):
        self.running = False
        self.snmp_client = SNMPClient()
        self.ping_checker = PingChecker()
        self.polling_tasks = {}
        
    async def start(self):
        """Start the polling engine"""
        self.running = True
        logger.info("Polling engine started")
        
        while self.running:
            try:
                await self.poll_all_devices()
                await asyncio.sleep(30)  # Default polling interval
            except Exception as e:
                logger.error(f"Error in polling engine: {e}")
                await asyncio.sleep(5)  # Brief pause on error
    
    async def stop(self):
        """Stop the polling engine"""
        self.running = False
        logger.info("Polling engine stopped")
    
    async def poll_all_devices(self):
        """Poll all devices for status"""
        db = SessionLocal()
        try:
            devices = db.query(Device).all()
            
            # Group devices by polling interval to optimize
            interval_groups = {}
            for device in devices:
                interval = device.monitoring_interval
                if interval not in interval_groups:
                    interval_groups[interval] = []
                interval_groups[interval].append(device)
            
            # Poll each group
            tasks = []
            for interval, devices_group in interval_groups.items():
                task = asyncio.create_task(self.poll_device_group(devices_group))
                tasks.append(task)
            
            if tasks:
                await asyncio.gather(*tasks, return_exceptions=True)
                
        finally:
            db.close()
    
    async def poll_device_group(self, devices: List[Device]):
        """Poll a group of devices"""
        tasks = []
        for device in devices:
            task = asyncio.create_task(self.poll_single_device(device))
            tasks.append(task)
        
        if tasks:
            await asyncio.gather(*tasks, return_exceptions=True)
    
    async def poll_single_device(self, device: Device):
        """Poll a single device"""
        db = SessionLocal()
        try:
            old_status = device.status
            current_time = datetime.utcnow()
            
            # Check if device needs polling based on its interval
            if device.last_checked:
                time_since_last = current_time - device.last_checked
                if time_since_last.total_seconds() < device.monitoring_interval:
                    return  # Skip this device
            
            # Perform ping check
            ping_result = await self.ping_checker.ping_device(device.ip_address)
            
            new_status = DeviceStatus.UNKNOWN
            message = ""
            
            if ping_result:
                new_status = DeviceStatus.UP
                
                # If SNMP is enabled, perform SNMP check
                if device.snmp_enabled:
                    snmp_result = await self.snmp_client.check_device(
                        device.ip_address,
                        device.snmp_community,
                        device.snmp_version
                    )
                    
                    if not snmp_result:
                        new_status = DeviceStatus.DOWN
                        message = f"Device pingable but SNMP not responding - {device.ip_address}"
                    else:
                        message = f"Device responding normally - {device.ip_address}"
                else:
                    message = f"Device pingable - {device.ip_address}"
            else:
                new_status = DeviceStatus.DOWN
                message = f"Device not responding to ping - {device.ip_address}"
            
            # Update device status
            device.status = new_status
            device.last_checked = current_time
            db.commit()
            
            # Create alert if status changed
            if old_status != new_status:
                await self.create_status_change_alert(
                    db, device, old_status, new_status, message
                )
                
            logger.info(f"Polled {device.name} ({device.ip_address}): {new_status.value}")
            
        except Exception as e:
            logger.error(f"Error polling device {device.name}: {e}")
            # Create error alert
            await self.create_error_alert(db, device, str(e))
            
        finally:
            db.close()
    
    async def create_status_change_alert(
        self, 
        db: Session, 
        device: Device, 
        old_status: DeviceStatus, 
        new_status: DeviceStatus, 
        message: str
    ):
        """Create an alert for status change"""
        try:
            # Determine event type and severity
            if new_status == DeviceStatus.DOWN:
                event_type = EventType.DOWN
                severity = Severity.CRITICAL
            elif new_status == DeviceStatus.UP:
                event_type = EventType.UP
                severity = Severity.INFO
            else:
                event_type = EventType.DOWN
                severity = Severity.WARNING
            
            alert = Alert(
                device_id=device.id,
                node_id=device.node_id,
                event_type=event_type,
                severity=severity,
                source=AlertSource.POLLING,
                timestamp=datetime.utcnow(),
                message=message
            )
            
            db.add(alert)
            db.commit()
            
        except Exception as e:
            logger.error(f"Error creating alert: {e}")
    
    async def create_error_alert(self, db: Session, device: Device, error_message: str):
        """Create an alert for polling error"""
        try:
            alert = Alert(
                device_id=device.id,
                node_id=device.node_id,
                event_type=EventType.DOWN,
                severity=Severity.WARNING,
                source=AlertSource.POLLING,
                timestamp=datetime.utcnow(),
                message=f"Polling error for {device.name} ({device.ip_address}): {error_message}"
            )
            
            db.add(alert)
            db.commit()
            
        except Exception as e:
            logger.error(f"Error creating error alert: {e}")
    
    async def force_poll_device(self, device_id: int):
        """Force poll a specific device immediately"""
        db = SessionLocal()
        try:
            device = db.query(Device).filter(Device.id == device_id).first()
            if device:
                await self.poll_single_device(device)
                return True
            return False
            
        finally:
            db.close()
