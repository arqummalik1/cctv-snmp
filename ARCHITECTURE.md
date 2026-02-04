# System Architecture & Code Structure

## 🏗️ System Architecture Overview

The Railway Monitoring System follows a modular, scalable architecture with clear separation of concerns between frontend and backend components.

```
┌─────────────────────────────────────────────────────────────┐
│                    Railway Monitoring System                │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────┐    ┌──────────────────────────────┐   │
│  │   Web Browser   │    │        SNMP Devices          │   │
│  │                 │    │                              │   │
│  │ • React UI      │◄──►│ • CCTV Cameras (RTSP)        │   │
│  │ • Dashboard     │    │ • Network Switches           │   │
│  │ • Live View     │    │ • Monitoring Nodes           │   │
│  └─────────────────┘    └──────────────────────────────┘   │
│           │                           │                     │
│           │ HTTP/WebSocket            │ SNMP/RTSP           │
│           ▼                           ▼                     │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │                 Backend Server                          │ │
│  │                                                         │ │
│  │  ┌─────────────┐  ┌─────────────┐  ┌──────────────┐  │ │
│  │  │   FastAPI   │  │   SNMP      │  │   RTSP       │  │ │
│  │  │   REST API  │  │   Engine    │  │   Proxy      │  │ │
│  │  │             │  │             │  │              │  │ │
│  │  │ • CRUD      │  │ • Polling   │  │ • Streaming  │  │ │
│  │  │ • WebSocket │  │ • Traps     │  │ • Snapshots  │  │ │
│  │  │ • Auth      │  │ • Health    │  │ • Status     │  │ │
│  │  └─────────────┘  └─────────────┘  └──────────────┘  │ │
│  │           │                 │                │         │ │
│  │           └─────────────────┴────────────────┘         │ │
│  │                        │                                │ │
│  │                        ▼                                │ │
│  │  ┌─────────────────────────────────────────────────┐   │ │
│  │  │              SQLite Database                     │   │ │
│  │  │                                                 │   │ │
│  │  │ • Nodes        • Devices        • Alerts        │   │ │
│  │  │ • Status       • Configuration  • History       │   │ │
│  │  └─────────────────────────────────────────────────┘   │ │
│  └─────────────────────────────────────────────────────────┘
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## 🔄 System Flow Chart

### 1. Application Startup Flow
```mermaid
graph TD
    A[Start Application] --> B[Initialize Database]
    B --> C[Create Tables if Needed]
    C --> D[Start SNMP Polling Engine]
    D --> E[Start SNMP Trap Listener]
    E --> F[Start FastAPI Server]
    F --> G[Load Frontend]
    G --> H[System Ready]
    
    H --> I[Monitor Devices]
    I --> J[Listen for Traps]
    J --> K[Handle API Requests]
    K --> I
```

### 2. Device Monitoring Flow
```mermaid
graph TD
    A[Polling Scheduler] --> B[Get Device List]
    B --> C[For Each Device]
    C --> D[Ping Device]
    D --> E{Ping Success?}
    E -->|Yes| F[SNMP GET Request]
    E -->|No| G[Mark as DOWN]
    F --> H{SNMP Response?}
    H -->|Yes| I[Update Status UP]
    H -->|No| J[Mark as UNKNOWN]
    G --> K[Generate Alert]
    I --> L{Status Changed?}
    J --> K
    L -->|Yes| M[Generate Alert]
    L -->|No| N[Continue]
    M --> N
    K --> N
    N --> O[Next Device]
    O --> C
```

### 3. SNMP Trap Processing Flow
```mermaid
graph TD
    A[SNMP Trap Received] --> B[Parse Trap Data]
    B --> C[Identify Source Device]
    C --> D{Device Known?}
    D -->|Yes| E[Process Trap]
    D -->|No| F[Log Unknown Device]
    E --> G[Extract Trap Type]
    G --> H[Generate Alert]
    H --> I[Update Device Status]
    I --> J[Notify Frontend]
    F --> K[Discard]
    J --> L[Wait for Next Trap]
    K --> L
