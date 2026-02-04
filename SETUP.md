# Setup Guide

## 🚀 Quick Setup (5 Minutes)

### Prerequisites
- Python 3.9+ installed
- Node.js 16+ installed
- Git installed

### Step 1: Clone and Setup
```bash
git clone <repository-url>
cd railway-monitoring-system

# Backend setup
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Frontend setup
cd ../frontend
npm install
npm run build

# Database init
cd ../backend
python -c "from database.database import engine, Base; Base.metadata.create_all(bind=engine)"
```

### Step 2: Start System
```bash
cd backend
python main.py
```

### Step 3: Access Dashboard
Open browser: `http://localhost:8000`

## 📋 Detailed Setup

### System Requirements
- **OS**: Windows 10+, Ubuntu 18.04+, CentOS 7+
- **Python**: 3.9 or higher
- **Node.js**: 16.0 or higher
- **RAM**: Minimum 4GB, Recommended 8GB
- **Storage**: Minimum 10GB free space

### Network Requirements
- Private intranet (no internet required)
- SNMP-enabled devices
- RTSP-capable cameras (optional)
- Port 8000 available for web interface
- Port 162 available for SNMP traps

## 🔧 Configuration

### Environment Setup

#### Windows
```cmd
# Install Python
# Download from python.org

# Install Node.js
# Download from nodejs.org

# Verify installation
python --version
node --version
npm --version
```

#### Linux (Ubuntu/Debian)
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Python
sudo apt install python3 python3-pip python3-venv -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install nodejs -y

# Verify installation
python3 --version
node --version
npm --version
```

#### Linux (CentOS/RHEL)
```bash
# Install Python
sudo yum install python3 python3-pip -y

# Install Node.js
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install nodejs -y

# Verify installation
python3 --version
node --version
npm --version
```

### Backend Setup

#### 1. Create Virtual Environment
```bash
cd backend
python -m venv venv

# Activate (Linux/Mac)
source venv/bin/activate

# Activate (Windows)
venv\Scripts\activate
```

#### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

#### 3. Initialize Database
```bash
# Create database tables
python -c "from database.database import engine, Base; Base.metadata.create_all(bind=engine)"
```

#### 4. Test Backend
```bash
python main.py
# Should see: "Uvicorn running on http://0.0.0.0:8000"
```

### Frontend Setup

#### 1. Install Dependencies
```bash
cd frontend
npm install
```

#### 2. Build for Production
```bash
npm run build
# Creates /dist folder with optimized files
```

#### 3. Test Frontend (Development)
```bash
npm run dev
# Access at http://localhost:5173
```

## 🌐 Network Configuration

### SNMP Configuration

#### Enable SNMP on Devices
```bash
# Example for Cisco switch
configure terminal
snmp-server community public RO
snmp-server enable traps
snmp-server host <server-ip> public
exit
write memory
```

#### Test SNMP Connectivity
```bash
# Test from server
snmpwalk -v2c -c public <device-ip> 1.3.6.1.2.1.1.3.0

# Expected output: SNMPv2-MIB::sysUpTime.0 = Timeticks: (123456789) 142 days, 21:21:18.90
```

### RTSP Configuration

#### Common RTSP URL Formats
```
Hikvision: rtsp://admin:password@192.168.1.100:554/Streaming/Channels/101
Dahua: rtsp://admin:password@192.168.1.100:554/cam/realmonitor?channel=1&subtype=0
Axis: rtsp://root:password@192.168.1.100:554/axis-media/media.amp
Generic: rtsp://user:pass@192.168.1.100:554/stream1
```

#### Test RTSP Stream
```bash
# Using FFmpeg
ffprobe -v error -show_entries stream=width,height,codec_name rtsp://192.168.1.100:554/stream1

# Using VLC (GUI)
Media > Open Network Stream > Enter RTSP URL
```

## 🔒 Security Setup

### Firewall Configuration

#### Windows Firewall
```cmd
# Allow port 8000 (HTTP)
netsh advfirewall firewall add rule name="Railway Monitoring" dir=in action=allow protocol=TCP localport=8000

