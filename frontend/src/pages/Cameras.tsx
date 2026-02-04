import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Camera, RefreshCw, Eye } from 'lucide-react';
import { Device, Node } from '../types/index';
import { devicesApi, nodesApi } from '../services/api';
import { DeviceModal } from '../components/DeviceModal';
import { appEvents, EVENTS } from '../utils/events';
import toast from 'react-hot-toast';

export const Cameras: React.FC = () => {
  const [devices, setDevices] = useState<Device[]>([]);
  const [nodes, setNodes] = useState<Node[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    node_id: '',
    status: '',
    device_type: ''
  });

  useEffect(() => {
    fetchData();
    
    // Set up polling for real-time updates
    const interval = setInterval(fetchData, 5000); // Update every 5 seconds
    
    // Set up event listeners for instant updates
    const handleRefresh = () => fetchData();
    
    appEvents.on(EVENTS.REFRESH_ALL, handleRefresh);
    appEvents.on(EVENTS.REFRESH_DEVICES, handleRefresh);
    appEvents.on(EVENTS.DEVICE_CREATED, handleRefresh);
    appEvents.on(EVENTS.DEVICE_UPDATED, handleRefresh);
    appEvents.on(EVENTS.DEVICE_DELETED, handleRefresh);
    
    return () => {
      clearInterval(interval);
      appEvents.off(EVENTS.REFRESH_ALL, handleRefresh);
      appEvents.off(EVENTS.REFRESH_DEVICES, handleRefresh);
      appEvents.off(EVENTS.DEVICE_CREATED, handleRefresh);
      appEvents.off(EVENTS.DEVICE_UPDATED, handleRefresh);
      appEvents.off(EVENTS.DEVICE_DELETED, handleRefresh);
    };
  }, [filters]);

  const fetchData = async () => {
    try {
      console.log('Fetching devices with filters:', filters);
      
      // Try without filters first
      const [devicesData, nodesData] = await Promise.all([
        devicesApi.getAll(),
        nodesApi.getAll()
      ]);
      
      console.log('Raw devices data:', devicesData);
      console.log('Raw nodes data:', nodesData);
      
      // Apply client-side filtering if needed
      let filteredDevices = devicesData;
      
      if (filters.node_id) {
        filteredDevices = filteredDevices.filter(d => d.node_id === parseInt(filters.node_id));
      }
      if (filters.status) {
        filteredDevices = filteredDevices.filter(d => d.status === filters.status);
      }
      if (filters.device_type) {
        filteredDevices = filteredDevices.filter(d => d.device_type === filters.device_type);
      }
      
      console.log('Filtered devices:', filteredDevices);
      
      setDevices(filteredDevices);
      setNodes(nodesData);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load devices');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDevice = () => {
    setSelectedDevice(null);
    setIsModalOpen(true);
  };

  const handleEditDevice = (device: Device) => {
    setSelectedDevice(device);
    setIsModalOpen(true);
  };

  const handleDeleteDevice = async (deviceId: number) => {
    if (window.confirm('Are you sure you want to delete this device?')) {
      try {
        await devicesApi.delete(deviceId);
        fetchData();
      } catch (error) {
        console.error('Failed to delete device:', error);
      }
    }
  };

  const handleRefreshDevice = async (deviceId: number) => {
    try {
      await devicesApi.refresh(deviceId);
      fetchData();
    } catch (error) {
      console.error('Failed to refresh device:', error);
    }
  };

  const handleViewLive = (device: Device) => {
    // Navigate to live view with this device
    window.location.href = `/live-view?device=${device.id}`;
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedDevice(null);
    fetchData();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'UP': return 'status-up';
      case 'DOWN': return 'status-down';
      case 'UNKNOWN': return 'status-unknown';
      default: return 'status-unknown';
    }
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
            Cameras
            <span className="ml-2 text-sm font-normal text-gray-500">
              ({devices.length} devices)
            </span>
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage CCTV cameras and monitoring devices
          </p>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={handleCreateDevice}
            className="btn-primary"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Camera
          </button>
          <button
            onClick={fetchData}
            className="btn-secondary"
            title="Refresh cameras"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="card-body">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Node
              </label>
              <select
                value={filters.node_id}
                onChange={(e) => setFilters(prev => ({ ...prev, node_id: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">All Nodes</option>
                {nodes.map((node) => (
                  <option key={node.id} value={node.id}>
                    {node.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Status
              </label>
              <select
                value={filters.status}
                onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">All Status</option>
                <option value="UP">UP</option>
                <option value="DOWN">DOWN</option>
                <option value="UNKNOWN">UNKNOWN</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Device Type
              </label>
              <select
                value={filters.device_type}
                onChange={(e) => setFilters(prev => ({ ...prev, device_type: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">All Types</option>
                <option value="CCTV">CCTV</option>
                <option value="SWITCH">Switch</option>
                <option value="NODE">Node</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Devices Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {devices.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <Camera className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">
              No cameras found
            </h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Get started by adding your first camera.
            </p>
            <div className="mt-6">
              <button
                onClick={handleCreateDevice}
                className="btn-primary"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Camera
              </button>
            </div>
          </div>
        ) : (
          devices.map((device) => (
            <div key={device.id} className="card">
              <div className="card-body">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center">
                    <Camera className="h-8 w-8 text-gray-500 dark:text-gray-400 mr-3" />
                    <div>
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                        {device.name}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {device.node_name}
                      </p>
                    </div>
                  </div>
                  <span className={`status-indicator ${getStatusColor(device.status)}`}>
                    {device.status}
                  </span>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">IP Address:</span>
                    <span className="text-gray-900 dark:text-white">{device.ip_address}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Type:</span>
                    <span className="text-gray-900 dark:text-white">{device.device_type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">SNMP:</span>
                    <span className="text-gray-900 dark:text-white">
                      {device.snmp_enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                  {device.last_checked && (
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Last Checked:</span>
                      <span className="text-gray-900 dark:text-white">
                        {new Date(device.last_checked).toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex space-x-2">
                  {device.device_type === 'CCTV' && (
                    <button
                      onClick={() => handleViewLive(device)}
                      className="btn-secondary flex-1 text-xs"
                    >
                      <Eye className="h-3 w-3 mr-1" />
                      View Live
                    </button>
                  )}
                  <button
                    onClick={() => handleRefreshDevice(device.id)}
                    className="btn-secondary flex-1 text-xs"
                  >
                    <RefreshCw className="h-3 w-3 mr-1" />
                    Refresh
                  </button>
                  <button
                    onClick={() => handleEditDevice(device)}
                    className="btn-secondary text-xs"
                  >
                    <Edit className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => handleDeleteDevice(device.id)}
                    className="btn-danger text-xs"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {isModalOpen && (
        <DeviceModal
          device={selectedDevice}
          onClose={handleModalClose}
          onSuccess={() => fetchData()}
        />
      )}
    </div>
  );
};
