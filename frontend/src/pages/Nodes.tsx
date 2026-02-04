import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, FolderTree, Camera } from 'lucide-react';
import { Node } from '../types/index';
import { nodesApi } from '../services/api';
import { NodeModal } from '../components/NodeModal';
import { DeviceModal } from '../components/DeviceModal';
import { appEvents, EVENTS } from '../utils/events';

export const Nodes: React.FC = () => {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeviceModalOpen, setIsDeviceModalOpen] = useState(false);
  const [selectedNodeForDevice, setSelectedNodeForDevice] = useState<Node | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedNodes, setExpandedNodes] = useState<Set<number>>(new Set());

  useEffect(() => {
    fetchNodes();
    
    // Set up event listeners for instant updates
    const handleRefresh = () => {
      fetchNodes();
      // Refresh expanded nodes
      expandedNodes.forEach(nodeId => fetchNodeWithDevices(nodeId));
    };
    
    appEvents.on(EVENTS.REFRESH_ALL, handleRefresh);
    appEvents.on(EVENTS.REFRESH_NODES, handleRefresh);
    appEvents.on(EVENTS.NODE_CREATED, handleRefresh);
    appEvents.on(EVENTS.NODE_UPDATED, handleRefresh);
    appEvents.on(EVENTS.NODE_DELETED, handleRefresh);
    appEvents.on(EVENTS.DEVICE_CREATED, handleRefresh);
    appEvents.on(EVENTS.DEVICE_UPDATED, handleRefresh);
    appEvents.on(EVENTS.DEVICE_DELETED, handleRefresh);
    
    return () => {
      appEvents.off(EVENTS.REFRESH_ALL, handleRefresh);
      appEvents.off(EVENTS.REFRESH_NODES, handleRefresh);
      appEvents.off(EVENTS.NODE_CREATED, handleRefresh);
      appEvents.off(EVENTS.NODE_UPDATED, handleRefresh);
      appEvents.off(EVENTS.NODE_DELETED, handleRefresh);
      appEvents.off(EVENTS.DEVICE_CREATED, handleRefresh);
      appEvents.off(EVENTS.DEVICE_UPDATED, handleRefresh);
      appEvents.off(EVENTS.DEVICE_DELETED, handleRefresh);
    };
  }, []);

  const fetchNodes = async () => {
    try {
      const nodesData = await nodesApi.getAll();
      setNodes(nodesData);
    } catch (error) {
      console.error('Failed to fetch nodes:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchNodeWithDevices = async (nodeId: number) => {
    try {
      const nodeData = await nodesApi.getById(nodeId);
      setSelectedNode(nodeData);
    } catch (error) {
      console.error('Failed to fetch node details:', error);
    }
  };

  const toggleNodeExpansion = async (nodeId: number) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId);
    } else {
      newExpanded.add(nodeId);
      await fetchNodeWithDevices(nodeId);
    }
    setExpandedNodes(newExpanded);
  };

  const handleCreateNode = () => {
    setSelectedNode(null);
    setIsModalOpen(true);
  };

  const handleAddCameraToNode = (node: Node) => {
    setSelectedNodeForDevice(node);
    setIsDeviceModalOpen(true);
  };

  const handleEditNode = (node: Node) => {
    setSelectedNode(node);
    setIsModalOpen(true);
  };

  const handleDeleteNode = async (nodeId: number) => {
    if (window.confirm('Are you sure you want to delete this node and all its devices?')) {
      try {
        await nodesApi.delete(nodeId);
        fetchNodes();
      } catch (error) {
        console.error('Failed to delete node:', error);
      }
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedNode(null);
    fetchNodes();
  };

  const handleDeviceModalClose = () => {
    setIsDeviceModalOpen(false);
    setSelectedNodeForDevice(null);
    // Refresh the node that was updated
    if (expandedNodes.size > 0) {
      expandedNodes.forEach(nodeId => fetchNodeWithDevices(nodeId));
    }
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
            Nodes
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage railway areas and their devices
          </p>
        </div>
        <button
          onClick={handleCreateNode}
          className="btn-primary"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Node
        </button>
      </div>

      <div className="card">
        <div className="card-body">
          {nodes.length === 0 ? (
            <div className="text-center py-12">
              <FolderTree className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">
                No nodes
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Get started by creating your first node.
              </p>
              <div className="mt-6">
                <button
                  onClick={handleCreateNode}
                  className="btn-primary"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Node
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {nodes.map((node) => (
                <div key={node.id} className="border border-gray-200 dark:border-gray-700 rounded-lg">
                  <div className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <button
                          onClick={() => toggleNodeExpansion(node.id)}
                          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                        >
                          <FolderTree className="h-5 w-5 text-gray-500 dark:text-gray-400" />
                        </button>
                        <div>
                          <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                            {node.name}
                          </h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {node.location_description}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          {node.device_count} devices
                        </span>
                        <button
                          onClick={() => handleAddCameraToNode(node)}
                          className="p-1 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
                          title="Add Camera to Node"
                        >
                          <Camera className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleEditNode(node)}
                          className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteNode(node.id)}
                          className="p-1 text-gray-400 hover:text-red-600 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {expandedNodes.has(node.id) && selectedNode?.id === node.id && (
                      <div className="mt-4 pl-8 border-t border-gray-200 dark:border-gray-700 pt-4">
                        <div className="space-y-2">
                          {selectedNode.devices?.map((device) => (
                            <div key={device.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded">
                              <div className="flex items-center space-x-3">
                                <Camera className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                                <div>
                                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                                    {device.name}
                                  </p>
                                  <p className="text-xs text-gray-500 dark:text-gray-400">
                                    {device.ip_address} • {device.device_type}
                                  </p>
                                </div>
                              </div>
                              <span className={`status-indicator ${getStatusColor(device.status)}`}>
                                {device.status}
                              </span>
                            </div>
                          ))}
                          {(!selectedNode.devices || selectedNode.devices.length === 0) && (
                            <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
                              No devices in this node
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {isModalOpen && (
        <NodeModal
          node={selectedNode}
          onClose={handleModalClose}
          onSuccess={() => fetchNodes()}
        />
      )}

      {isDeviceModalOpen && (
        <DeviceModal
          device={null}
          nodeId={selectedNodeForDevice?.id}
          onClose={handleDeviceModalClose}
          onSuccess={handleDeviceModalClose}
        />
      )}
    </div>
  );
};
