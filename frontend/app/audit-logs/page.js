'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '../../components/ProtectedRoute';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import api from '../../lib/api';

export default function AuditLogsPage() {
  const [auditLogs, setAuditLogs] = useState([]);

  useEffect(() => {
    fetchAuditLogs();
  }, []);

  const fetchAuditLogs = async () => {
    const res = await api.get('/audit-logs');
    if (res.success) setAuditLogs(res.data);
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
                <h1 style={{ fontSize: '1.6rem', fontWeight: 700 }}>Activity Audit Trail Logs</h1>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Complete activity logging of user authentications, order approvals, inventory changes, and dispatches</p>
              </div>
            </div>

            <div className="glass-panel">
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Timestamp</th>
                      <th>User</th>
                      <th>Action</th>
                      <th>Details</th>
                      <th>IP Address</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((log, idx) => (
                      <tr key={idx}>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(log.created_at || log.createdAt).toLocaleString()}</td>
                        <td style={{ fontWeight: 600, color: '#f8fafc' }}>{log.user_name || 'System User'}</td>
                        <td>
                          <span style={{ fontWeight: 700, color: '#a5b4fc', fontSize: '0.8rem', background: 'rgba(99, 102, 241, 0.15)', padding: '0.2rem 0.5rem', borderRadius: 4 }}>
                            {log.action}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.85rem' }}>{log.details}</td>
                        <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{log.ip_address || '127.0.0.1'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
