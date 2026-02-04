// API Response Types
export interface Node {
  id: number;
  name: string;
  location_description?: string;
  created_at: string;
  device_count?: number;
  devices?: Device[];
}

export interface Device {
  id: number;
  name: string;
  device_type: 'CCTV' | 'SWITCH' | 'NODE';
  node_id: number;
  ip_address: string;
  rtsp_url?: string;
  snmp_enabled: boolean;
  snmp_version: 'v1' | 'v2c';
  snmp_community: string;
  monitoring_interval: number;
  status: 'UP' | 'DOWN' | 'UNKNOWN';
  last_checked?: string;
  created_at: string;
  node_name?: string;
}

export interface Alert {
  id: number;
  device_id: number;
  node_id: number;
  event_type: 'UP' | 'DOWN' | 'SNMP_TRAP' | 'STREAM_LOST';
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  source: 'POLLING' | 'TRAP' | 'STREAMING';
  timestamp: string;
  message: string;
  device_name?: string;
  node_name?: string;
}

export interface AlertStats {
  total_alerts: number;
  critical_alerts: number;
  warning_alerts: number;
  info_alerts: number;
  recent_alerts: number;
}

export interface StreamStatus {
  status: 'online' | 'unreachable' | 'no_frame' | 'no_url' | 'error';
  message: string;
}

// Form Types
export interface NodeFormData {
  name: string;
  location_description?: string;
}

export interface DeviceFormData {
  name: string;
  device_type: 'CCTV' | 'SWITCH' | 'NODE';
  node_id: number;
  ip_address: string;
  rtsp_url?: string;
  snmp_enabled?: boolean;
  snmp_community?: string;
  monitoring_interval?: number;
}

export interface NodeCreate {
  name: string;
  location_description?: string;
}

export interface NodeUpdate {
  name?: string;
  location_description?: string;
}

export interface DeviceCreate {
  name: string;
  device_type: 'CCTV' | 'SWITCH' | 'NODE';
  node_id: number;
  ip_address: string;
  rtsp_url?: string;
  snmp_enabled?: boolean;
  snmp_version?: 'v1' | 'v2c';
  snmp_community?: string;
  monitoring_interval?: number;
}

export interface DeviceUpdate {
  name?: string;
  device_type?: 'CCTV' | 'SWITCH' | 'NODE';
  node_id?: number;
  ip_address?: string;
  rtsp_url?: string;
  snmp_enabled?: boolean;
  snmp_version?: 'v1' | 'v2c';
  snmp_community?: string;
  monitoring_interval?: number;
}

// UI State Types
export interface DashboardStats {
  total_nodes: number;
  total_cameras: number;
  cameras_up: number;
  cameras_down: number;
  active_alerts: number;
}

export interface ThemeContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export interface NotificationContextType {
  notifications: Alert[];
  addNotification: (alert: Alert) => void;
  clearNotifications: () => void;
}

// Filter Types
export interface DeviceFilters {
  node_id?: number;
  device_type?: 'CCTV' | 'SWITCH' | 'NODE';
  status?: 'UP' | 'DOWN' | 'UNKNOWN';
}

export interface AlertFilters {
  device_id?: number;
  node_id?: number;
  severity?: 'INFO' | 'WARNING' | 'CRITICAL';
  event_type?: 'UP' | 'DOWN' | 'SNMP_TRAP' | 'STREAM_LOST';
  source?: 'POLLING' | 'TRAP' | 'STREAMING';
}
