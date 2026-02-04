import asyncio
import subprocess
import platform
import logging
from typing import Optional

logger = logging.getLogger(__name__)


class PingChecker:
    def __init__(self):
        self.system = platform.system().lower()
    
    async def ping_device(self, ip_address: str, timeout: int = 2, count: int = 1) -> bool:
        """Ping a device to check if it's reachable"""
        try:
            if self.system == "windows":
                cmd = ["ping", "-n", str(count), "-w", str(timeout * 1000), ip_address]
            else:
                cmd = ["ping", "-c", str(count), "-W", str(timeout), ip_address]
            
            # Run ping command
            process = await asyncio.create_subprocess_exec(
                *cmd,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )
            
            stdout, stderr = await process.communicate()
            
            # Check return code
            return process.returncode == 0
            
        except Exception as e:
            logger.error(f"Error pinging {ip_address}: {e}")
            return False
    
    async def get_ping_stats(self, ip_address: str, count: int = 4) -> dict:
        """Get detailed ping statistics"""
        try:
            if self.system == "windows":
                cmd = ["ping", "-n", str(count), ip_address]
            else:
                cmd = ["ping", "-c", str(count), ip_address]
            
            process = await asyncio.create_subprocess_exec(
                *cmd,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )
            
            stdout, stderr = await process.communicate()
            output = stdout.decode() if stdout else ""
            
            # Parse ping statistics
            stats = {
                "success": process.returncode == 0,
                "packets_sent": count,
                "packets_received": 0,
                "packet_loss": 100,
                "min_time": None,
                "max_time": None,
                "avg_time": None
            }
            
            if process.returncode == 0:
                # Parse the output for statistics
                lines = output.split('\n')
                for line in lines:
                    if "packets transmitted" in line.lower() or "packets sent" in line.lower():
                        # Unix: "4 packets transmitted, 4 received, 0% packet loss"
                        # Windows: "Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)"
                        parts = line.split(',')
                        if len(parts) >= 3:
                            sent_part = parts[0].strip()
                            received_part = parts[1].strip()
                            loss_part = parts[2].strip()
                            
                            # Extract numbers
                            import re
                            sent_match = re.search(r'(\d+)', sent_part)
                            received_match = re.search(r'(\d+)', received_part)
                            loss_match = re.search(r'(\d+)', loss_part)
                            
                            if sent_match:
                                stats["packets_sent"] = int(sent_match.group(1))
                            if received_match:
                                stats["packets_received"] = int(received_match.group(1))
                            if loss_match:
                                stats["packet_loss"] = int(loss_match.group(1))
                    
                    elif "min/avg/max" in line.lower() or "minimum" in line.lower():
                        # Unix: "rtt min/avg/max/mdev = 1.234/2.456/3.789/0.567 ms"
                        # Windows: "Minimum = 1ms, Maximum = 3ms, Average = 2ms"
                        import re
                        time_matches = re.findall(r'(\d+\.?\d*)', line)
                        if len(time_matches) >= 3:
                            stats["min_time"] = float(time_matches[0])
                            stats["avg_time"] = float(time_matches[1])
                            stats["max_time"] = float(time_matches[2])
            
            return stats
            
        except Exception as e:
            logger.error(f"Error getting ping stats for {ip_address}: {e}")
            return {
                "success": False,
                "error": str(e)
            }
