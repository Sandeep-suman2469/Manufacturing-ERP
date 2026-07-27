'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '../../components/ProtectedRoute';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import Modal from '../../components/Modal';
import api from '../../lib/api';
import { Plus, Eye, Trash2 } from 'lucide-react';

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [rawMaterials, setRawMaterials] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [formData, setFormData] = useState({
    product_code: '',
    product_name: '',
    category: 'Furniture',
    selling_price: '',
    unit: 'Pcs',
    description: '',
    bom: []
  });

  useEffect(() => {
    fetchProductsAndBOM();
  }, []);

  const fetchProductsAndBOM = async () => {
    const [p, rm] = await Promise.all([
      api.get('/products'),
      api.get('/inventory/raw-materials')
    ]);
    if (p.success) setProducts(p.data);
    if (rm.success) setRawMaterials(rm.data);
  };

  const handleAddBOMRow = () => {
    if (rawMaterials.length === 0) return;
    setFormData({
      ...formData,
      bom: [...formData.bom, { raw_material_id: rawMaterials[0].id || rawMaterials[0]._id, quantity_required: 1 }]
    });
  };

  const handleRemoveBOMRow = (index) => {
    const updated = [...formData.bom];
    updated.splice(index, 1);
    setFormData({ ...formData, bom: updated });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await api.post('/products', {
      ...formData,
      selling_price: Number(formData.selling_price)
    });
    setIsCreateOpen(false);
    setFormData({ product_code: '', product_name: '', category: 'Furniture', selling_price: '', unit: 'Pcs', description: '', bom: [] });
    fetchProductsAndBOM();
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
                <h1 style={{ fontSize: '1.6rem', fontWeight: 700 }}>Finished Products & Bill of Materials (BOM)</h1>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Define finished goods catalog and exact raw material BOM component requirements</p>
              </div>

              <button className="btn btn-primary" onClick={() => setIsCreateOpen(true)}>
                <Plus size={16} /> Create Product & BOM
              </button>
            </div>

            {/* Products Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
              {products.map((p) => (
                <div key={p.id || p._id} className="glass-panel" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#a5b4fc', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{p.product_code}</span>
                      <span className="badge badge-approved">{p.category}</span>
                    </div>

                    <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.4rem' }}>{p.product_name}</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>{p.description || 'Standard manufactured finished product lot.'}</p>

                    <div style={{ padding: '0.75rem', background: 'rgba(15, 23, 42, 0.4)', borderRadius: 8, marginBottom: '1rem' }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.4rem', fontWeight: 600 }}>Bill of Materials (BOM) Requirements:</div>
                      {p.bom && p.bom.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                          {p.bom.map((b, idx) => {
                            const rmName = b.raw_material_id?.material_name || b.material_name || 'Raw Material';
                            return (
                              <div key={idx} style={{ fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between' }}>
                                <span>• {rmName}</span>
                                <span style={{ fontWeight: 600, color: '#38bdf8' }}>× {b.quantity_required}</span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No BOM components attached</div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.75rem', borderTop: '1px solid var(--border-color)' }}>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Selling Price: </span>
                      <span style={{ fontSize: '1.2rem', fontWeight: 700, color: '#10b981' }}>${p.selling_price}</span>
                    </div>
                    <button className="btn btn-secondary btn-sm" onClick={() => setSelectedProduct(p)}>
                      <Eye size={14} /> View Details
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* BOM Detail Modal */}
            <Modal isOpen={!!selectedProduct} onClose={() => setSelectedProduct(null)} title={`BOM Details: ${selectedProduct?.product_name}`}>
              {selectedProduct && (
                <div>
                  <div style={{ marginBottom: '1rem' }}>
                    <div><strong>Code:</strong> {selectedProduct.product_code}</div>
                    <div><strong>Category:</strong> {selectedProduct.category}</div>
                    <div><strong>Selling Price:</strong> ${selectedProduct.selling_price}</div>
                  </div>

                  <h4>Raw Material Components Required (per 1 Unit):</h4>
                  <div style={{ marginTop: '0.75rem' }} className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Material</th>
                          <th>Required Qty</th>
                          <th>Unit Cost</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedProduct.bom?.map((b, i) => (
                          <tr key={i}>
                            <td>{b.raw_material_id?.material_name || b.material_name}</td>
                            <td style={{ fontWeight: 600, color: '#38bdf8' }}>{b.quantity_required} {b.raw_material_id?.unit || 'Pcs'}</td>
                            <td>${b.raw_material_id?.unit_cost || 0}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </Modal>

            {/* Create Product & BOM Modal */}
            <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Create Product & BOM Specification">
              <form onSubmit={handleSubmit}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Product Code *</label>
                    <input type="text" className="form-input" required value={formData.product_code} onChange={(e) => setFormData({...formData, product_code: e.target.value})} placeholder="PRD-DESK-01" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Product Name *</label>
                    <input type="text" className="form-input" required value={formData.product_name} onChange={(e) => setFormData({...formData, product_name: e.target.value})} placeholder="Standing Ergonomic Desk" />
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <input type="text" className="form-input" required value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Selling Price ($) *</label>
                    <input type="number" className="form-input" required value={formData.selling_price} onChange={(e) => setFormData({...formData, selling_price: e.target.value})} placeholder="350.00" />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-input" rows={2} value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} placeholder="Product summary details..." />
                </div>

                <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <h4 style={{ fontSize: '0.95rem' }}>Bill of Materials (BOM) Breakdown</h4>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddBOMRow}>+ Add Material Component</button>
                  </div>

                  {formData.bom.map((b, idx) => (
                    <div key={idx} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <select
                        className="form-select"
                        value={b.raw_material_id}
                        onChange={(e) => {
                          const updated = [...formData.bom];
                          updated[idx].raw_material_id = e.target.value;
                          setFormData({...formData, bom: updated});
                        }}
                      >
                        {rawMaterials.map(rm => (
                          <option key={rm.id || rm._id} value={rm.id || rm._id}>{rm.material_name} ({rm.material_code})</option>
                        ))}
                      </select>

                      <input
                        type="number"
                        min="1"
                        className="form-input"
                        style={{ width: '120px' }}
                        placeholder="Required Qty"
                        value={b.quantity_required}
                        onChange={(e) => {
                          const updated = [...formData.bom];
                          updated[idx].quantity_required = Number(e.target.value);
                          setFormData({...formData, bom: updated});
                        }}
                      />

                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleRemoveBOMRow(idx)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setIsCreateOpen(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Save Product & BOM</button>
                </div>
              </form>
            </Modal>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
