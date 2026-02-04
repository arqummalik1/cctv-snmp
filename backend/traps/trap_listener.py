import asyncio
import logging
from datetime import datetime
from pysnmp.hlapi import (
    SnmpEngine,
    CommunityData,
    UdpTransportTarget,
    ContextData,
    ObjectType,
    ObjectIdentity,
    nextCmd
)
from pysnmp.entity.rfc3413 import ntforg
from pysnmp.proto.api import v2c
from sqlalchemy.orm import Session
from database.database import SessionLocal
from models.device import Device
from models.alert import Alert, EventType, Severity, AlertSource

logger = logging.getLogger(__name__)


class TrapListener:
    def __init__(self, port: int = 162):
        self.port = port
        self.running = False
        self.snmp_engine = SnmpEngine()
        
    async def start(self):
        """Start the SNMP trap listener"""
        self.running = True
        logger.info(f"SNMP Trap listener started on port {self.port}")
        
        # Configure trap receiver
        self._setup_trap_receiver()
        
        # Keep the listener running
        while self.running:
            await asyncio.sleep(1)
    
    async def stop(self):
        """Stop the SNMP trap listener"""
        self.running = False
        logger.info("SNMP Trap listener stopped")
    
    def _setup_trap_receiver(self):
        """Setup the SNMP trap receiver"""
        try:
            # Create transport
            transport = UdpTransportTarget(('0.0.0.0', self.port))
            
            # Add transport to engine
            self.snmp_engine.registerTransportDispatcher(
                ntforg.NotificationOriginator().registerDispatcher(
                    self.snmp_engine,
                    transport
                )
            )
            
            # Configure community data
            community_data = CommunityData('public', mpModel=1)  # SNMPv2c
            
            # Register callback for incoming traps
            self.snmp_engine.registerReceiver(
                ntforg.NotificationReceiver(
                    self._trap_callback,
                    community_data
                )
            )
            
            logger.info("SNMP trap receiver configured successfully")
            
        except Exception as e:
            logger.error(f"Failed to setup trap receiver: {e}")
    
    def _trap_callback(self, sendRequestHandle, errorIndication, errorStatus, 
                       errorIndex, varBinds, cbCtx):
        """Callback for received SNMP traps"""
        try:
            if errorIndication:
                logger.error(f"SNMP trap error: {errorIndication}")
                return
            
            if errorStatus:
                logger.error(f"SNMP trap error status: {errorStatus.prettyPrint()}")
                return
            
            # Process the trap
            asyncio.create_task(self._process_trap(varBinds))
            
        except Exception as e:
            logger.error(f"Error in trap callback: {e}")
    
    async def _process_trap(self, varBinds):
        """Process received SNMP trap"""
        try:
            trap_data = self._parse_trap_data(varBinds)
            
            if not trap_data:
                logger.warning("Received empty or invalid trap")
                return
            
            logger.info(f"Received SNMP trap from {trap_data['source_ip']}: {trap_data}")
            
            # Find device by IP address
            device = await self._find_device_by_ip(trap_data['source_ip'])
            
            if not device:
                logger.warning(f"No device found for IP {trap_data['source_ip']}")
                return
            
            # Create alert
            await self._create_trap_alert(device, trap_data)
            
        except Exception as e:
            logger.error(f"Error processing trap: {e}")
    
    def _parse_trap_data(self, varBinds):
        """Parse SNMP trap data"""
        trap_data = {
            'source_ip': None,
            'oid': None,
            'severity': Severity.WARNING,
            'message': '',
            'timestamp': datetime.utcnow()
        }
        
        try:
            for varBind in varBinds:
                oid, value = varBind
                
                # Extract source IP from the first varBind or from community data
                if trap_data['source_ip'] is None:
                    # Try to get IP from the transport info
                    if hasattr(oid, 'getIp'):
                        trap_data['source_ip'] = oid.getIp()
                    else:
                        # Fallback: extract from OID if possible
                        oid_str = str(oid)
                        if '.' in oid_str:
                            parts = oid_str.split('.')
                            if len(parts) >= 4:
                                trap_data['source_ip'] = f"{parts[-4]}.{parts[-3]}.{parts[-2]}.{parts[-1]}"
                
                # Store the main OID
                if trap_data['oid'] is None:
                    trap_data['oid'] = str(oid)
                
                # Build message
                trap_data['message'] += f"{oid} = {value}; "
            
            # Clean up message
            trap_data['message'] = trap_data['message'].strip()
            
            # Determine severity based on OID patterns
            if trap_data['oid']:
                oid_lower = trap_data['oid'].lower()
                if 'linkdown' in oid_lower or 'down' in oid_lower:
                    trap_data['severity'] = Severity.CRITICAL
                elif 'linkup' in oid_lower or 'up' in oid_lower:
                    trap_data['severity'] = Severity.INFO
                elif 'error' in oid_lower or 'failure' in oid_lower:
                    trap_data['severity'] = Severity.CRITICAL
            
            return trap_data if trap_data['source_ip'] else None
            
        except Exception as e:
            logger.error(f"Error parsing trap data: {e}")
            return None
    
    async def _find_device_by_ip(self, ip_address: str):
        """Find device by IP address"""
        db = SessionLocal()
        try:
            device = db.query(Device).filter(Device.ip_address == ip_address).first()
            return device
        finally:
            db.close()
    
    async def _create_trap_alert(self, device, trap_data):
        """Create alert from trap data"""
        db = SessionLocal()
        try:
            # Determine event type based on trap content
            event_type = EventType.SNMP_TRAP
            
            # Additional logic to determine if it's UP/DOWN based on trap content
            if trap_data['message']:
                message_lower = trap_data['message'].lower()
                if 'down' in message_lower or 'failure' in message_lower:
                    event_type = EventType.DOWN
                elif 'up' in message_lower or 'restored' in message_lower:
                    event_type = EventType.UP
            
            alert = Alert(
                device_id=device.id,
                node_id=device.node_id,
                event_type=event_type,
                severity=trap_data['severity'],
                source=AlertSource.TRAP,
                timestamp=trap_data['timestamp'],
                message=f"SNMP Trap from {device.ip_address}: {trap_data['message']}"
            )
            
            db.add(alert)
            db.commit()
            
            logger.info(f"Created trap alert for device {device.name} ({device.ip_address})")
            
        except Exception as e:
            logger.error(f"Error creating trap alert: {e}")
            db.rollback()
        finally:
            db.close()
