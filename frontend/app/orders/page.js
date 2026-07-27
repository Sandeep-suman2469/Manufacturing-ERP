'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '../../components/ProtectedRoute';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import api from '../../lib/api';
import { Plus, CheckCircle, Eye } from 'lucide-react';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [formData, setFormData] = useState({
    customer_id: '',
    expected_delivery_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    priority: 'Medium',
    remarks: '',
    items: []
  });

  useEffect(() => {
    fetchOrdersData();
  }, []);

  const fetchOrdersData = async () => {
    const [o, c, p] = await Promise.all([
      api.get('/orders'),
      api.get('/customers'),
      api.get('/products')
    ]);
    if (o.success) setOrders(o.data);
    if (c.success) {
      setCustomers(c.data);
      if (c.data.length > 0) {
        setFormData(f => ({ ...f, customer_id: c.data[0].id || c.data[0]._id }));
      }
    }
    if (p.success) setProducts(p.data);
  };

  const handleApproveOrder = async (id) => {
    const res = await api.put(`/orders/${id}/approve`);
    if (res.message) alert(res.message);
    fetchOrdersData();
  };

  const handleAddItemRow = () => {
    if (products.length === 0) return;
    setFormData({
      ...formData,
      items: [...formData.items, { product_id: products[0].id || products[0]._id, quantity: 10 }]
    });
  };

  const handleRemoveItemRow = (index) => {
    const updated = [...formData.items];
    updated.splice(index, 1);
    setFormData({ ...formData, items: updated });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.items.length === 0) {
      alert('Please add at least one product line item');
      return;
    }
    await api.post('/orders', formData);
    setIsCreateOpen(false);
    setFormData({ customer_id: customers[0]?.id || customers[0]?._id || '', expected_delivery_date: '', priority: 'Medium', remarks: '', items: [] });
    fetchOrdersData();
  };

  return (
    <ProtectedRoute allowedRoles={['Sales Executive']}>
      <div className="app-container">
        <Navbar />

        <div className="main-layout">
          <Sidebar />

          <main className="content-area">
            <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h1 style={{ fontSize: '1.6rem', fontWeight: 700 }}>Sales Orders & Lifecycle Workflow</h1>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Order creation, automated inventory validation, MRP material reservation & workflow tracking</p>
              </div>

              <button className="btn btn-primary" onClick={() => setIsCreateOpen(true)}>
                <Plus size={16} /> Create Sales Order
              </button>
            </div>

            <div className="glass-panel">
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Order #</th>
                      <th>Customer</th>
                      <th>Total Amount</th>
                      <th>Delivery Date</th>
                      <th>Priority</th>
                      <th>Inventory Status</th>
                      <th>Order Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => {
                      const orderId = o.id || o._id;
                      const custName = o.customer_id?.company_name || o.company_name || 'Customer';

                      return (
                        <tr key={orderId}>
                          <td style={{ fontWeight: 600, color: '#a5b4fc' }}>{o.order_number}</td>
                          <td style={{ fontWeight: 600 }}>{custName}</td>
                          <td style={{ color: '#10b981', fontWeight: 700 }}>${o.total_amount}</td>
                          <td>{new Date(o.expected_delivery_date).toLocaleDateString()}</td>
                          <td>
                            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: o.priority === 'Urgent' ? '#f43f5e' : '#fbbf24' }}>
                              {o.priority}
                            </span>
                          </td>
                          <td><StatusBadge status={o.inventory_status} /></td>
                          <td><StatusBadge status={o.status} /></td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.4rem' }}>
                              {(o.status === 'Draft' || o.status === 'Inventory Check') && (
                                <button className="btn btn-success btn-sm" onClick={() => handleApproveOrder(orderId)} title="Approve Order & Validate Inventory (MRP)">
                                  <CheckCircle size={14} /> Approve Order
                                </button>
                              )}
                              <button className="btn btn-secondary btn-sm" onClick={() => setSelectedOrder(o)}>
                                <Eye size={14} /> View
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* View Order Detail Modal */}
            <Modal isOpen={!!selectedOrder} onClose={() => setSelectedOrder(null)} title={`Sales Order: ${selectedOrder?.order_number}`}>
              {selectedOrder && (
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
                    <div><strong>Customer:</strong> {selectedOrder.customer_id?.company_name || selectedOrder.company_name}</div>
                    <div><strong>Order Status:</strong> <StatusBadge status={selectedOrder.status} /></div>
                    <div><strong>Total Amount:</strong> <span style={{ color: '#10b981', fontWeight: 700 }}>${selectedOrder.total_amount}</span></div>
                    <div><strong>Inventory Status:</strong> <StatusBadge status={selectedOrder.inventory_status} /></div>
                    <div><strong>Expected Delivery:</strong> {new Date(selectedOrder.expected_delivery_date).toLocaleDateString()}</div>
                    <div><strong>Priority:</strong> {selectedOrder.priority}</div>
                  </div>

                  <h4 style={{ fontSize: '0.95rem', marginBottom: '0.5rem' }}>Order Line Items:</h4>
                  <div className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Quantity</th>
                          <th>Unit Price</th>
                          <th>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedOrder.items?.map((item, idx) => (
                          <tr key={idx}>
                            <td>{item.product_id?.product_name || 'Finished Product'}</td>
                            <td style={{ fontWeight: 600, color: '#38bdf8' }}>{item.quantity} Pcs</td>
                            <td>${item.unit_price}</td>
                            <td style={{ fontWeight: 600 }}>${item.total_price}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </Modal>

            {/* Create Sales Order Modal */}
            <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Create New Sales Order">
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">Select Customer *</label>
                  <select className="form-select" value={formData.customer_id} onChange={(e) => setFormData({...formData, customer_id: e.target.value})}>
                    {customers.map(c => (
                      <option key={c.id || c._id} value={c.id || c._id}>{c.company_name} ({c.contact_person})</option>
                    ))}
                  </select>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Expected Delivery Date *</label>
                    <input type="date" className="form-input" required value={formData.expected_delivery_date} onChange={(e) => setFormData({...formData, expected_delivery_date: e.target.value})} />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Priority *</label>
                    <select className="form-select" value={formData.priority} onChange={(e) => setFormData({...formData, priority: e.target.value})}>
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                  </div>
                </div>

                <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <h4 style={{ fontSize: '0.95rem' }}>Order Line Items</h4>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddItemRow}>+ Add Product Line Item</button>
                  </div>

                  {formData.items.map((item, idx) => (
                    <div key={idx} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <select
                        className="form-select"
                        value={item.product_id}
                        onChange={(e) => {
                          const updated = [...formData.items];
                          updated[idx].product_id = e.target.value;
                          setFormData({...formData, items: updated});
                        }}
                      >
                        {products.map(p => (
                          <option key={p.id || p._id} value={p.id || p._id}>{p.product_name} (${p.selling_price})</option>
                        ))}
                      </select>

                      <input
                        type="number"
                        min="1"
                        className="form-input"
                        style={{ width: '120px' }}
                        placeholder="Qty"
                        value={item.quantity}
                        onChange={(e) => {
                          const updated = [...formData.items];
                          updated[idx].quantity = Number(e.target.value);
                          setFormData({...formData, items: updated});
                        }}
                      />

                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleRemoveItemRow(idx)}>Remove</button>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setIsCreateOpen(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Create Draft Order</button>
                </div>
              </form>
            </Modal>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
