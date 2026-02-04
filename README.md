# Railway CCTV + SNMP Network Monitoring System

Enterprise-grade railway surveillance and network monitoring platform for real-time CCTV monitoring and SNMP-based device health tracking.

## 🚀 Features

### Core Functionality
- **Real-time CCTV Monitoring**: Live RTSP video streaming from railway cameras
- **SNMP Network Monitoring**: Automated polling and trap-based monitoring
- **Node-based Organization**: Hierarchical organization of railway areas
- **Multi-device Support**: CCTV cameras, network switches, and monitoring nodes
- **24×7 Operation**: Designed for continuous server deployment
- **Intranet Deployment**: Private network operation with no internet dependency

### Technical Stack
- **Backend**: Python + FastAPI + SQLAlchemy + SQLite
- **Frontend**: React + TypeScript + Tailwind CSS
- **Monitoring**: SNMP polling + trap listening (UDP 162)
- **Streaming**: RTSP video proxy with OpenCV/FFmpeg
- **Database**: SQLite (migratable to PostgreSQL)

## 📋 System Requirements

### Minimum Requirements
- **OS**: Linux/Windows Server
- **Python**: 3.9+
- **RAM**: 4GB minimum
- **Storage**: 10GB minimum
- **Network**: Private intranet with SNMP-enabled devices

### Recommended Requirements
- **OS**: Ubuntu 20.04+ / CentOS 8+
- **Python**: 3.10+
- **RAM**: 8GB+
- **Storage**: 50GB+ SSD
- **Network**: Gigabit intranet

## 🛠️ Installation

### 1. Clone Repository
```bash
git clone <repository-url>
cd railway-monitoring-system
```

### 2. Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run build
```

### 4. Database Initialization
```bash
cd backend
python -c "from database.database import engine, Base; Base.metadata.create_all(bind=engine)"
```

## 🚀 Quick Start

### Development Mode
```bash
# Terminal 1 - Backend
cd backend
python main.py

# Terminal 2 - Frontend (optional for development)
cd frontend
npm run dev
```

### Production Deployment
```bash
# Build frontend
cd frontend
npm run build

# Start backend (serves frontend from /dist)
cd backend
python main.py
```

Access the system at: `http://<server-ip>:8000`

## 📖 Configuration

### Environment Variables
```bash
# Database
DATABASE_URL=sqlite:///./railway_monitoring.db

# Server
HOST=0.0.0.0
PORT=8000

# SNMP
SNMP_COMMUNITY=public
SNMP_TIMEOUT=2
SNMP_RETRIES=1

# Monitoring
DEFAULT_POLLING_INTERVAL=30
```

### Default Settings
- **Polling Interval**: 30 seconds
- **SNMP Community**: "public"
- **SNMP Port**: 161
- **Trap Port**: 162
- **RTSP Timeout**: 10 seconds

## 🔧 Usage

### Adding Devices

#### 1. Create a Node (Railway Area)
```bash
curl -X POST "http://localhost:8000/api/nodes" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Platform 1 - Main Station",
    "location_description": "Main platform area with 4 cameras"
  }'
```

#### 2. Add CCTV Camera
```bash
curl -X POST "http://localhost:8000/api/devices" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Camera 1 - Platform View",
    "device_type": "CCTV",
    "node_id": 1,
    "ip_address": "192.168.1.100",
    "rtsp_url": "rtsp://192.168.1.100:554/stream1",
    "snmp_enabled": true,
    "snmp_community": "public",
    "monitoring_interval": 30
  }'
```

#### 3. Add Network Switch
```bash
curl -X POST "http://localhost:8000/api/devices" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Switch 1 - Platform Network",
    "device_type": "SWITCH",
    "node_id": 1,
    "ip_address": "192.168.1.10",
    "snmp_enabled": true,
    "snmp_community": "public",
    "monitoring_interval": 60
  }'
```

### Monitoring Features

#### SNMP Polling
- Automatic device health checks
- Configurable polling intervals
- Status change detection
- Alert generation on failures

#### SNMP Traps
- Real-time event notifications
- Automatic trap parsing
- Instant alert creation
- Source device identification

#### RTSP Streaming
- Live video proxy
- Stream health monitoring
- Automatic reconnection
- Multi-camera grid view

## 📊 API Endpoints

### Nodes
- `GET /api/nodes` - List all nodes
- `POST /api/nodes` - Create node
- `GET /api/nodes/{id}` - Get node details
- `PUT /api/nodes/{id}` - Update node
- `DELETE /api/nodes/{id}` - Delete node

### Devices
- `GET /api/devices` - List devices (with filters)
- `POST /api/devices` - Create device
- `GET /api/devices/{id}` - Get device details
- `PUT /api/devices/{id}` - Update device
- `DELETE /api/devices/{id}` - Delete device
- `POST /api/devices/{id}/refresh` - Force status check

