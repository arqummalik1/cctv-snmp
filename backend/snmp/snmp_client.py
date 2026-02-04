from pysnmp.hlapi import (
    SnmpEngine,
    CommunityData,
    UdpTransportTarget,
    ContextData,
    ObjectType,
    ObjectIdentity,
    getCmd,
    nextCmd
)
import asyncio
import logging
from typing import Optional, Dict, Any
from models.device import SNMPVersion

logger = logging.getLogger(__name__)


class SNMPClient:
    def __init__(self):
        self.engine = SnmpEngine()
        
    async def check_device(
        self, 
        ip_address: str, 
        community: str = "public", 
        version: SNMPVersion = SNMPVersion.V2C,
        timeout: int = 2,
        retries: int = 1
    ) -> bool:
        """Check if device is responding to SNMP"""
        try:
            # Try to get system uptime
            uptime = await self.get_sys_uptime(ip_address, community, version, timeout, retries)
            return uptime is not None
            
        except Exception as e:
            logger.error(f"SNMP check failed for {ip_address}: {e}")
            return False
    
    async def get_sys_uptime(
        self, 
        ip_address: str, 
        community: str = "public", 
        version: SNMPVersion = SNMPVersion.V2C,
        timeout: int = 2,
        retries: int = 1
    ) -> Optional[str]:
        """Get system uptime via SNMP"""
        try:
            # System uptime OID: 1.3.6.1.2.1.1.3.0
            result = await self._snmp_get(
                ip_address=ip_address,
                oid="1.3.6.1.2.1.1.3.0",
                community=community,
                version=version,
                timeout=timeout,
                retries=retries
            )
            
            if result:
                return str(result)
            return None
            
        except Exception as e:
            logger.error(f"Failed to get sys uptime for {ip_address}: {e}")
            return None
    
    async def get_interface_status(
        self, 
        ip_address: str, 
        interface_index: int,
        community: str = "public", 
        version: SNMPVersion = SNMPVersion.V2C,
        timeout: int = 2,
        retries: int = 1
    ) -> Optional[int]:
        """Get interface operational status"""
        try:
            # Interface operational status OID: 1.3.6.1.2.1.2.2.1.8.{ifIndex}
            oid = f"1.3.6.1.2.1.2.2.1.8.{interface_index}"
            result = await self._snmp_get(
                ip_address=ip_address,
                oid=oid,
                community=community,
                version=version,
                timeout=timeout,
                retries=retries
            )
            
            if result:
                return int(result)
            return None
            
        except Exception as e:
            logger.error(f"Failed to get interface status for {ip_address}: {e}")
            return None
    
    async def get_system_description(
        self, 
        ip_address: str, 
        community: str = "public", 
        version: SNMPVersion = SNMPVersion.V2C,
        timeout: int = 2,
        retries: int = 1
    ) -> Optional[str]:
        """Get system description"""
        try:
            # System description OID: 1.3.6.1.2.1.1.1.0
            result = await self._snmp_get(
                ip_address=ip_address,
                oid="1.3.6.1.2.1.1.1.0",
                community=community,
                version=version,
                timeout=timeout,
                retries=retries
            )
            
            if result:
                return str(result)
            return None
            
        except Exception as e:
            logger.error(f"Failed to get system description for {ip_address}: {e}")
            return None
    
    async def walk_interfaces(
        self, 
        ip_address: str, 
        community: str = "public", 
        version: SNMPVersion = SNMPVersion.V2C,
        timeout: int = 2,
        retries: int = 1
    ) -> Dict[int, Dict[str, Any]]:
        """Walk through all interfaces and get their information"""
        try:
            interfaces = {}
            
            # Interface description OID: 1.3.6.1.2.1.2.2.1.2
            descriptions = await self._snmp_walk(
                ip_address=ip_address,
                oid="1.3.6.1.2.1.2.2.1.2",
                community=community,
                version=version,
                timeout=timeout,
                retries=retries
            )
            
            # Interface operational status OID: 1.3.6.1.2.1.2.2.1.8
            statuses = await self._snmp_walk(
                ip_address=ip_address,
                oid="1.3.6.1.2.1.2.2.1.8",
                community=community,
                version=version,
                timeout=timeout,
                retries=retries
            )
            
            # Combine the results
            for oid, description in descriptions.items():
                # Extract interface index from OID
                ifIndex = int(oid.split('.')[-1])
                interfaces[ifIndex] = {
                    'description': str(description),
                    'status': int(statuses.get(oid.replace('2', '8'), 0)) if oid.replace('2', '8') in statuses else 0
                }
            
            return interfaces
            
        except Exception as e:
            logger.error(f"Failed to walk interfaces for {ip_address}: {e}")
            return {}
    
    async def _snmp_get(
        self, 
        ip_address: str, 
        oid: str, 
        community: str, 
        version: SNMPVersion,
        timeout: int,
        retries: int
    ) -> Optional[Any]:
        """Perform SNMP GET operation"""
        try:
            # Convert version
            snmp_version = 0 if version == SNMPVersion.V1 else 1
            
            iterator = getCmd(
                self.engine,
                CommunityData(community, mpModel=snmp_version),
                UdpTransportTarget((ip_address, 161), timeout=timeout, retries=retries),
                ContextData(),
                ObjectType(ObjectIdentity(oid))
            )
            
            error_indication, error_status, error_index, var_binds = next(iterator)
            
            if error_indication:
                logger.error(f"SNMP error: {error_indication}")
                return None
            
            if error_status:
                logger.error(f"SNMP error: {error_status.prettyPrint()}")
                return None
            
            for var_bind in var_binds:
                return var_bind[1]
            
            return None
            
        except Exception as e:
            logger.error(f"SNMP GET exception: {e}")
            return None
    
    async def _snmp_walk(
        self, 
        ip_address: str, 
        oid: str, 
        community: str, 
        version: SNMPVersion,
        timeout: int,
        retries: int
    ) -> Dict[str, Any]:
        """Perform SNMP WALK operation"""
        try:
            # Convert version
            snmp_version = 0 if version == SNMPVersion.V1 else 1
            
            results = {}
            
            iterator = nextCmd(
                self.engine,
                CommunityData(community, mpModel=snmp_version),
                UdpTransportTarget((ip_address, 161), timeout=timeout, retries=retries),
                ContextData(),
                ObjectType(ObjectIdentity(oid)),
                lexicographicMode=False
            )
            
            for response in iterator:
                error_indication, error_status, error_index, var_binds = response
                
                if error_indication:
                    logger.error(f"SNMP walk error: {error_indication}")
                    break
                
                if error_status:
                    logger.error(f"SNMP walk error: {error_status.prettyPrint()}")
                    break
                
                for var_bind in var_binds:
                    oid_str = str(var_bind[0])
                    results[oid_str] = var_bind[1]
            
            return results
            
        except Exception as e:
            logger.error(f"SNMP WALK exception: {e}")
            return {}
