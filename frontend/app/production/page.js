'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '../../components/ProtectedRoute';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import Modal from '../../components/Modal';
import api from '../../lib/api';
import { ChevronRight } from 'lucide-react';

const STAGES = ['Planned', 'Material Issued', 'Manufacturing', 'Assembly', 'Packaging', 'Completed'];

export default function ProductionPage() {
  const [plans, setPlans] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [isLogOpen, setIsLogOpen] = useState(false);

  const [logData, setLogData] = useState({
    produced_quantity: 50,
    rejected_quantity: 1,
    machine_used: 'CNC Bending #1',
    operator: 'John Oper',
    production_time_hours: 4.0
  });

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    const res = await api.get('/production/plans');
    if (res.success) setPlans(res.data);
  };

  const handleAdvanceStage = async (id, stage) => {
    await api.put(`/production/plans/${id}/stage`, { stage });
    fetchPlans();
  };

  const handleLogSubmit = async (e) => {
    e.preventDefault();
    if (selectedPlan) {
      await api.post(`/production/plans/${selectedPlan.id || selectedPlan._id}/logs`, logData);
      setIsLogOpen(false);
      fetchPlans();
    }
  };

  return (
    <ProtectedRoute allowedRoles={['Production Manager']}>
      <div className="app-container">
        <Navbar />

        <div className="main-layout">
          <Sidebar />

          <main className="content-area">
            <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h1 style={{ fontSize: '1.6rem', fontWeight: 700 }}>Production Planning & Manufacturing Stage Stepper</h1>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Track production plans through stages: Planned ➔ Material Issued ➔ Manufacturing ➔ Assembly ➔ Packaging ➔ Completed</p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {plans.map((p) => {
                const planId = p.id || p._id;
                const currentStageIndex = STAGES.indexOf(p.stage);

                return (
                  <div key={planId} className="glass-panel" style={{ padding: '1.25rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                      <div>
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#a5b4fc' }}>{p.production_order_number}</span>
                        <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>{p.product_id?.product_name || 'Finished Product'}</h3>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          Order: {p.sales_order_id?.order_number || 'ORD-001'} | Target Qty: <strong>{p.quantity} Pcs</strong> | Machine: {p.machine} | Shift: {p.shift}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        {currentStageIndex < STAGES.length - 1 && (
                          <button className="btn btn-primary btn-sm" onClick={() => handleAdvanceStage(planId, STAGES[currentStageIndex + 1])}>
                            Advance to {STAGES[currentStageIndex + 1]} <ChevronRight size={14} />
                          </button>
                        )}

                        <button className="btn btn-secondary btn-sm" onClick={() => { setSelectedPlan(p); setIsLogOpen(true); }}>
                          + Log Execution
                        </button>
                      </div>
                    </div>

                    {/* Stage Stepper Progress Bar */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1rem', padding: '0.75rem', background: 'rgba(15, 23, 42, 0.5)', borderRadius: 10 }}>
                      {STAGES.map((stg, i) => {
                        const isDone = i <= currentStageIndex;
                        const isCurrent = i === currentStageIndex;

                        return (
                          <React.Fragment key={stg}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flex: 1 }}>
                              <div style={{
                                width: 24,
                                height: 24,
                                borderRadius: '50%',
                                background: isCurrent ? '#6366f1' : isDone ? '#10b981' : 'rgba(255,255,255,0.1)',
                                color: '#fff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.75rem',
                                fontWeight: 700
                              }}>
                                {isDone ? '✓' : i + 1}
                              </div>
                              <span style={{ fontSize: '0.8rem', fontWeight: isCurrent ? 700 : 400, color: isCurrent ? '#a5b4fc' : isDone ? '#34d399' : 'var(--text-muted)' }}>
                                {stg}
                              </span>
                            </div>
                            {i < STAGES.length - 1 && (
                              <div style={{ height: 2, flex: 0.5, background: i < currentStageIndex ? '#10b981' : 'rgba(255,255,255,0.1)' }} />
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Log Execution Modal */}
            <Modal isOpen={isLogOpen} onClose={() => setIsLogOpen(false)} title={`Log Execution Metrics: ${selectedPlan?.production_order_number}`}>
              <form onSubmit={handleLogSubmit}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Produced Quantity *</label>
                    <input type="number" className="form-input" required value={logData.produced_quantity} onChange={(e) => setLogData({...logData, produced_quantity: Number(e.target.value)})} />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Rejected Quantity</label>
                    <input type="number" className="form-input" value={logData.rejected_quantity} onChange={(e) => setLogData({...logData, rejected_quantity: Number(e.target.value)})} />
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Machine Used *</label>
                    <input type="text" className="form-input" required value={logData.machine_used} onChange={(e) => setLogData({...logData, machine_used: e.target.value})} />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Operator Name *</label>
                    <input type="text" className="form-input" required value={logData.operator} onChange={(e) => setLogData({...logData, operator: e.target.value})} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Production Time (Hours) *</label>
                  <input type="number" step="0.5" className="form-input" required value={logData.production_time_hours} onChange={(e) => setLogData({...logData, production_time_hours: Number(e.target.value)})} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setIsLogOpen(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Save Execution Log</button>
                </div>
              </form>
            </Modal>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