# Allow port 162 (SNMP Traps)
netsh advfirewall firewall add rule name="SNMP Traps" dir=in action=allow protocol=UDP localport=162
```

#### Linux (UFW)
```bash
# Allow HTTP
sudo ufw allow 8000/tcp

# Allow SNMP Traps
sudo ufw allow 162/udp

# Enable firewall
sudo ufw enable
```

#### Linux (iptables)
```bash
# Allow HTTP
sudo iptables -A INPUT -p tcp --dport 8000 -j ACCEPT

# Allow SNMP Traps
sudo iptables -A INPUT -p udp --dport 162 -j ACCEPT

# Save rules
sudo iptables-save > /etc/iptables/rules.v4
```

### SNMP Security

#### Change Default Community String
```bash
# Update device configuration
snmp-server community YourSecureString RO

# Update in application settings
# Or use environment variable: SNMP_COMMUNITY=YourSecureString
```

## 🚀 Production Deployment

### System Service Setup

#### Linux (systemd)
```bash
# Create service file
sudo nano /etc/systemd/system/railway-monitoring.service
```

```ini
[Unit]
Description=Railway Monitoring System
After=network.target

[Service]
Type=simple
User=monitoring
WorkingDirectory=/opt/railway-monitoring/backend
Environment=PATH=/opt/railway-monitoring/backend/venv/bin
ExecStart=/opt/railway-monitoring/backend/venv/bin/python main.py
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

```bash
# Enable and start service
sudo systemctl daemon-reload
sudo systemctl enable railway-monitoring
sudo systemctl start railway-monitoring
sudo systemctl status railway-monitoring
```

#### Windows Service
```cmd
# Install NSSM (Non-Sucking Service Manager)
# Download from: https://nssm.cc/download

# Install service
nssm install RailwayMonitoring "C:\path\to\venv\Scripts\python.exe" "C:\path\to\backend\main.py"

# Configure service
nssm set RailwayMonitoring AppDirectory "C:\path\to\backend"
nssm set RailwayMonitoring DisplayName "Railway Monitoring System"
nssm set RailwayMonitoring Description "Railway CCTV and SNMP Monitoring"

# Start service
nssm start RailwayMonitoring
```

### Reverse Proxy Setup

#### Nginx
```nginx
server {
    listen 80;
    server_name monitoring.railway.local;
    
    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    location /api/streaming/stream/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_cache no;
        proxy_buffering off;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }
}
```

#### Apache
```apache
<VirtualHost *:80>
    ServerName monitoring.railway.local
    
    ProxyPreserveHost On
    ProxyRequests Off
    
    ProxyPass / http://127.0.0.1:8000/
    ProxyPassReverse / http://127.0.0.1:8000/
    
    <Location /api/streaming/stream/>
        ProxyPass http://127.0.0.1:8000/api/streaming/stream/
        ProxyPassReverse http://127.0.0.1:8000/api/streaming/stream/
        ProxyPassReverseCookiePath / /
    </Location>
</VirtualHost>
```

## 📊 Monitoring & Maintenance

### Health Checks

#### System Health Script
```bash
#!/bin/bash
# health_check.sh

echo "=== Railway Monitoring System Health Check ==="

# Check if service is running
if pgrep -f "python main.py" > /dev/null; then
    echo "✓ Backend service is running"
else
    echo "✗ Backend service is not running"
fi

# Check database
if [ -f "railway_monitoring.db" ]; then
    echo "✓ Database file exists"
else
    echo "✗ Database file missing"
fi

# Check network ports
if netstat -tuln | grep -q ":8000 "; then
    echo "✓ HTTP port 8000 is listening"
else
    echo "✗ HTTP port 8000 is not listening"
fi

if netstat -tuln | grep -q ":162 "; then
    echo "✓ SNMP trap port 162 is listening"
else
    echo "✗ SNMP trap port 162 is not listening"
fi

# Check disk space
DISK_USAGE=$(df . | awk 'NR==2 {print $5}' | sed 's/%//')
if [ $DISK_USAGE -lt 80 ]; then
    echo "✓ Disk usage: ${DISK_USAGE}%"
else
    echo "⚠ Disk usage high: ${DISK_USAGE}%"
fi

echo "=== Health Check Complete ==="
```

