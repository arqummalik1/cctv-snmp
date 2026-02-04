import React, { useState, useEffect } from 'react';
import { Save, RotateCcw } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

interface SystemSettings {
  monitoring_interval: number;
  snmp_polling_enabled: boolean;
  trap_listener_enabled: boolean;
  stream_proxy_enabled: boolean;
  log_level: string;
  max_alerts_retention: number;
}

export const Settings: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const [settings, setSettings] = useState<SystemSettings>({
    monitoring_interval: 30,
    snmp_polling_enabled: true,
    trap_listener_enabled: true,
    stream_proxy_enabled: true,
    log_level: 'INFO',
    max_alerts_retention: 30
  });
  const [loading, setLoading] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      // In a real implementation, this would fetch from the API
      // const response = await settingsApi.getSettings();
      // setSettings(response.data);
      
      // For now, use default values
      setSettings({
        monitoring_interval: 30,
        snmp_polling_enabled: true,
        trap_listener_enabled: true,
        stream_proxy_enabled: true,
        log_level: 'INFO',
        max_alerts_retention: 30
      });
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  const handleSaveSettings = async () => {
    setLoading(true);
    setSaveStatus('saving');
    
    try {
      // In a real implementation, this would save to the API
      // await settingsApi.updateSettings(settings);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch (error) {
      console.error('Failed to save settings:', error);
      setSaveStatus('error');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } finally {
      setLoading(false);
    }
  };

  const handleResetSettings = () => {
    if (window.confirm('Are you sure you want to reset all settings to defaults?')) {
      setSettings({
        monitoring_interval: 30,
        snmp_polling_enabled: true,
        trap_listener_enabled: true,
        stream_proxy_enabled: true,
        log_level: 'INFO',
        max_alerts_retention: 30
      });
    }
  };

  const handleSettingChange = (key: keyof SystemSettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Settings
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Configure system preferences and monitoring parameters
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <button
            onClick={handleResetSettings}
            className="btn-secondary"
            disabled={loading}
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset to Defaults
          </button>
          <button
            onClick={handleSaveSettings}
            className="btn-primary"
            disabled={loading}
          >
            <Save className="h-4 w-4 mr-2" />
            {loading ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>

      {/* Save Status Indicator */}
      {saveStatus !== 'idle' && (
        <div className={`p-4 rounded-lg ${
          saveStatus === 'saved' ? 'bg-success-100 text-success-800 dark:bg-success-900 dark:text-success-200' :
          saveStatus === 'error' ? 'bg-danger-100 text-danger-800 dark:bg-danger-900 dark:text-danger-200' :
          'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
        }`}>
          {saveStatus === 'saved' ? 'Settings saved successfully!' :
           saveStatus === 'error' ? 'Failed to save settings' :
           'Saving settings...'}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monitoring Settings */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              Monitoring Settings
            </h3>
          </div>
          <div className="card-body space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Polling Interval (seconds)
              </label>
              <input
                type="number"
                min="5"
                max="300"
                value={settings.monitoring_interval}
                onChange={(e) => handleSettingChange('monitoring_interval', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                How often to check device status (5-300 seconds)
              </p>
            </div>

            <div>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={settings.snmp_polling_enabled}
                  onChange={(e) => handleSettingChange('snmp_polling_enabled', e.target.checked)}
                  className="mr-2"
                />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Enable SNMP Polling
                </span>
              </label>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 ml-6">
                Automatically poll devices for SNMP status
              </p>
            </div>

            <div>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={settings.trap_listener_enabled}
                  onChange={(e) => handleSettingChange('trap_listener_enabled', e.target.checked)}
                  className="mr-2"
                />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Enable SNMP Trap Listener
                </span>
              </label>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 ml-6">
                Listen for SNMP trap messages on port 162
              </p>
            </div>

            <div>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={settings.stream_proxy_enabled}
                  onChange={(e) => handleSettingChange('stream_proxy_enabled', e.target.checked)}
                  className="mr-2"
                />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Enable RTSP Stream Proxy
                </span>
              </label>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 ml-6">
                Proxy RTSP video streams for web viewing
              </p>
            </div>
          </div>
        </div>

        {/* System Settings */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              System Settings
            </h3>
          </div>
          <div className="card-body space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Log Level
              </label>
              <select
                value={settings.log_level}
                onChange={(e) => handleSettingChange('log_level', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="DEBUG">DEBUG</option>
                <option value="INFO">INFO</option>
                <option value="WARNING">WARNING</option>
                <option value="ERROR">ERROR</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Minimum log level to record
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Alert Retention (days)
              </label>
              <input
                type="number"
                min="1"
                max="365"
                value={settings.max_alerts_retention}
                onChange={(e) => handleSettingChange('max_alerts_retention', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                How long to keep alert history (1-365 days)
              </p>
            </div>
          </div>
        </div>

        {/* UI Settings */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              User Interface
            </h3>
          </div>
          <div className="card-body space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Theme
              </label>
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => theme === 'light' && toggleTheme()}
                  className={`px-4 py-2 rounded-md border-2 ${
                    theme === 'light'
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  Light
                </button>
                <button
                  onClick={() => theme === 'dark' && toggleTheme()}
                  className={`px-4 py-2 rounded-md border-2 ${
                    theme === 'dark'
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  Dark
                </button>
              </div>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Choose your preferred color scheme
              </p>
            </div>
          </div>
        </div>

        {/* System Information */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              System Information
            </h3>
          </div>
          <div className="card-body">
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Version
                </span>
                <span className="text-sm text-gray-900 dark:text-white">
                  1.0.0
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Build
                </span>
                <span className="text-sm text-gray-900 dark:text-white">
                  2024.01.30
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Database
                </span>
                <span className="text-sm text-gray-900 dark:text-white">
                  SQLite
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Python Version
                </span>
                <span className="text-sm text-gray-900 dark:text-white">
                  3.9+
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  License
                </span>
                <span className="text-sm text-gray-900 dark:text-white">
                  MIT
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
