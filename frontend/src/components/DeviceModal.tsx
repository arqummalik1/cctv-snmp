import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Device, DeviceCreate, Node } from '../types/index';
import { devicesApi, nodesApi } from '../services/api';
import { appEvents, EVENTS } from '../utils/events';
import toast from 'react-hot-toast';

interface DeviceModalProps {
  device?: Device | null;
  nodeId?: number;
  onClose: () => void;
  onSuccess?: () => void;
}

export const DeviceModal: React.FC<DeviceModalProps> = ({ device, nodeId, onClose, onSuccess }) => {
  const [formData, setFormData] = useState<DeviceCreate>({
    name: device?.name || '',
    device_type: device?.device_type || 'CCTV',
    node_id: device?.node_id || nodeId || 1,
    ip_address: device?.ip_address || '',
    rtsp_url: device?.rtsp_url || '',
    snmp_enabled: device?.snmp_enabled || false,
    snmp_community: device?.snmp_community || 'public',
    monitoring_interval: device?.monitoring_interval || 30
  });
  const [loading, setLoading] = useState(false);
  const [nodes, setNodes] = useState<Node[]>([]);

  useEffect(() => {
    fetchNodes();
  }, []);

  const fetchNodes = async () => {
    try {
      const nodesData = await nodesApi.getAll();
      setNodes(nodesData);
      
      // If no nodeId provided and no nodes exist, show error
      if (!nodeId && nodesData.length === 0) {
        toast.error('No nodes available. Please create a node first.');
      }
    } catch (error) {
      console.error('Failed to fetch nodes:', error);
      toast.error('Failed to fetch nodes');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Check if nodes are available when not adding to specific node
    if (!nodeId && nodes.length === 0) {
      toast.error('No nodes available. Please create a node first.');
      return;
    }
    
    setLoading(true);
    
    try {
      if (device) {
        await devicesApi.update(device.id, formData);
        toast.success('Device updated successfully');
        appEvents.emit(EVENTS.DEVICE_UPDATED, { ...device, ...formData });
      } else {
        const newDevice = await devicesApi.create(formData);
        toast.success(`Device "${newDevice.name}" created successfully!`);
        appEvents.emit(EVENTS.DEVICE_CREATED, newDevice);
        
        // Show additional notification for cameras
        if (formData.device_type === 'CCTV') {
          setTimeout(() => {
            toast.success('Camera added! Check the Cameras page to view it.', {
              duration: 4000,
              icon: '📷',
            });
          }, 1000);
        }
      }
      
      appEvents.emit(EVENTS.REFRESH_ALL);
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('Failed to save device:', error);
      toast.error('Failed to save device');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {device ? 'Edit Device' : 'Create Device'}
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X className="h-5 w-5" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData((prev: DeviceCreate) => ({ ...prev, name: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              required
            />
          </div>
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Type
            </label>
            <select
              value={formData.device_type}
              onChange={(e) => setFormData((prev: DeviceCreate) => ({ ...prev, device_type: e.target.value as any }))}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="CCTV">CCTV</option>
              <option value="SWITCH">Switch</option>
              <option value="NODE">Node</option>
            </select>
          </div>
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              IP Address
            </label>
            <input
              type="text"
              value={formData.ip_address}
              onChange={(e) => setFormData((prev: DeviceCreate) => ({ ...prev, ip_address: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              required
            />
          </div>
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Node
            </label>
            <select
              value={formData.node_id}
              onChange={(e) => setFormData((prev: DeviceCreate) => ({ ...prev, node_id: parseInt(e.target.value) }))}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              disabled={!!nodeId}
            >
              {nodes.length === 0 ? (
                <option value="">No nodes available</option>
              ) : (
                nodes.map((node) => (
                  <option key={node.id} value={node.id}>
                    {node.name}
                  </option>
                ))
              )}
            </select>
            {nodes.length === 0 && !nodeId && (
              <p className="mt-1 text-sm text-red-600">
                Please create a node first before adding devices.
              </p>
            )}
          </div>
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              RTSP URL (for cameras)
            </label>
            <input
              type="text"
              value={formData.rtsp_url}
              onChange={(e) => setFormData((prev: DeviceCreate) => ({ ...prev, rtsp_url: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              placeholder="rtsp://camera-ip:554/stream"
            />
          </div>
          
          <div className="mb-4">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={formData.snmp_enabled}
                onChange={(e) => setFormData((prev: DeviceCreate) => ({ ...prev, snmp_enabled: e.target.checked }))}
                className="mr-2"
              />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Enable SNMP Monitoring
              </span>
            </label>
          </div>
          
          {formData.snmp_enabled && (
            <>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  SNMP Community
                </label>
                <input
                  type="text"
                  value={formData.snmp_community}
                  onChange={(e) => setFormData((prev: DeviceCreate) => ({ ...prev, snmp_community: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Monitoring Interval (seconds)
                </label>
                <input
                  type="number"
                  value={formData.monitoring_interval}
                  onChange={(e) => setFormData((prev: DeviceCreate) => ({ ...prev, monitoring_interval: parseInt(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  min="10"
                  max="300"
                />
              </div>
            </>
          )}
          
          <div className="flex justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              disabled={loading}
            >
              {loading ? 'Saving...' : (device ? 'Update' : 'Create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
