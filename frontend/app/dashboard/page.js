'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '../../components/ProtectedRoute';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import StatusBadge from '../../components/StatusBadge';
import api from '../../lib/api';
import { ShoppingCart, Clock, Factory, AlertTriangle, DollarSign, PackageCheck, TrendingUp, Cpu, Activity, CalendarDays, RefreshCw } from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const [stats, setStats] = useState({});
  const [orders, setOrders] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    const [s, o, al] = await Promise.all([
      api.get('/dashboard/stats'),
      api.get('/orders'),
      api.get('/audit-logs')
    ]);

    if (s.success) setStats(s.data);
    if (o.success) setOrders(o.data);
    if (al.success) setAuditLogs(al.data);
  };

  const statCards = [
    { label: 'Total Sales Orders', value: stats.total_orders || 0, icon: ShoppingCart, color: '#6366f1' },
    { label: 'Pending Processing', value: stats.pending_orders || 0, icon: Clock, color: '#f59e0b' },
    { label: 'Running Production', value: stats.running_production || 0, icon: Factory, color: '#06b6d4' },
    { label: 'Low Stock Materials', value: stats.low_stock_materials || 0, icon: AlertTriangle, color: '#f43f5e', alert: stats.low_stock_materials > 0 },
    { label: 'Inventory Valuation', value: `$${(stats.inventory_value || 0).toLocaleString()}`, icon: DollarSign, color: '#10b981' },
    { label: 'Ready for Dispatch', value: stats.orders_ready_for_dispatch || 0, icon: PackageCheck, color: '#34d399' },
    { label: 'Revenue Summary', value: `$${(stats.revenue_summary || 0).toLocaleString()}`, icon: TrendingUp, color: '#8b5cf6' },
    { label: "Today's Production", value: `${stats.todays_production || 0} Units`, icon: Cpu, color: '#ec4899' },
  ];

  return (
    <ProtectedRoute allowedRoles={['All']}>
      <div className="app-container">
        <Navbar searchQuery={searchQuery} setSearchQuery={setSearchQuery} />

        <div className="main-layout">
          <Sidebar />

          <main className="content-area">
            <div className="page-header">
              <div>
                <h1 className="page-title">Dashboard</h1>
                <p className="page-subtitle">Monitor orders, inventory, production and dispatch activity from one workspace.</p>
              </div>

              <div className="page-actions">
                <button className="btn btn-secondary" onClick={fetchDashboardData}><RefreshCw size={15} /> Refresh</button>
                <button className="btn btn-secondary"><CalendarDays size={15} /> Today</button>
                <Link href="/orders" className="btn btn-primary">+ New Sales Order</Link>
              </div>
            </div>

            {/* Stats Cards Grid */}
            <div className="stats-grid">
              {statCards.map((card, idx) => {
                const Icon = card.icon;
                return (
                  <div key={idx} className="glass-panel stat-card" style={{ borderColor: card.alert ? 'rgba(244, 63, 94, 0.4)' : undefined }}>
                    <div className="stat-icon-wrapper" style={{ background: `${card.color}20`, color: card.color }}>
                      <Icon size={24} />
                    </div>
                    <div>
                      <div className="stat-value" style={{ color: card.color }}>{card.value}</div>
                      <div className="stat-label">{card.label}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Content Split: Orders & Audit Trail */}
            <div className="dashboard-grid">
              <div className="glass-panel section-card">
                <div className="section-header">
                  <h3 className="section-title">Recent Sales Orders</h3>
                  <Link href="/orders" className="btn btn-secondary btn-sm">View All</Link>
                </div>

                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Order #</th>
                        <th>Customer</th>
                        <th>Delivery Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.slice(0, 5).map((o) => (
                        <tr key={o.id || o._id}>
                          <td style={{ fontWeight: 600, color: '#4f46e5' }}>{o.order_number}</td>
                          <td>{o.customer_id?.company_name || o.company_name || 'Customer'}</td>
                          <td>{new Date(o.expected_delivery_date).toLocaleDateString()}</td>
                          <td><StatusBadge status={o.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="glass-panel section-card">
                <div className="section-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Activity size={18} color="var(--primary)" />
                    <h3 className="section-title">Live Activity Feed</h3>
                  </div>
                  <Link href="/audit-logs" className="btn btn-secondary btn-sm">View Full Log</Link>
                </div>

                <div className="activity-list">
                  {auditLogs.slice(0, 6).map((log, i) => (
                    <div key={i} className="activity-item">
                      <div>
                        <div className="activity-action">{log.action}</div>
                        <div className="activity-details">{log.details}</div>
                      </div>
                      <div className="activity-meta">
                        <div>{log.user_name || 'User'}</div>
                        <div>{new Date(log.created_at || log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
