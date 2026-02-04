# Deployment Guide

## 🚀 Production Deployment

This guide covers deploying the Railway Monitoring System in a production environment.

## 📋 Deployment Options

### Option 1: Single Server Deployment
- All components on one server
- Suitable for small to medium deployments
- Easy to manage and maintain
- Cost-effective

### Option 2: Distributed Deployment
- Separate application and database servers
- Better performance and scalability
- More complex setup
- Suitable for large deployments

### Option 3: Container Deployment
- Docker containers
- Easy scaling and management
- Consistent environments
- Modern deployment approach

## 🖥️ Single Server Deployment

### System Requirements
- **CPU**: 4 cores minimum, 8 cores recommended
- **RAM**: 8GB minimum, 16GB recommended
- **Storage**: 100GB SSD minimum, 500GB recommended
- **Network**: Gigabit Ethernet
- **OS**: Ubuntu 20.04+ or CentOS 8+

### Step 1: System Preparation

#### Update System
```bash
# Ubuntu/Debian
sudo apt update && sudo apt upgrade -y

# CentOS/RHEL
sudo yum update -y
```

#### Install Required Packages
```bash
# Ubuntu/Debian
sudo apt install -y python3 python3-pip python3-venv nodejs npm nginx supervisor sqlite3

# CentOS/RHEL
sudo yum install -y python3 python3-pip nodejs nginx supervisor sqlite
```

#### Create System User
```bash
sudo useradd -m -s /bin/bash monitoring
sudo usermod -aG sudo monitoring
```

### Step 2: Application Setup

#### Create Directory Structure
```bash
sudo mkdir -p /opt/railway-monitoring
sudo chown monitoring:monitoring /opt/railway-monitoring
cd /opt/railway-monitoring
```

#### Clone Repository
```bash
# As monitoring user
sudo -u monitoring git clone <repository-url> .
```

#### Backend Setup
```bash
sudo -u monitoring cd /opt/railway-monitoring/backend
sudo -u monitoring python3 -m venv venv
sudo -u monitoring venv/bin/pip install -r requirements.txt
sudo -u monitoring venv/bin/python -c "from database.database import engine, Base; Base.metadata.create_all(bind=engine)"
```

#### Frontend Build
```bash
sudo -u monitoring cd /opt/railway-monitoring/frontend
sudo -u monitoring npm install
sudo -u monitoring npm run build
```

### Step 3: Service Configuration

#### Create Systemd Service
```bash
sudo nano /etc/systemd/system/railway-monitoring.service
```

```ini
[Unit]
Description=Railway Monitoring System
After=network.target

[Service]
Type=simple
User=monitoring
Group=monitoring
WorkingDirectory=/opt/railway-monitoring/backend
Environment=PATH=/opt/railway-monitoring/backend/venv/bin
ExecStart=/opt/railway-monitoring/backend/venv/bin/python main.py
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
```

#### Enable and Start Service
```bash
sudo systemctl daemon-reload
sudo systemctl enable railway-monitoring
sudo systemctl start railway-monitoring
sudo systemctl status railway-monitoring
```

### Step 4: Web Server Configuration

#### Nginx Configuration
```bash
sudo nano /etc/nginx/sites-available/railway-monitoring
```

```nginx
server {
    listen 80;
    server_name monitoring.railway.local;
    
    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    
    # Frontend static files
    location / {
        root /opt/railway-monitoring/frontend/dist;
        try_files $uri $uri/ /index.html;
        
        # Cache static assets
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }
    
    # API proxy
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Timeouts for long operations
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }
    
    # WebSocket support for real-time updates
    location /ws/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # RTSP streaming (no buffering)
    location /api/streaming/stream/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_cache off;
        proxy_buffering off;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Health check endpoint
    location /health {
        proxy_pass http://127.0.0.1:8000/health;
        access_log off;
    }
}
```

#### Enable Site
```bash
sudo ln -s /etc/nginx/sites-available/railway-monitoring /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### Step 5: Security Configuration

#### Firewall Setup
```bash
# Ubuntu (UFW)
sudo ufw allow ssh
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 162/udp
sudo ufw enable

# CentOS/RHEL (firewalld)
sudo firewall-cmd --permanent --add-service=ssh
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --permanent --add-port=162/udp
sudo firewall-cmd --reload
```

#### SSL Certificate (Optional)
```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d monitoring.railway.local

# Auto-renewal
sudo crontab -e
0 12 * * * /usr/bin/certbot renew --quiet
```

## 🐳 Docker Deployment

### Dockerfile
```dockerfile
# Dockerfile
FROM python:3.10-slim

