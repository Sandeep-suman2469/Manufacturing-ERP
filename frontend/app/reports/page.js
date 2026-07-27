'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '../../components/ProtectedRoute';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import api from '../../lib/api';
import { Download } from 'lucide-react';

export default function ReportsPage() {
  const [reportType, setReportType] = useState('sales');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchReport(reportType);
  }, [reportType]);

  const fetchReport = async (type) => {
    setLoading(true);
    const res = await api.get(`/dashboard/reports/${type}`);
    if (res.success) {
      setReportData(res);
    }
    setLoading(false);
  };

  return (
    <ProtectedRoute allowedRoles={['All']}>
      <div className="app-container">
        <Navbar />

        <div className="main-layout">
          <Sidebar />

          <main className="content-area">
            <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h1 style={{ fontSize: '1.6rem', fontWeight: 700 }}>Manufacturing Reports & Analytics</h1>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Generate business reports across Sales, Inventory, Production, Material Consumption, and Dispatches</p>
              </div>
            </div>

            {/* Report Selection Tabs */}
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
              {[
                { id: 'sales', name: 'Sales Report' },
                { id: 'inventory', name: 'Inventory Report' },
                { id: 'production', name: 'Production Report' },
                { id: 'material-consumption', name: 'Material Consumption' },
                { id: 'dispatch', name: 'Dispatch Report' },
                { id: 'low-stock', name: 'Low Stock Report' }
              ].map(t => (
                <button
                  key={t.id}
                  className={`btn ${reportType === t.id ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setReportType(t.id)}
                >
                  {t.name}
                </button>
              ))}
            </div>

            <div className="glass-panel" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>{reportData?.report_type || 'Report'}</h3>
                <button className="btn btn-secondary btn-sm" onClick={() => alert('Exporting report...')}>
                  <Download size={14} /> Export Report
                </button>
              </div>

              {loading ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading report data...</div>
              ) : (
                <pre style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '1rem', borderRadius: 8, fontSize: '0.85rem', color: '#a5b4fc', overflowX: 'auto' }}>
                  {JSON.stringify(reportData?.data, null, 2)}
                </pre>
              )}
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
