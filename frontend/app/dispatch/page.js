'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '../../components/ProtectedRoute';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import api from '../../lib/api';
import { Truck, CheckCircle2, PackageCheck } from 'lucide-react';

export default function DispatchPage() {
  const [readyOrders, setReadyOrders] = useState([]);
  const [dispatches, setDispatches] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [formData, setFormData] = useState({
    vehicle_number: 'TRK-9081-TX',
    driver_name: 'David Driver',
    courier_company: 'FedEx Express',
    tracking_number: 'TRK9988223311'
  });

  useEffect(() => {
    fetchDispatchData();
  }, []);

  const fetchDispatchData = async () => {
    const [ro, d] = await Promise.all([
      api.get('/dispatch/ready-orders'),
      api.get('/dispatch')
    ]);
    if (ro.success) setReadyOrders(ro.data);
    if (d.success) setDispatches(d.data);
  };

  const handleOpenDispatch = (order) => {
    setSelectedOrder(order);
    setIsModalOpen(true);
  };

  const handleMarkDelivered = async (id) => {
    await api.put(`/dispatch/${id}/deliver`);
    fetchDispatchData();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (selectedOrder) {
      const res = await api.post('/dispatch', {
        sales_order_id: selectedOrder.id || selectedOrder._id,
        ...formData
      });
      if (res.message) alert(res.message);
      setIsModalOpen(false);
      fetchDispatchData();
    }
  };

  return (
    <ProtectedRoute allowedRoles={['Dispatch Manager']}>
      <div className="app-container">
        <Navbar />

        <div className="main-layout">
          <Sidebar />

          <main className="content-area">
            <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h1 style={{ fontSize: '1.6rem', fontWeight: 700 }}>Dispatch & Shipment Management</h1>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Issue invoices, dispatch verified finished goods, and track delivery progress</p>
              </div>
            </div>

            {/* Orders Ready for Dispatch Section */}
            <div className="glass-panel" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', color: '#34d399', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <PackageCheck size={20} /> Orders Ready for Dispatch ({readyOrders.length})
              </h3>

              {readyOrders.length > 0 ? (
                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Order #</th>
                        <th>Customer</th>
                        <th>Shipping Address</th>
                        <th>Total Value</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {readyOrders.map((o) => (
                        <tr key={o.id || o._id}>
                          <td style={{ fontWeight: 600, color: '#a5b4fc' }}>{o.order_number}</td>
                          <td style={{ fontWeight: 600 }}>{o.customer_id?.company_name || o.company_name}</td>
                          <td>{o.customer_id?.shipping_address || 'Shipping Address'}</td>
                          <td style={{ color: '#10b981', fontWeight: 700 }}>${o.total_amount}</td>
                          <td>
                            <button className="btn btn-primary btn-sm" onClick={() => handleOpenDispatch(o)}>
                              <Truck size={14} /> Create Dispatch & Invoice
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No pending orders awaiting dispatch.</div>
              )}
            </div>

            {/* Dispatch Records Table */}
            <div className="glass-panel" style={{ padding: '1.25rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>Active Dispatch Shipments</h3>
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Dispatch #</th>
                      <th>Invoice #</th>
                      <th>Order #</th>
                      <th>Vehicle & Driver</th>
                      <th>Courier & Tracking</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dispatches.map((d) => (
                      <tr key={d.id || d._id}>
                        <td style={{ fontWeight: 600, color: '#c084fc' }}>{d.dispatch_number}</td>
                        <td style={{ fontFamily: 'monospace', color: '#38bdf8' }}>{d.invoice_number}</td>
                        <td>{d.sales_order_id?.order_number || 'ORD-001'}</td>
                        <td>
                          <div>{d.vehicle_number}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Driver: {d.driver_name}</div>
                        </td>
                        <td>
                          <div>{d.courier_company || 'Direct Transport'}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{d.tracking_number || 'N/A'}</div>
                        </td>
                        <td><StatusBadge status={d.status} /></td>
                        <td>
                          {d.status !== 'Delivered' && (
                            <button className="btn btn-success btn-sm" onClick={() => handleMarkDelivered(d.id || d._id)}>
                              <CheckCircle2 size={14} /> Mark Delivered
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Create Dispatch Modal */}
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={`Create Dispatch: Order ${selectedOrder?.order_number}`}>
              <form onSubmit={handleSubmit}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Vehicle Number *</label>
                    <input type="text" className="form-input" required value={formData.vehicle_number} onChange={(e) => setFormData({...formData, vehicle_number: e.target.value})} placeholder="TRK-9081-TX" />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Driver Name *</label>
                    <input type="text" className="form-input" required value={formData.driver_name} onChange={(e) => setFormData({...formData, driver_name: e.target.value})} placeholder="David Driver" />
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Courier Service</label>
                    <input type="text" className="form-input" value={formData.courier_company} onChange={(e) => setFormData({...formData, courier_company: e.target.value})} placeholder="FedEx / Freight" />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Tracking Number</label>
                    <input type="text" className="form-input" value={formData.tracking_number} onChange={(e) => setFormData({...formData, tracking_number: e.target.value})} placeholder="TRK9988223311" />
                  </div>
                </div>

                <div style={{ padding: '0.75rem', background: 'rgba(99, 102, 241, 0.1)', borderRadius: 8, marginTop: '1rem', fontSize: '0.85rem', color: '#a5b4fc' }}>
                  ℹ️ Submitting dispatch will automatically generate a unique Invoice Number (`INV-2026-XXXX`) and deduct Finished Goods inventory.
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Dispatch Shipment & Issue Invoice</button>
                </div>
              </form>
            </Modal>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
