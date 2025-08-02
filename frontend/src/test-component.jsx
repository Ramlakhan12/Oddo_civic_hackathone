import React from 'react';
import ReactDOM from 'react-dom/client';
import CivicTrack from './components/CivicTrack.jsx';

// Simple test to verify the component can be imported
console.log('CivicTrack component imported successfully');

// Mock the API services for testing
jest.mock('./services/api', () => ({
  issuesApi: {
    getAll: jest.fn().mockResolvedValue({ data: [] }),
    create: jest.fn().mockResolvedValue({ data: {} })
  },
  authApi: {
    login: jest.fn(),
    register: jest.fn(),
    getProfile: jest.fn()
  },
  adminApi: {
    getStats: jest.fn(),
    getFlags: jest.fn(),
    resolveFlag: jest.fn()
  }
}));

export default CivicTrack; 