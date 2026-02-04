import React, { createContext, useContext, useState, useEffect } from 'react';
import { Alert, NotificationContextType } from '../types/index';
import toast from 'react-hot-toast';

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<Alert[]>([]);

  useEffect(() => {
    // Simulate real-time notifications (replace with WebSocket later)
    const interval = setInterval(() => {
      // This would be replaced with actual WebSocket connection
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const addNotification = (alert: Alert) => {
    setNotifications(prev => [alert, ...prev].slice(0, 50)); // Keep only last 50
    
    // Show toast notification
    // const severityColors = {
    //   INFO: 'bg-blue-500',
    //   WARNING: 'bg-yellow-500',
    //   CRITICAL: 'bg-red-500',
    // };

    const toastMessage = (
      <div>
        <p className="font-semibold">{alert.device_name}</p>
        <p className="text-sm">{alert.message}</p>
      </div>
    );

    if (alert.severity === 'CRITICAL') {
      toast.error(toastMessage, { duration: 8000 });
    } else if (alert.severity === 'WARNING') {
      toast(toastMessage, { 
        duration: 6000,
        icon: '⚠️',
      });
    } else {
      toast.success(toastMessage, { duration: 4000 });
    }
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  return (
    <NotificationContext.Provider value={{ notifications, addNotification, clearNotifications }}>
      {children}
    </NotificationContext.Provider>
  );
};
