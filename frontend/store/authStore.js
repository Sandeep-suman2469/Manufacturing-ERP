'use client';

import { create } from 'zustand';
import api from '../lib/api';

export const DEMO_ROLES = [
  { role: 'Admin', name: 'System Admin', email: 'admin@manufacturing.com', desc: 'Full System Access across all modules' },
  { role: 'Sales Executive', name: 'Sarah Sales', email: 'sales@manufacturing.com', desc: 'Customer Management, Order Creation & Approvals' },
  { role: 'Inventory Manager', name: 'Ian Inventory', email: 'inventory@manufacturing.com', desc: 'Products, Raw Materials, Stock Adjustments' },
  { role: 'Production Manager', name: 'Peter Production', email: 'production@manufacturing.com', desc: 'Production Planning, Stage Stepper, Execution Logs' },
  { role: 'Quality Inspector', name: 'Quincy Quality', email: 'qc@manufacturing.com', desc: 'Quality Control Lot Inspections & Approval' },
  { role: 'Dispatch Manager', name: 'David Dispatch', email: 'dispatch@manufacturing.com', desc: 'Shipment Planning, Invoicing & Delivery' }
];

export const useAuthStore = create((set, get) => ({
  user: null,
  loading: true,
  initialized: false,
  DEMO_ROLES,

  checkUser: async () => {
    if (get().initialized) return;

    set({ loading: true });
    const token = typeof window !== 'undefined'
      ? localStorage.getItem('erp_token')
      : null;

    if (!token) {
      set({ user: null, loading: false, initialized: true });
      return;
    }

    try {
      const res = await api.get('/auth/me');
      if (res.success && res.data) {
        set({ user: res.data, loading: false, initialized: true });
      } else {
        localStorage.removeItem('erp_token');
        set({ user: null, loading: false, initialized: true });
      }
    } catch {
      localStorage.removeItem('erp_token');
      set({ user: null, loading: false, initialized: true });
    }
  },

  login: async (email, password) => {
    set({ loading: true });

    try {
      const res = await api.post('/auth/login', {
        email,
        password: password || 'password123'
      });

      if (res.success && res.data?.accessToken) {
        localStorage.setItem('erp_token', res.data.accessToken);
        set({
          user: res.data.user,
          loading: false,
          initialized: true
        });
        return { success: true, user: res.data.user };
      }

      set({ loading: false });
      return { success: false, message: res.message || 'Login failed' };
    } catch (error) {
      set({ loading: false });
      return {
        success: false,
        message: error?.message || 'Login failed'
      };
    }
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      localStorage.removeItem('erp_token');
      set({ user: null, loading: false, initialized: true });
      window.location.assign('/login');
    }
  },

  setUser: (user) => set({ user }),
  resetAuth: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('erp_token');
    }
    set({ user: null, loading: false, initialized: true });
  }
}));
