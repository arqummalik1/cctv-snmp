// Global event system for real-time updates across components

type EventCallback = (data?: any) => void;

class EventEmitter {
  private events: { [key: string]: EventCallback[] } = {};

  on(event: string, callback: EventCallback) {
    if (!this.events[event]) {
      this.events[event] = [];
    }
    this.events[event].push(callback);
  }

  off(event: string, callback: EventCallback) {
    if (!this.events[event]) return;
    this.events[event] = this.events[event].filter(cb => cb !== callback);
  }

  emit(event: string, data?: any) {
    if (!this.events[event]) return;
    this.events[event].forEach(callback => callback(data));
  }
}

export const appEvents = new EventEmitter();

// Specific event types
export const EVENTS = {
  NODE_CREATED: 'node_created',
  NODE_UPDATED: 'node_updated',
  NODE_DELETED: 'node_deleted',
  DEVICE_CREATED: 'device_created',
  DEVICE_UPDATED: 'device_updated',
  DEVICE_DELETED: 'device_deleted',
  REFRESH_NODES: 'refresh_nodes',
  REFRESH_DEVICES: 'refresh_devices',
  REFRESH_ALL: 'refresh_all'
};
