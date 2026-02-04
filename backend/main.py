from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import uvicorn
import asyncio
from database.database import engine, Base
from api import nodes, devices, alerts, streaming
from polling.polling_engine import PollingEngine
from traps.trap_listener import TrapListener


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    Base.metadata.create_all(bind=engine)
    
    # Start background services
    polling_engine = PollingEngine()
    trap_listener = TrapListener()
    
    polling_task = asyncio.create_task(polling_engine.start())
    trap_task = asyncio.create_task(trap_listener.start())
    
    yield
    
    # Shutdown
    await polling_engine.stop()
    await trap_listener.stop()
    polling_task.cancel()
    trap_task.cancel()
    try:
        await polling_task
        await trap_task
    except asyncio.CancelledError:
        pass


app = FastAPI(
    title="Railway CCTV + SNMP Monitoring System",
    description="Enterprise-grade railway surveillance and network monitoring platform",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(nodes.router, prefix="/api/nodes", tags=["nodes"])
app.include_router(devices.router, prefix="/api/devices", tags=["devices"])
app.include_router(alerts.router, prefix="/api/alerts", tags=["alerts"])
app.include_router(streaming.router, prefix="/api/streaming", tags=["streaming"])

# Serve static files (frontend)
app.mount("/", StaticFiles(directory="../frontend/dist", html=True), name="static")


@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "service": "Railway Monitoring System"}


if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
