'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '../../components/ProtectedRoute';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import api from '../../lib/api';
import { AlertTriangle, Plus } from 'lucide-react';

export default function InventoryPage() {
  const [activeSubTab, setActiveSubTab] = useState('raw');
  const [rawMaterials, setRawMaterials] = useState([]);
  const [finishedGoods, setFinishedGoods] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [transactions, setTransactions] = useState([]);

  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [selectedRM, setSelectedRM] = useState(null);
  const [adjustData, setAdjustData] = useState({ quantity: 100, transaction_type: 'Purchase', remarks: '' });

  useEffect(() => {
    fetchInventoryData();
  }, []);

  const fetchInventoryData = async () => {
    const [rm, fg, ls, tr] = await Promise.all([
      api.get('/inventory/raw-materials'),
      api.get('/inventory/finished-goods'),
      api.get('/inventory/low-stock'),
      api.get('/inventory/transactions')
    ]);

    if (rm.success) setRawMaterials(rm.data);
    if (fg.success) setFinishedGoods(fg.data);
    if (ls.success) setLowStock(ls.data);
    if (tr.success) setTransactions(tr.data);
  };

  const handleOpenStockModal = (rm) => {
    setSelectedRM(rm);
    setAdjustData({ quantity: 50, transaction_type: 'Purchase', remarks: 'Replenishment stock' });
    setIsStockModalOpen(true);
  };

  const handleStockSubmit = async (e) => {
    e.preventDefault();
    if (selectedRM) {
      await api.post(`/inventory/raw-materials/${selectedRM.id || selectedRM._id}/stock`, adjustData);
      setIsStockModalOpen(false);
      fetchInventoryData();
    }
  };

  return (
    <ProtectedRoute allowedRoles={['Inventory Manager']}>
      <div className="app-container">
        <Navbar />

        <div className="main-layout">
          <Sidebar />

          <main className="content-area">
            <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h1 style={{ fontSize: '1.6rem', fontWeight: 700 }}>Inventory & Stock Management</h1>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Real-time raw material stock monitoring, finished goods batches & transaction logs</p>
              </div>
            </div>

            {/* Low Stock Alert Banner */}
            {lowStock.length > 0 && (
              <div style={{ padding: '1rem 1.25rem', background: 'rgba(244, 63, 94, 0.15)', border: '1px solid rgba(244, 63, 94, 0.4)', borderRadius: 10, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <AlertTriangle color="#f43f5e" size={24} />
                  <div>
                    <div style={{ fontWeight: 700, color: '#f87171' }}>Low Stock Warning ({lowStock.length} Raw Materials)</div>
                    <div style={{ fontSize: '0.8rem', color: '#fca5a5' }}>
                      {lowStock.map(m => `${m.material_name} (Avail: ${m.available_quantity})`).join(', ')}
                    </div>
                  </div>
                </div>
                <button className="btn btn-danger btn-sm" onClick={() => setActiveSubTab('low')}>View Low Stock</button>
              </div>
            )}

            {/* Sub Tabs */}
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
              <button className={`btn ${activeSubTab === 'raw' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveSubTab('raw')}>
                Raw Materials Stock ({rawMaterials.length})
              </button>
              <button className={`btn ${activeSubTab === 'fg' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveSubTab('fg')}>
                Finished Goods ({finishedGoods.length})
              </button>
              <button className={`btn ${activeSubTab === 'low' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveSubTab('low')}>
                Low Stock Alerts ({lowStock.length})
              </button>
              <button className={`btn ${activeSubTab === 'trans' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveSubTab('trans')}>
                Transaction History
              </button>
            </div>

            {/* Raw Materials View */}
            {activeSubTab === 'raw' && (
              <div className="glass-panel">
                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Material Code</th>
                        <th>Material Name</th>
                        <th>Category</th>
                        <th>Total Stock</th>
                        <th>Reserved</th>
                        <th>Available</th>
                        <th>Min Level</th>
                        <th>Unit Cost</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rawMaterials.map((rm) => (
                        <tr key={rm.id || rm._id}>
                          <td style={{ fontWeight: 600, color: '#a5b4fc' }}>{rm.material_code}</td>
                          <td style={{ fontWeight: 600 }}>{rm.material_name}</td>
                          <td>{rm.category}</td>
                          <td>{rm.total_stock} {rm.unit}</td>
                          <td style={{ color: '#f59e0b' }}>{rm.reserved_quantity} {rm.unit}</td>
                          <td style={{ fontWeight: 700, color: rm.available_quantity <= rm.minimum_stock ? '#f43f5e' : '#10b981' }}>
                            {rm.available_quantity} {rm.unit}
                          </td>
                          <td>{rm.minimum_stock} {rm.unit}</td>
                          <td>${rm.unit_cost}</td>
                          <td>
                            <button className="btn btn-secondary btn-sm" onClick={() => handleOpenStockModal(rm)}>
                              <Plus size={14} /> Adjust Stock
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Finished Goods View */}
            {activeSubTab === 'fg' && (
              <div className="glass-panel">
                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Batch Number</th>
                        <th>Product</th>
                        <th>Warehouse</th>
                        <th>Total Quantity</th>
                        <th>Reserved</th>
                        <th>Available</th>
                        <th>Manufacturing Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {finishedGoods.map((fg) => (
                        <tr key={fg.id || fg._id}>
                          <td style={{ fontWeight: 600, color: '#a5b4fc' }}>{fg.batch_number}</td>
                          <td style={{ fontWeight: 600 }}>{fg.product_id?.product_name || 'Finished Product'}</td>
                          <td>{fg.warehouse}</td>
                          <td>{fg.quantity} Pcs</td>
                          <td style={{ color: '#f59e0b' }}>{fg.reserved_quantity} Pcs</td>
                          <td style={{ fontWeight: 700, color: '#10b981' }}>{fg.quantity - fg.reserved_quantity} Pcs</td>
                          <td>{new Date(fg.manufacturing_date).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Low Stock Alerts View */}
            {activeSubTab === 'low' && (
              <div className="glass-panel" style={{ padding: '1.25rem' }}>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: '#f87171' }}>Low Stock Materials Requiring Procurement</h3>
                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Material</th>
                        <th>Available</th>
                        <th>Minimum Threshold</th>
                        <th>Reorder Level</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lowStock.map((rm) => (
                        <tr key={rm.id || rm._id}>
                          <td style={{ color: '#a5b4fc', fontWeight: 600 }}>{rm.material_code}</td>
                          <td>{rm.material_name}</td>
                          <td style={{ color: '#f43f5e', fontWeight: 700 }}>{rm.available_quantity} {rm.unit}</td>
                          <td>{rm.minimum_stock} {rm.unit}</td>
                          <td>{rm.reorder_level} {rm.unit}</td>
                          <td>
                            <button className="btn btn-primary btn-sm" onClick={() => handleOpenStockModal(rm)}>
                              + Purchase Stock
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Transactions View */}
            {activeSubTab === 'trans' && (
              <div className="glass-panel">
                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>Item Category</th>
                        <th>Quantity</th>
                        <th>Reference</th>
                        <th>Remarks</th>
                        <th>Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((t) => (
                        <tr key={t.id || t._id}>
                          <td><StatusBadge status={t.type} /></td>
                          <td>{t.item_type}</td>
                          <td style={{ fontWeight: 600 }}>{t.quantity}</td>
                          <td style={{ color: '#a5b4fc' }}>{t.reference_id}</td>
                          <td>{t.remarks}</td>
                          <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(t.created_at || t.createdAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Adjust Stock Modal */}
            <Modal isOpen={isStockModalOpen} onClose={() => setIsStockModalOpen(false)} title={`Update Stock: ${selectedRM?.material_name}`}>
              <form onSubmit={handleStockSubmit}>
                <div className="form-group">
                  <label className="form-label">Transaction Type *</label>
                  <select className="form-select" value={adjustData.transaction_type} onChange={(e) => setAdjustData({...adjustData, transaction_type: e.target.value})}>
                    <option value="Purchase">Purchase (Add Stock)</option>
                    <option value="Material Issue">Material Issue (Deduct Stock)</option>
                    <option value="Adjustment">Adjustment (Stock Audit)</option>
                    <option value="Return">Return (Restock)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Quantity ({selectedRM?.unit}) *</label>
                  <input type="number" min="1" className="form-input" required value={adjustData.quantity} onChange={(e) => setAdjustData({...adjustData, quantity: Number(e.target.value)})} />
                </div>

                <div className="form-group">
                  <label className="form-label">Remarks</label>
                  <input type="text" className="form-input" value={adjustData.remarks} onChange={(e) => setAdjustData({...adjustData, remarks: e.target.value})} placeholder="e.g. Received shipment invoice #9081" />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setIsStockModalOpen(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Submit Stock Update</button>
                </div>
              </form>
            </Modal>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