# Install system dependencies
RUN apt-get update && apt-get install -y \
    nodejs \
    npm \
    sqlite3 \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy requirements and install Python dependencies
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY backend/ ./backend/
COPY frontend/ ./frontend/

# Build frontend
RUN cd frontend && npm install && npm run build

# Create database
RUN cd backend && python -c "from database.database import engine, Base; Base.metadata.create_all(bind=engine)"

# Create non-root user
RUN useradd -m -u 1000 monitoring && chown -R monitoring:monitoring /app
USER monitoring

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

# Start application
CMD ["python", "backend/main.py"]
```

### Docker Compose
```yaml
# docker-compose.yml
version: '3.8'

services:
  railway-monitoring:
    build: .
    ports:
      - "8000:8000"
    environment:
      - DATABASE_URL=sqlite:///./data/railway_monitoring.db
      - SNMP_COMMUNITY=${SNMP_COMMUNITY:-public}
      - HOST=0.0.0.0
      - PORT=8000
    volumes:
      - ./data:/app/data
      - ./logs:/app/logs
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - railway-monitoring
    restart: unless-stopped

volumes:
  data:
  logs:
```

### Nginx Configuration for Docker
```nginx
# nginx.conf
events {
    worker_connections 1024;
}

http {
    upstream backend {
        server railway-monitoring:8000;
    }

    server {
        listen 80;
        server_name localhost;

        location / {
            proxy_pass http://backend;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        location /api/streaming/stream/ {
            proxy_pass http://backend;
            proxy_cache off;
            proxy_buffering off;
        }
    }
}
```

### Deploy with Docker
```bash
# Build and start
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down

# Update
docker-compose pull
docker-compose up -d --force-recreate
```

## 🔄 High Availability Deployment

### Load Balancer Setup

#### HAProxy Configuration
```
# /etc/haproxy/haproxy.cfg
global
    daemon
    maxconn 4096

defaults
    mode http
    timeout connect 5000ms
    timeout client 50000ms
    timeout server 50000ms

frontend railway_frontend
    bind *:80
    default_backend railway_backend

backend railway_backend
    balance roundrobin
    option httpchk GET /health
    server app1 10.0.1.10:8000 check
    server app2 10.0.1.11:8000 check
    server app3 10.0.1.12:8000 check
```

#### Keepalived for VIP
```bash
# /etc/keepalived/keepalived.conf
vrrp_instance VI_1 {
    state MASTER
    interface eth0
    virtual_router_id 51
    priority 101
    advert_int 1
    authentication {
        auth_type PASS
        auth_pass secret
    }
    virtual_ipaddress {
        192.168.1.100
    }
}
```

### Database Replication

#### PostgreSQL Master-Slave Setup
```sql
-- Master configuration
-- postgresql.conf
wal_level = replica
max_wal_senders = 3
wal_keep_segments = 64
archive_mode = on
archive_command = 'cp %p /var/lib/postgresql/archive/%f'

-- pg_hba.conf
host replication replicator 10.0.1.0/24 md5
```

```bash
# Slave setup
pg_basebackup -h master_ip -D /var/lib/postgresql/data -U replicator -v -P -W
```

## 📊 Monitoring and Logging

### System Monitoring

#### Prometheus Configuration
```yaml
# prometheus.yml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'railway-monitoring'
    static_configs:
      - targets: ['localhost:8000']
    metrics_path: '/metrics'
```

#### Grafana Dashboard
```json
{
  "dashboard": {
    "title": "Railway Monitoring System",
    "panels": [
      {
        "title": "Device Status",
        "type": "stat",
        "targets": [
          {
            "expr": "railway_devices_up"
          }
        ]
      },
      {
        "title": "Alert Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(railway_alerts_total[5m])"
          }
        ]
      }
    ]
  }
}
```

### Log Management

#### Logrotate Configuration
```bash
# /etc/logrotate.d/railway-monitoring
/var/log/railway-monitoring/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 monitoring monitoring
    postrotate
        systemctl reload railway-monitoring
    endscript
}
```

#### Centralized Logging with ELK
```yaml
# docker-compose.logging.yml
version: '3.8'

