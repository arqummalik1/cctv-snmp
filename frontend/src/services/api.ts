import axios from 'axios';
import { Node, Device, Alert, AlertStats, DeviceCreate, DeviceUpdate, NodeCreate, NodeUpdate, StreamStatus } from '../types/index';

// Create axios instance
const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add any auth headers here if needed
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// Node API
export const nodesApi = {
  getAll: async (skip = 0, limit = 100): Promise<Node[]> => {
    const response = await api.get('/nodes', { params: { skip, limit } });
    return response.data;
  },

  getById: async (id: number): Promise<Node> => {
    const response = await api.get(`/nodes/${id}`);
    return response.data;
  },

  create: async (node: NodeCreate): Promise<Node> => {
    const response = await api.post('/nodes', node);
    return response.data;
  },

  update: async (id: number, node: NodeUpdate): Promise<Node> => {
    const response = await api.put(`/nodes/${id}`, node);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/nodes/${id}`);
  },
};

// Device API
export const devicesApi = {
  getAll: async (
    skip = 0,
    limit = 100,
    filters?: {
      node_id?: number;
      device_type?: 'CCTV' | 'SWITCH' | 'NODE';
      status?: 'UP' | 'DOWN' | 'UNKNOWN';
    }
  ): Promise<Device[]> => {
    const params = { skip, limit, ...filters };
    const response = await api.get('/devices', { params });
    return response.data;
  },

  getById: async (id: number): Promise<Device> => {
    const response = await api.get(`/devices/${id}`);
    return response.data;
  },

  create: async (device: DeviceCreate): Promise<Device> => {
    const response = await api.post('/devices', device);
    return response.data;
  },

  update: async (id: number, device: DeviceUpdate): Promise<Device> => {
    const response = await api.put(`/devices/${id}`, device);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/devices/${id}`);
  },

  refresh: async (id: number): Promise<void> => {
    await api.post(`/devices/${id}/refresh`);
  },
};

// Alert API
export const alertsApi = {
  getAll: async (
    skip = 0,
    limit = 100,
    filters?: {
      device_id?: number;
      node_id?: number;
      severity?: 'INFO' | 'WARNING' | 'CRITICAL';
      event_type?: 'UP' | 'DOWN' | 'SNMP_TRAP' | 'STREAM_LOST';
      source?: 'POLLING' | 'TRAP' | 'STREAMING';
    }
  ): Promise<Alert[]> => {
    const params = { skip, limit, ...filters };
    const response = await api.get('/alerts', { params });
    return response.data;
  },

  getById: async (id: number): Promise<Alert> => {
    const response = await api.get(`/alerts/${id}`);
    return response.data;
  },

  getStats: async (): Promise<AlertStats> => {
    const response = await api.get('/alerts/stats/summary');
    return response.data;
  },

  cleanup: async (days = 30): Promise<{ message: string }> => {
    const response = await api.delete('/alerts/cleanup', { params: { days } });
    return response.data;
  },
};

// Streaming API
export const streamingApi = {
  getStreamUrl: (deviceId: number): string => {
    return `/api/streaming/stream/${deviceId}`;
  },

  getSnapshot: async (deviceId: number): Promise<Blob> => {
    const response = await api.get(`/streaming/snapshot/${deviceId}`, {
      responseType: 'blob',
    });
    return response.data;
  },

  getStatus: async (deviceId: number): Promise<StreamStatus> => {
    const response = await api.get(`/streaming/status/${deviceId}`);
    return response.data;
  },

  testConnection: async (rtspUrl: string): Promise<StreamStatus> => {
    const response = await api.get('/streaming/test-connection', {
      params: { rtsp_url: rtspUrl },
    });
    return response.data;
  },
};

// Health API
export const healthApi = {
  check: async (): Promise<{ status: string; service: string }> => {
    const response = await api.get('/health');
    return response.data;
  },
};

export default api;