#### Automated Monitoring
```bash
# Add to crontab for automated checks
crontab -e

# Check every 5 minutes
*/5 * * * * /opt/railway-monitoring/scripts/health_check.sh >> /var/log/railway-monitoring.log 2>&1

# Daily backup at 2 AM
0 2 * * * /opt/railway-monitoring/scripts/backup.sh >> /var/log/railway-backup.log 2>&1
```

### Backup Script
```bash
#!/bin/bash
# backup.sh

BACKUP_DIR="/opt/railway-monitoring/backups"
DATE=$(date +%Y%m%d_%H%M%S)

# Create backup directory
mkdir -p $BACKUP_DIR

# Backup database
cp railway_monitoring.db $BACKUP_DIR/railway_monitoring_$DATE.db

# Backup configuration
cp -r /opt/railway-monitoring/backend/config $BACKUP_DIR/config_$DATE

# Compress old backups (older than 7 days)
find $BACKUP_DIR -name "*.db" -mtime +7 -exec gzip {} \;

# Remove very old backups (older than 30 days)
find $BACKUP_DIR -name "*.gz" -mtime +30 -delete

echo "Backup completed: $DATE"
```

## 🐛 Troubleshooting

### Common Issues and Solutions

#### 1. Service Won't Start
```bash
# Check Python environment
which python
python --version

# Check dependencies
pip list

# Check for port conflicts
netstat -tuln | grep 8000

# Check logs
python main.py --debug
```

#### 2. Database Issues
```bash
# Check database file
ls -la railway_monitoring.db

# Test database connection
python -c "from database.database import engine; print(engine.url)"

# Recreate database if corrupted
mv railway_monitoring.db railway_monitoring.db.backup
python -c "from database.database import engine, Base; Base.metadata.create_all(bind=engine)"
```

#### 3. SNMP Issues
```bash
# Test SNMP from server
snmpwalk -v2c -c public 127.0.0.1 1.3.6.1.2.1.1.3.0

# Check firewall
sudo ufw status
sudo iptables -L -n | grep 162

# Test with different community
snmpwalk -v2c -c yourcommunity <device-ip> 1.3.6.1.2.1.1.1.0
```

#### 4. RTSP Issues
```bash
# Test RTSP connection
ffprobe -v error -show_entries stream=width,height rtsp://192.168.1.100:554/stream1

# Check network connectivity
ping 192.168.1.100
telnet 192.168.1.100 554

# Test with VLC
vlc rtsp://192.168.1.100:554/stream1
```

### Log Analysis

#### Enable Debug Logging
```python
# In main.py
import logging
logging.basicConfig(level=logging.DEBUG)
```

#### Common Log Messages
```
# Normal operation
INFO:     Uvicorn running on http://0.0.0.0:8000
INFO:     Device 192.168.1.100 status changed to UP
INFO:     Received SNMP trap from 192.168.1.10

# Error conditions
ERROR:    Failed to connect to device 192.168.1.100
WARNING:  RTSP stream timeout for device 192.168.1.100
ERROR:    Database connection failed
```

## 📞 Getting Help

### Support Resources
- **Documentation**: `/docs` endpoint
- **API Reference**: `/docs` endpoint
- **System Logs**: Console output
- **Health Check**: Built-in health endpoint

### Community Support
- GitHub Issues: Report bugs and request features
- GitHub Discussions: Community help and tips
- Wiki: Additional guides and tutorials

### Professional Support
- Enterprise support available
- Custom development services
- On-site installation and training
- 24/7 monitoring support