```

### 4. RTSP Streaming Flow
```mermaid
graph TD
    A[Frontend Request Stream] --> B[Validate Device]
    B --> C[Check RTSP URL]
    C --> D[Connect to Camera]
    D --> E{Connection Success?}
    E -->|Yes| F[Start Frame Capture]
    E -->|No| G[Return Error]
    F --> H[Convert to MJPEG]
    H --> I[Stream to Browser]
    I --> J{Client Connected?}
    J -->|Yes| K[Continue Streaming]
    J -->|No| L[Cleanup Resources]
    K --> M[Check Stream Health]
    M --> N{Stream Healthy?}
    N -->|Yes| K
    N -->|No| O[Reconnect Camera]
    O --> D
```

### 5. Alert Management Flow
```mermaid
graph TD
    A[Alert Event] --> B[Create Alert Record]
    B --> C[Determine Severity]
    C --> D[Store in Database]
    D --> E[Notify Frontend via WebSocket]
    E --> F[Update Dashboard]
    F --> G[Log Alert]
    G --> H{Critical Alert?}
    H -->|Yes| I[Immediate Notification]
    H -->|No| J[Queue for Processing]
    I --> K[Update Alert History]
    J --> K
```

## 📁 Code Structure

### Backend Structure
```
backend/
├── main.py                    # FastAPI application entry point
├── requirements.txt           # Python dependencies
│
├── database/                  # Database layer
│   ├── __init__.py
│   └── database.py           # SQLAlchemy setup and session
│
├── models/                    # Data models
│   ├── __init__.py
│   ├── node.py               # Node model (railway areas)
│   ├── device.py             # Device model (cameras, switches)
│   └── alert.py              # Alert model (events, notifications)
│
├── api/                       # REST API endpoints
│   ├── __init__.py
│   ├── nodes.py              # Node CRUD operations
│   ├── devices.py            # Device CRUD operations
│   ├── alerts.py             # Alert management
│   └── streaming.py          # RTSP streaming endpoints
│
├── polling/                   # SNMP monitoring engine
│   ├── __init__.py
│   └── polling_engine.py    # Device polling scheduler
│
├── snmp/                      # SNMP utilities
│   ├── __init__.py
│   └── snmp_client.py        # SNMP GET/WALK operations
│
├── traps/                     # SNMP trap handling
│   ├── __init__.py
│   └── trap_listener.py      # UDP trap listener
│
└── utils/                     # Utility functions
    ├── __init__.py
    └── ping_checker.py       # Network ping utilities
```

### Frontend Structure
```
frontend/
├── package.json              # Node.js dependencies
├── vite.config.ts           # Vite build configuration
├── tailwind.config.js       # Tailwind CSS configuration
├── tsconfig.json            # TypeScript configuration
│
├── public/                   # Static assets
│   └── index.html           # Main HTML template
│
└── src/
    ├── main.tsx             # React application entry
    ├── App.tsx              # Main app component with routing
    │
    ├── pages/               # Page components
    │   ├── Dashboard.tsx    # System overview
    │   ├── Nodes.tsx        # Node management
    │   ├── Cameras.tsx      # Camera management
    │   ├── LiveView.tsx     # Live streaming
    │   ├── Alerts.tsx       # Alert management
    │   └── Settings.tsx     # System settings
    │
    ├── components/          # Reusable components
    │   ├── Layout.tsx       # Main layout wrapper
    │   ├── Sidebar.tsx      # Navigation sidebar
    │   ├── Header.tsx       # Top header bar
    │   ├── NodeModal.tsx    # Node creation/edit modal
    │   └── DeviceModal.tsx  # Device creation/edit modal
    │
    ├── contexts/            # React contexts
    │   ├── ThemeContext.tsx # Dark/light mode management
    │   └── NotificationContext.tsx # Alert notifications
    │
    ├── services/            # API client services
    │   └── api.ts          # Axios-based API client
    │
    ├── types/               # TypeScript type definitions
    │   └── index.ts        # API response and UI types
    │
    └── styles/              # Global styles
        └── globals.css     # Tailwind CSS and custom styles
