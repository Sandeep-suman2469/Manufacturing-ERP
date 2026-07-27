import mongoose from 'mongoose';

const rawMaterialSchema = new mongoose.Schema({
  material_code: { type: String, required: true, unique: true },
  material_name: { type: String, required: true },
  category: { type: String, required: true },
  unit: { type: String, default: 'Pcs' },
  unit_cost: { type: Number, required: true },
  warehouse: { type: String, default: 'Main Warehouse' },
  minimum_stock: { type: Number, default: 10 },
  reorder_level: { type: Number, default: 20 },
  total_stock: { type: Number, default: 0 },
  reserved_quantity: { type: Number, default: 0 },
  available_quantity: { type: Number, default: 0 }
}, { timestamps: true });

export default mongoose.model('RawMaterial', rawMaterialSchema);
