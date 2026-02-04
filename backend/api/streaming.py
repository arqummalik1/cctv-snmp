from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import Optional
from database.database import get_db
from models.device import Device, DeviceType
import cv2
import asyncio
import threading
from datetime import datetime

router = APIRouter()


@router.get("/stream/{device_id}")
async def get_video_stream(device_id: int, db: Session = Depends(get_db)):
    """Get RTSP video stream for a CCTV device"""
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    if device.device_type != DeviceType.CCTV:
        raise HTTPException(status_code=400, detail="Device is not a CCTV camera")
    
    if not device.rtsp_url:
        raise HTTPException(status_code=400, detail="No RTSP URL configured for this device")
    
    # Generate frames from RTSP stream
    return StreamingResponse(
        generate_frames(device.rtsp_url),
        media_type="multipart/x-mixed-replace; boundary=frame"
    )


@router.get("/snapshot/{device_id}")
async def get_snapshot(device_id: int, db: Session = Depends(get_db)):
    """Get current snapshot from CCTV device"""
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    if device.device_type != DeviceType.CCTV:
        raise HTTPException(status_code=400, detail="Device is not a CCTV camera")
    
    if not device.rtsp_url:
        raise HTTPException(status_code=400, detail="No RTSP URL configured for this device")
    
    try:
        # Connect to RTSP stream and get a single frame
        cap = cv2.VideoCapture(device.rtsp_url)
        if not cap.isOpened():
            raise HTTPException(status_code=500, detail="Failed to connect to RTSP stream")
        
        ret, frame = cap.read()
        cap.release()
        
        if not ret:
            raise HTTPException(status_code=500, detail="Failed to capture frame from RTSP stream")
        
        # Convert frame to JPEG
        _, buffer = cv2.imencode('.jpg', frame)
        frame_bytes = buffer.tobytes()
        
        return Response(
            content=frame_bytes,
            media_type="image/jpeg",
            headers={"Content-Disposition": f"inline; filename=snapshot_{device_id}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.jpg"}
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error capturing snapshot: {str(e)}")


@router.get("/status/{device_id}")
async def check_stream_status(device_id: int, db: Session = Depends(get_db)):
    """Check if RTSP stream is accessible"""
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    if device.device_type != DeviceType.CCTV:
        raise HTTPException(status_code=400, detail="Device is not a CCTV camera")
    
    if not device.rtsp_url:
        return {"status": "no_url", "message": "No RTSP URL configured"}
    
    try:
        # Try to connect to RTSP stream
        cap = cv2.VideoCapture(device.rtsp_url)
        if not cap.isOpened():
            return {"status": "unreachable", "message": "Cannot connect to RTSP stream"}
        
        # Try to read a frame
        ret, frame = cap.read()
        cap.release()
        
        if ret:
            return {"status": "online", "message": "Stream is accessible"}
        else:
            return {"status": "no_frame", "message": "Connected but cannot read frames"}
    
    except Exception as e:
        return {"status": "error", "message": f"Error checking stream: {str(e)}"}


def generate_frames(rtsp_url):
    """Generator function for video streaming"""
    cap = cv2.VideoCapture(rtsp_url)
    
    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                # Try to reconnect
                cap.release()
                cap = cv2.VideoCapture(rtsp_url)
                continue
            
            # Encode frame as JPEG
            _, buffer = cv2.imencode('.jpg', frame)
            frame_bytes = buffer.tobytes()
            
            # Yield frame in multipart format
            yield (b'--frame\r\n'
                   b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
    
    finally:
        cap.release()


@router.get("/test-connection")
async def test_rtsp_connection(rtsp_url: str):
    """Test RTSP connection without database"""
    try:
        cap = cv2.VideoCapture(rtsp_url)
        if not cap.isOpened():
            return {"status": "failed", "message": "Cannot connect to RTSP URL"}
        
        ret, frame = cap.read()
        cap.release()
        
        if ret:
            return {"status": "success", "message": "RTSP connection successful"}
        else:
            return {"status": "no_frame", "message": "Connected but cannot read frames"}
    
    except Exception as e:
        return {"status": "error", "message": f"Error: {str(e)}"}
