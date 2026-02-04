import React, { useState, useEffect } from 'react';
import { Camera, Server, AlertTriangle, TrendingUp, Activity } from 'lucide-react';
import { DashboardStats, Alert } from '../types/index';
import { nodesApi, devicesApi, alertsApi } from '../services/api';
import { appEvents, EVENTS } from '../utils/events';

export const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>({
    total_nodes: 0,
    total_cameras: 0,
    cameras_up: 0,
    cameras_down: 0,
    active_alerts: 0,
  });
  const [recentAlerts, setRecentAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch nodes
        const nodes = await nodesApi.getAll();
        const totalNodes = nodes.length;

        // Fetch devices
        const devices = await devicesApi.getAll();
        const cameras = devices.filter((d: any) => d.device_type === 'CCTV');
        const camerasUp = cameras.filter((d: any) => d.status === 'UP').length;
        const camerasDown = cameras.filter((d: any) => d.status === 'DOWN').length;

        // Fetch alerts
        const [alerts, alertStats] = await Promise.all([
          alertsApi.getAll(0, 10),
          alertsApi.getStats()
        ]);

        setStats({
          total_nodes: totalNodes,
          total_cameras: cameras.length,
          cameras_up: camerasUp,
          cameras_down: camerasDown,
          active_alerts: alertStats.critical_alerts + alertStats.warning_alerts,
        });

        setRecentAlerts(alerts);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    
    // Set up polling for real-time updates
    const interval = setInterval(fetchData, 10000); // Update every 10 seconds
    
    // Set up event listeners for instant updates
    appEvents.on(EVENTS.REFRESH_ALL, fetchData);
    appEvents.on(EVENTS.NODE_CREATED, fetchData);
    appEvents.on(EVENTS.NODE_UPDATED, fetchData);
    appEvents.on(EVENTS.NODE_DELETED, fetchData);
    appEvents.on(EVENTS.DEVICE_CREATED, fetchData);
    appEvents.on(EVENTS.DEVICE_UPDATED, fetchData);
    appEvents.on(EVENTS.DEVICE_DELETED, fetchData);
    
    return () => {
      clearInterval(interval);
      appEvents.off(EVENTS.REFRESH_ALL, fetchData);
      appEvents.off(EVENTS.NODE_CREATED, fetchData);
      appEvents.off(EVENTS.NODE_UPDATED, fetchData);
      appEvents.off(EVENTS.NODE_DELETED, fetchData);
      appEvents.off(EVENTS.DEVICE_CREATED, fetchData);
      appEvents.off(EVENTS.DEVICE_UPDATED, fetchData);
      appEvents.off(EVENTS.DEVICE_DELETED, fetchData);
    };
  }, []);

  const statCards = [
    {
      title: 'Total Nodes',
      value: stats.total_nodes,
      icon: Server,
      color: 'bg-blue-500',
      change: '+2 from last week',
    },
    {
      title: 'Total Cameras',
      value: stats.total_cameras,
      icon: Camera,
      color: 'bg-green-500',
      change: '+5 from last week',
    },
    {
      title: 'Cameras Online',
      value: stats.cameras_up,
      icon: TrendingUp,
      color: 'bg-emerald-500',
      change: `${Math.round((stats.cameras_up / Math.max(stats.total_cameras, 1)) * 100)}% uptime`,
    },
    {
      title: 'Active Alerts',
      value: stats.active_alerts,
      icon: AlertTriangle,
      color: 'bg-red-500',
      change: 'Requires attention',
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Overview of your railway monitoring system
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.title} className="card">
              <div className="card-body">
                <div className="flex items-center">
                  <div className={`p-3 rounded-lg ${stat.color}`}>
                    <Icon className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-4 flex-1">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                      {stat.title}
                    </p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {stat.value}
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {stat.change}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              Recent Alerts
            </h3>
          </div>
          <div className="card-body">
            <div className="space-y-4">
              {recentAlerts.length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400 text-center py-4">
                  No recent alerts
                </p>
              ) : (
                recentAlerts.slice(0, 5).map((alert) => (
                  <div key={alert.id} className="flex items-start space-x-3">
                    <div className={`flex-shrink-0 w-2 h-2 rounded-full mt-2 ${
                      alert.severity === 'CRITICAL' ? 'bg-danger-500' :
                      alert.severity === 'WARNING' ? 'bg-warning-500' :
                      'bg-success-500'
                    }`}></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {alert.device_name}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {alert.message}
                      </p>
                      <p className="text-xs text-gray-400 dark:text-gray-500">
                        {new Date(alert.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* System Status */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              System Status
            </h3>
          </div>
          <div className="card-body">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Activity className="h-5 w-5 text-success-500 mr-2" />
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    Monitoring Engine
                  </span>
                </div>
                <span className="status-up">Running</span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Activity className="h-5 w-5 text-success-500 mr-2" />
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    SNMP Trap Listener
                  </span>
                </div>
                <span className="status-up">Active</span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Activity className="h-5 w-5 text-success-500 mr-2" />
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    RTSP Streaming
                  </span>
                </div>
                <span className="status-up">Ready</span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Activity className="h-5 w-5 text-success-500 mr-2" />
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    Database
                  </span>
                </div>
                <span className="status-up">Connected</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
