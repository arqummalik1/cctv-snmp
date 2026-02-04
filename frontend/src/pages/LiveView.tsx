import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Maximize2, Grid, Camera, AlertTriangle } from 'lucide-react';
import { Device, StreamStatus } from '../types/index';
import { devicesApi, streamingApi } from '../services/api';

export const LiveView: React.FC = () => {
  const [searchParams] = useSearchParams();
  const deviceId = searchParams.get('device');
  const [devices, setDevices] = useState<Device[]>([]);
  const [selectedDevices, setSelectedDevices] = useState<number[]>([]);
  const [viewMode, setViewMode] = useState<'single' | 'grid'>('single');
  const [loading, setLoading] = useState(true);
  const [streamStatuses, setStreamStatuses] = useState<{ [key: number]: StreamStatus }>({});

  useEffect(() => {
    fetchDevices();
    if (deviceId) {
      setSelectedDevices([parseInt(deviceId)]);
      setViewMode('single');
    }
  }, [deviceId]);

  useEffect(() => {
    const interval = setInterval(() => {
      checkStreamStatuses();
    }, 10000); // Check every 10 seconds

    return () => clearInterval(interval);
  }, [selectedDevices]);

  const fetchDevices = async () => {
    try {
      const devicesData = await devicesApi.getAll(0, 100, { device_type: 'CCTV' });
      setDevices(devicesData);
    } catch (error) {
      console.error('Failed to fetch devices:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkStreamStatuses = async () => {
    const statuses: { [key: number]: StreamStatus } = {};
    
    for (const deviceId of selectedDevices) {
      try {
        const status = await streamingApi.getStatus(deviceId);
        statuses[deviceId] = status;
      } catch (error) {
        statuses[deviceId] = {
          status: 'error',
          message: 'Failed to check status'
        };
      }
    }
    
    setStreamStatuses(prev => ({ ...prev, ...statuses }));
  };

  const toggleDeviceSelection = (deviceId: number) => {
    setSelectedDevices(prev => {
      if (prev.includes(deviceId)) {
        return prev.filter(id => id !== deviceId);
      } else {
        return [...prev, deviceId];
      }
    });
  };

  const getStreamUrl = (deviceId: number) => {
    return streamingApi.getStreamUrl(deviceId);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return 'text-success-500';
      case 'unreachable': return 'text-danger-500';
      case 'no_frame': return 'text-warning-500';
      case 'no_url': return 'text-gray-500';
      case 'error': return 'text-danger-500';
      default: return 'text-gray-500';
    }
  };

  const getDeviceById = (id: number) => {
    return devices.find(d => d.id === id);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Live View
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Real-time CCTV camera feeds
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setViewMode('single')}
              className={`p-2 rounded ${viewMode === 'single' ? 'bg-primary-100 text-primary-700' : 'text-gray-500 hover:text-gray-700'}`}
            >
              <Camera className="h-5 w-5" />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded ${viewMode === 'grid' ? 'bg-primary-100 text-primary-700' : 'text-gray-500 hover:text-gray-700'}`}
            >
              <Grid className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Camera Selection */}
      <div className="card">
        <div className="card-body">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
            Select Cameras
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {devices.map((device) => (
              <button
                key={device.id}
                onClick={() => toggleDeviceSelection(device.id)}
                className={`p-3 rounded-lg border-2 transition-colors ${
                  selectedDevices.includes(device.id)
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                }`}
              >
                <div className="text-center">
                  <Camera className="h-8 w-8 mx-auto mb-2 text-gray-500 dark:text-gray-400" />
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {device.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {device.node_name}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Video Display */}
      {selectedDevices.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <div className="text-center py-12">
              <Camera className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">
                No cameras selected
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Select cameras from above to view live feeds.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className={viewMode === 'single' ? 'space-y-4' : 'grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4'}>
          {selectedDevices.map((deviceId) => {
            const device = getDeviceById(deviceId);
            const streamStatus = streamStatuses[deviceId];

            if (!device) return null;

            return (
              <div key={deviceId} className="card">
                <div className="card-header">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                        {device.name}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {device.ip_address}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      {streamStatus && (
                        <div className={`flex items-center text-sm ${getStatusColor(streamStatus.status)}`}>
                          <div className={`w-2 h-2 rounded-full mr-2 ${
                            streamStatus.status === 'online' ? 'bg-success-500' :
                            streamStatus.status === 'unreachable' ? 'bg-danger-500' :
                            streamStatus.status === 'no_frame' ? 'bg-warning-500' :
                            'bg-gray-500'
                          }`}></div>
                          {streamStatus.status}
                        </div>
                      )}
                      <button
                        onClick={() => {
                          const streamUrl = getStreamUrl(deviceId);
                          window.open(streamUrl, '_blank');
                        }}
                        className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                      >
                        <Maximize2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
                <div className="card-body p-0">
                  <div className="relative aspect-video bg-black">
                    {streamStatus?.status === 'online' ? (
                      <img
                        src={getStreamUrl(deviceId)}
                        alt={device.name}
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          e.currentTarget.src = '';
                        }}
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full">
                        <div className="text-center">
                          <AlertTriangle className="h-12 w-12 text-gray-500 mx-auto mb-2" />
                          <p className="text-gray-400">
                            {streamStatus?.message || 'Stream unavailable'}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
