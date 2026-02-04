import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Node, NodeFormData } from '../types/index';
import { nodesApi } from '../services/api';
import { appEvents, EVENTS } from '../utils/events';
import toast from 'react-hot-toast';

interface NodeModalProps {
  node?: Node | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export const NodeModal: React.FC<NodeModalProps> = ({ node, onClose, onSuccess }) => {
  const [formData, setFormData] = useState<NodeFormData>({
    name: node?.name || '',
    location_description: node?.location_description || ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      if (node) {
        await nodesApi.update(node.id, formData);
        toast.success('Node updated successfully');
        appEvents.emit(EVENTS.NODE_UPDATED, { ...node, ...formData });
      } else {
        const newNode = await nodesApi.create(formData);
        toast.success(`Node "${newNode.name}" created successfully!`);
        appEvents.emit(EVENTS.NODE_CREATED, newNode);
        
        // Show additional notification
        setTimeout(() => {
          toast.success('Node ready! You can now add cameras to it.', {
            duration: 4000,
            icon: '🏗️',
          });
        }, 1000);
      }
      
      appEvents.emit(EVENTS.REFRESH_ALL);
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('Failed to save node:', error);
      toast.error('Failed to save node');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {node ? 'Edit Node' : 'Create Node'}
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
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              required
            />
          </div>
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Location Description
            </label>
            <textarea
              value={formData.location_description}
              onChange={(e) => setFormData(prev => ({ ...prev, location_description: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              rows={3}
            />
          </div>
          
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
              {loading ? 'Saving...' : (node ? 'Update' : 'Create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
