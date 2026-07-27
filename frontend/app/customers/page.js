'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '../../components/ProtectedRoute';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import api from '../../lib/api';
import { Plus, Search, ToggleLeft, ToggleRight } from 'lucide-react';

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    company_name: '',
    contact_person: '',
    email: '',
    phone: '',
    billing_address: '',
    shipping_address: '',
    gst_number: ''
  });

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    const res = await api.get('/customers');
    if (res.success) setCustomers(res.data);
  };

  const handleToggleStatus = async (id) => {
    await api.patch(`/customers/${id}/status`);
    fetchCustomers();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await api.post('/customers', formData);
    setIsModalOpen(false);
    setFormData({ company_name: '', contact_person: '', email: '', phone: '', billing_address: '', shipping_address: '', gst_number: '' });
    fetchCustomers();
  };

  const filtered = customers.filter(c => 
    c.company_name?.toLowerCase().includes(search.toLowerCase()) ||
    c.contact_person?.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <ProtectedRoute allowedRoles={['Sales Executive']}>
      <div className="app-container">
        <Navbar />

        <div className="main-layout">
          <Sidebar />

          <main className="content-area">
            <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h1 style={{ fontSize: '1.6rem', fontWeight: 700 }}>Customer Directory</h1>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Manage client profiles, contact information, billing addresses & GST details</p>
              </div>

              <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
                <Plus size={16} /> Add Customer
              </button>
            </div>

            <div className="glass-panel" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
              <div style={{ position: 'relative', maxWidth: '360px' }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  placeholder="Search customers..."
                  className="form-input"
                  style={{ paddingLeft: '2.4rem' }}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="glass-panel">
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Company Name</th>
                      <th>Contact Person</th>
                      <th>Email & Phone</th>
                      <th>Shipping Address</th>
                      <th>GST Number</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((c) => (
                      <tr key={c.id || c._id}>
                        <td style={{ fontWeight: 600, color: '#f8fafc' }}>{c.company_name}</td>
                        <td>{c.contact_person}</td>
                        <td>
                          <div>{c.email}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{c.phone}</div>
                        </td>
                        <td style={{ maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.shipping_address}</td>
                        <td style={{ fontFamily: 'monospace', color: '#a5b4fc' }}>{c.gst_number || 'N/A'}</td>
                        <td><StatusBadge status={c.status} /></td>
                        <td>
                          <button className="btn btn-secondary btn-sm" onClick={() => handleToggleStatus(c.id || c._id)}>
                            {c.status === 'Active' ? <ToggleRight size={16} color="#10b981" /> : <ToggleLeft size={16} color="#94a3b8" />}
                            Toggle Status
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Add Customer Modal */}
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add New Customer Profile">
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">Company Name *</label>
                  <input type="text" className="form-input" required value={formData.company_name} onChange={(e) => setFormData({...formData, company_name: e.target.value})} placeholder="e.g. Apex Industrial Systems" />
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Contact Person *</label>
                    <input type="text" className="form-input" required value={formData.contact_person} onChange={(e) => setFormData({...formData, contact_person: e.target.value})} placeholder="Robert Vance" />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Email Address *</label>
                    <input type="email" className="form-input" required value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} placeholder="robert@apex.com" />
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Phone Number *</label>
                    <input type="text" className="form-input" required value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} placeholder="+1-555-8899" />
                  </div>

                  <div className="form-group">
                    <label className="form-label">GST Number</label>
                    <input type="text" className="form-input" value={formData.gst_number} onChange={(e) => setFormData({...formData, gst_number: e.target.value})} placeholder="GST12APEX9988" />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Billing Address *</label>
                  <input type="text" className="form-input" required value={formData.billing_address} onChange={(e) => setFormData({...formData, billing_address: e.target.value})} placeholder="100 Industrial Pkwy, NY" />
                </div>

                <div className="form-group">
                  <label className="form-label">Shipping Address *</label>
                  <input type="text" className="form-input" required value={formData.shipping_address} onChange={(e) => setFormData({...formData, shipping_address: e.target.value})} placeholder="100 Industrial Pkwy, NY" />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Save Customer</button>
                </div>
              </form>
            </Modal>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