services:
  elasticsearch:
    image: docker.elastic.co/elasticsearch/elasticsearch:7.15.0
    environment:
      - discovery.type=single-node
    volumes:
      - elasticsearch_data:/usr/share/elasticsearch/data

  logstash:
    image: docker.elastic.co/logstash/logstash:7.15.0
    volumes:
      - ./logstash.conf:/usr/share/logstash/pipeline/logstash.conf
    depends_on:
      - elasticsearch

  kibana:
    image: docker.elastic.co/kibana/kibana:7.15.0
    ports:
      - "5601:5601"
    depends_on:
      - elasticsearch

volumes:
  elasticsearch_data:
```

## 🔒 Security Hardening

### System Security

#### SSH Hardening
```bash
# /etc/ssh/sshd_config
Port 2222
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
```

#### AppArmor/SELinux
```bash
# Ubuntu AppArmor
sudo aa-enforce /etc/apparmor.d/usr.bin.python3

# CentOS SELinux
sudo setsebool -P httpd_can_network_connect 1
```

### Application Security

#### Environment Variables
```bash
# /opt/railway-monitoring/.env
DATABASE_URL=sqlite:///./data/railway_monitoring.db
SNMP_COMMUNITY=YourSecureString
SECRET_KEY=YourSecretKey
ALLOWED_HOSTS=monitoring.railway.local
```

#### Rate Limiting
```nginx
# Nginx rate limiting
limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;

location /api/ {
    limit_req zone=api burst=20 nodelay;
    proxy_pass http://127.0.0.1:8000;
}
```

## 🚀 Performance Optimization

### Database Optimization

#### SQLite Optimization
```sql
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA cache_size = 10000;
PRAGMA temp_store = memory;
```

#### Connection Pooling
```python
# database/database.py
from sqlalchemy.pool import QueuePool

engine = create_engine(
    DATABASE_URL,
    poolclass=QueuePool,
    pool_size=20,
    max_overflow=30,
    pool_pre_ping=True
)
```

### Caching

#### Redis Cache
```python
# cache.py
import redis

redis_client = redis.Redis(
    host='localhost',
    port=6379,
    db=0,
    decode_responses=True
)

def get_device_status(device_id):
    cached = redis_client.get(f'device_status:{device_id}')
    if cached:
        return json.loads(cached)
    
    # Fetch from database
    status = fetch_from_db(device_id)
    redis_client.setex(f'device_status:{device_id}', 30, json.dumps(status))
    return status
```

## 📋 Deployment Checklist

### Pre-Deployment
- [ ] System requirements verified
- [ ] Network configuration completed
- [ ] Security policies applied
- [ ] Backup strategy defined
- [ ] Monitoring setup configured

### Deployment
- [ ] Application installed
- [ ] Database initialized
- [ ] Services configured
- [ ] Web server configured
- [ ] SSL certificates installed

### Post-Deployment
- [ ] Health checks passing
- [ ] Monitoring active
- [ ] Log collection working
- [ ] Backup procedures tested
- [ ] Documentation updated

### Ongoing Maintenance
- [ ] Regular updates applied
- [ ] Security patches installed
- [ ] Performance monitored
- [ ] Backups verified
- [ ] Capacity planning reviewed

## 🆘 Troubleshooting

### Common Deployment Issues

#### Service Won't Start
```bash
# Check service status
sudo systemctl status railway-monitoring

# Check logs
sudo journalctl -u railway-monitoring -f

# Check configuration
sudo -u monitoring /opt/railway-monitoring/backend/venv/bin/python main.py --check
```

#### Database Issues
```bash
# Check database file
ls -la /opt/railway-monitoring/backend/railway_monitoring.db

# Test database connection
sudo -u monitoring sqlite3 railway_monitoring.db ".tables"
```

#### Network Issues
```bash
# Check port availability
sudo netstat -tuln | grep 8000

# Test web server
curl -I http://localhost

# Check firewall
sudo ufw status
```

### Performance Issues

#### High Memory Usage
```bash
# Check memory usage
free -h
ps aux | grep python

# Optimize Python process
# Reduce polling intervals
# Increase database cache
```

#### High CPU Usage
```bash
# Check CPU usage
top
htop

# Profile application
python -m cProfile main.py
```

## 📞 Support

### Emergency Contacts
- **System Administrator**: [Contact Info]
- **Network Team**: [Contact Info]
- **Security Team**: [Contact Info]

### Documentation
- **API Documentation**: `/docs`
- **System Logs**: `/var/log/railway-monitoring/`
- **Configuration**: `/opt/railway-monitoring/`

### Escalation Procedures
1. Check system health
2. Review recent changes
3. Consult documentation
4. Contact support team
5. Implement rollback if needed