### Alerts
- `GET /api/alerts` - List alerts (with filters)
- `GET /api/alerts/{id}` - Get alert details
- `GET /api/alerts/stats/summary` - Alert statistics
- `DELETE /api/alerts/cleanup` - Clean old alerts

### Streaming
- `GET /api/streaming/stream/{device_id}` - Live video stream
- `GET /api/streaming/snapshot/{device_id}` - Current snapshot
- `GET /api/streaming/status/{device_id}` - Stream status
- `GET /api/streaming/test-connection` - Test RTSP connection

## 🔍 Monitoring Dashboard

### Dashboard Overview
- System health statistics
- Recent alerts feed
- Device status summary
- Real-time updates

### Node Management
- Hierarchical node view
- Device organization
- Expandable tree structure
- Quick status indicators

### Camera Management
- Grid view of all cameras
- Status indicators
- Live preview thumbnails
- Quick actions (view, refresh, edit)

### Live View
- Single camera fullscreen
- Multi-camera grid layouts
- Stream status monitoring
- Automatic reconnection

### Alerts Center
- Real-time alert feed
- Advanced filtering
- Severity-based indicators
- Auto-refresh capability

### System Settings
- Monitoring configuration
- SNMP parameters
- UI preferences
- System information

## 🚨 Alert Types

### Device Status
- **UP**: Device came online
- **DOWN**: Device went offline
- **UNKNOWN**: Status cannot be determined

### SNMP Events
- **SNMP_TRAP**: Received SNMP trap message
- **LINK_DOWN**: Network interface down
- **LINK_UP**: Network interface up

### Streaming Events
- **STREAM_LOST**: RTSP stream disconnected
- **STREAM_RESTORED**: RTSP stream reconnected

### Severity Levels
- **INFO**: Informational events
- **WARNING**: Warning conditions
- **CRITICAL**: Critical failures

## 🔒 Security Considerations

### Network Security
- Deploy on private intranet only
- Use firewall rules to restrict access
- SNMP community strings should be complex
- Regular security updates

### Data Protection
- Local database storage
- No external data transmission
- Configurable data retention
- Secure credential management

## 📈 Performance & Scaling

### System Limits
- **Devices**: 1000+ supported
- **Cameras**: 500+ concurrent streams
- **Alerts**: 10,000+ stored efficiently
- **Users**: 10+ concurrent dashboard users

### Optimization Tips
- Use SSD storage for database
- Allocate sufficient RAM for caching
- Monitor system resource usage
- Regular database maintenance

## 🛠️ Troubleshooting

### Common Issues

#### Device Not Responding
```bash
# Check network connectivity
ping <device-ip>

# Test SNMP
snmpwalk -v2c -c public <device-ip> 1.3.6.1.2.1.1.3.0

# Check RTSP stream
ffprobe rtsp://<device-ip>:554/stream
```

#### Stream Not Loading
- Verify RTSP URL format
- Check network connectivity
- Confirm camera credentials
- Test with VLC player first

#### SNMP Traps Not Received
- Check firewall port 162
- Verify trap configuration
- Confirm community string
- Check network routing

### Log Files
- **Backend logs**: Check console output
- **Database logs**: SQLite error messages
- **System logs**: OS-level monitoring
- **Network logs**: Firewall and routing

## 🔄 Maintenance

### Daily Tasks
- Monitor system health
- Review critical alerts
- Check storage usage
- Verify backup status

### Weekly Tasks
- Clean old alerts (auto-cleanup available)
- Review device performance
- Update firmware if needed
- Check network utilization

### Monthly Tasks
- Database optimization
- Security updates
- Performance tuning
- Capacity planning

## 🌐 Cloud Migration Path

### Database Migration
```bash
# Export SQLite data
sqlite3 railway_monitoring.db .dump > backup.sql

# Import to PostgreSQL
psql -d railway_monitoring < backup.sql
```

### Environment Variables
```bash
# Update for cloud deployment
DATABASE_URL=postgresql://user:pass@host/db
REDIS_URL=redis://host:port
```

### Container Deployment
```dockerfile
# Dockerfile example
FROM python:3.10-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["python", "main.py"]
```

## 📞 Support

### Documentation
- API documentation: `/docs`
- Configuration guide: `/docs/config`
- Troubleshooting: `/docs/troubleshoot`

### Community
- Issues: GitHub Issues
- Discussions: GitHub Discussions
- Updates: Release notes

## 📄 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Make your changes
4. Add tests
5. Submit pull request

## 📋 Version History

### v1.0.0 (Current)
- Initial MVP release
- Core monitoring functionality
- SNMP polling and traps
- RTSP streaming
- Web dashboard
- SQLite database

### Future Roadmap
- PostgreSQL support
- Advanced analytics
- Mobile app
- Cloud deployment
- Multi-site support