```

## 🔧 Component Interactions

### Backend Components

#### 1. Main Application (`main.py`)
```python
# Application lifecycle management
- Database initialization
- Service startup (polling, traps)
- FastAPI server configuration
- CORS and middleware setup
- API router registration
```

#### 2. Database Layer (`database/`)
```python
# SQLAlchemy ORM setup
- Engine configuration
- Session management
- Base model definitions
- Connection pooling
```

#### 3. Data Models (`models/`)
```python
# Core entities
- Node: Railway areas with hierarchical structure
- Device: Cameras, switches, monitoring nodes
- Alert: Events, notifications, status changes
```

#### 4. API Layer (`api/`)
```python
# REST endpoints
- CRUD operations for all entities
- Streaming endpoints for RTSP
- WebSocket for real-time updates
- Request validation and error handling
```

#### 5. Monitoring Engine (`polling/`)
```python
# SNMP polling scheduler
- Async device health checks
- Configurable polling intervals
- Status change detection
- Alert generation on failures
```

#### 6. SNMP Client (`snmp/`)
```python
# SNMP operations
- GET and WALK operations
- Community string management
- Timeout and retry handling
- Error parsing and handling
```

#### 7. Trap Listener (`traps/`)
```python
# SNMP trap processing
- UDP socket listener on port 162
- Trap parsing and validation
- Source device identification
- Real-time alert generation
```

### Frontend Components

#### 1. Application Shell (`App.tsx`)
```typescript
// Main routing and context providers
- React Router setup
- Theme context provider
- Notification context provider
- Global error boundaries
```

#### 2. Page Components (`pages/`)
```typescript
// Feature-specific pages
- Dashboard: System overview and statistics
- Nodes: Hierarchical node management
- Cameras: Device management and status
- LiveView: Real-time video streaming
- Alerts: Alert management and filtering
- Settings: System configuration
```

#### 3. Layout Components (`components/`)
```typescript
// UI building blocks
- Layout: Main application structure
- Sidebar: Navigation and menu
- Header: Search, notifications, user
- Modals: Forms for data entry
```

#### 4. Context Providers (`contexts/`)
```typescript
// Global state management
- ThemeContext: Dark/light mode switching
- NotificationContext: Alert management
- Real-time updates and toasts
```

#### 5. API Services (`services/`)
```typescript
// Backend communication
- Axios HTTP client setup
- Request/response interceptors
- Error handling and retry logic
- API endpoint wrappers
```

## 🔄 Data Flow Patterns

### 1. Device Registration Flow
```
Frontend Form → API POST → Database → Polling Engine → SNMP Check → Status Update → WebSocket → Frontend
```

### 2. Real-time Monitoring Flow
```
Polling Engine → SNMP Check → Status Change → Alert Creation → Database → WebSocket → Frontend Update
```

### 3. Video Streaming Flow
```
Frontend Request → API Validation → RTSP Connection → Frame Capture → MJPEG Conversion → HTTP Stream → Browser
```

### 4. Alert Processing Flow
```
Event (Poll/Trap) → Alert Creation → Severity Assessment → Database Storage → WebSocket Push → Frontend Display
```

## 🎯 Design Patterns Used

### Backend Patterns
- **Repository Pattern**: Database access abstraction
- **Observer Pattern**: WebSocket notifications
- **Factory Pattern**: Device type creation
- **Strategy Pattern**: Different monitoring strategies
- **Dependency Injection**: Service composition

### Frontend Patterns
- **Component Pattern**: Reusable UI components
- **Context Pattern**: Global state management
- **Observer Pattern**: Real-time updates
- **Custom Hook Pattern**: Logic encapsulation
- **Render Props Pattern**: Component composition

## 🔒 Security Architecture

### Authentication & Authorization
- JWT-based authentication (future enhancement)
- Role-based access control (RBAC)
- API key management for device access
- Session management

### Network Security
- HTTPS/TLS encryption
- SNMP community string protection
- Network segmentation
- Firewall rules for SNMP traps

### Data Security
- Input validation and sanitization
- SQL injection prevention
- XSS protection
- CSRF protection

## 📊 Performance Considerations

### Backend Optimization
- Connection pooling for database
- Async/await for I/O operations
- Caching for frequent queries
- Efficient SNMP polling strategies

### Frontend Optimization
- Code splitting and lazy loading
- Virtual scrolling for large lists
- Image optimization for thumbnails
- Debounced search and filters

### Database Optimization
- Proper indexing strategies
- Query optimization
- Data archiving for old alerts
- Connection pooling

## 🚀 Scalability Architecture

### Horizontal Scaling
- Load balancer support
- Multiple application instances
- Database replication
- Distributed caching

### Vertical Scaling
- Resource monitoring
- Performance tuning
- Memory optimization
- CPU utilization optimization

This architecture provides a solid foundation for the Railway Monitoring System, ensuring scalability, maintainability, and reliability for enterprise deployment.
