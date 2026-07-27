'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '../../components/ProtectedRoute';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import api from '../../lib/api';
import { ShieldCheck } from 'lucide-react';

export default function QCPage() {
  const [inspections, setInspections] = useState([]);
  const [plans, setPlans] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    production_plan_id: '',
    inspected_quantity: 50,
    visual_inspection: 'Passed',
    dimensions_check: 'Passed',
    weight_check: 'Passed',
    finish_check: 'Passed',
    status: 'Passed',
    remarks: 'Passed visual and dimension specs'
  });

  useEffect(() => {
    fetchQCData();
  }, []);

  const fetchQCData = async () => {
    const [qc, p] = await Promise.all([
      api.get('/qc/inspections'),
      api.get('/production/plans')
    ]);
    if (qc.success) setInspections(qc.data);
    if (p.success) {
      setPlans(p.data);
      if (p.data.length > 0) {
        setFormData(f => ({ ...f, production_plan_id: p.data[0].id || p.data[0]._id }));
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await api.post('/qc/inspections', formData);
    if (res.message) alert(res.message);
    setIsModalOpen(false);
    fetchQCData();
  };

  return (
    <ProtectedRoute allowedRoles={['Quality Inspector']}>
      <div className="app-container">
        <Navbar />

        <div className="main-layout">
          <Sidebar />

          <main className="content-area">
            <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h1 style={{ fontSize: '1.6rem', fontWeight: 700 }}>Quality Control (QC) Inspections</h1>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Inspect completed production lots, record physical checks, and approve/reject finished goods</p>
              </div>

              <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
                <ShieldCheck size={16} /> Record QC Inspection
              </button>
            </div>

            <div className="glass-panel">
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Production Order</th>
                      <th>Inspected Qty</th>
                      <th>Visual Check</th>
                      <th>Dimensions</th>
                      <th>Weight Check</th>
                      <th>Finish Quality</th>
                      <th>QC Status</th>
                      <th>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inspections.map((qc) => (
                      <tr key={qc.id || qc._id}>
                        <td style={{ fontWeight: 600, color: '#a5b4fc' }}>{qc.production_plan_id?.production_order_number || 'PO-2026-001'}</td>
                        <td style={{ fontWeight: 600 }}>{qc.inspected_quantity} Pcs</td>
                        <td><StatusBadge status={qc.visual_inspection || 'Passed'} /></td>
                        <td><StatusBadge status={qc.dimensions_check || 'Passed'} /></td>
                        <td><StatusBadge status={qc.weight_check || 'Passed'} /></td>
                        <td><StatusBadge status={qc.finish_check || 'Passed'} /></td>
                        <td><StatusBadge status={qc.status} /></td>
                        <td style={{ color: 'var(--text-muted)' }}>{qc.remarks || 'None'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* QC Inspection Modal */}
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Record Quality Control Inspection">
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">Select Production Order *</label>
                  <select className="form-select" value={formData.production_plan_id} onChange={(e) => setFormData({...formData, production_plan_id: e.target.value})}>
                    {plans.map(p => (
                      <option key={p.id || p._id} value={p.id || p._id}>{p.production_order_number} ({p.product_id?.product_name || 'Product'})</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Inspected Quantity *</label>
                  <input type="number" min="1" className="form-input" required value={formData.inspected_quantity} onChange={(e) => setFormData({...formData, inspected_quantity: Number(e.target.value)})} />
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Visual Inspection</label>
                    <select className="form-select" value={formData.visual_inspection} onChange={(e) => setFormData({...formData, visual_inspection: e.target.value})}>
                      <option value="Passed">Passed</option>
                      <option value="Failed">Failed</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Dimensions Check</label>
                    <select className="form-select" value={formData.dimensions_check} onChange={(e) => setFormData({...formData, dimensions_check: e.target.value})}>
                      <option value="Passed">Passed</option>
                      <option value="Failed">Failed</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Final Quality Decision *</label>
                  <select className="form-select" style={{ fontWeight: 700, color: formData.status === 'Passed' ? '#34d399' : '#f87171' }} value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})}>
                    <option value="Passed">Passed (Approve Finished Goods Inventory)</option>
                    <option value="Failed">Failed (Reject Lot)</option>
                    <option value="Rework Required">Rework Required (Return to Production Floor)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Inspector Remarks</label>
                  <textarea className="form-input" rows={2} value={formData.remarks} onChange={(e) => setFormData({...formData, remarks: e.target.value})} placeholder="Inspector notes..." />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Submit QC Decision</button>
                </div>
              </form>
            </Modal>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
