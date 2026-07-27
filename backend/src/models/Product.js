import mongoose from 'mongoose';

const bomItemSchema = new mongoose.Schema({
  raw_material_id: { type: mongoose.Schema.Types.ObjectId, ref: 'RawMaterial', required: true },
  quantity_required: { type: Number, required: true }
}, { _id: false });

const productSchema = new mongoose.Schema({
  product_code: { type: String, required: true, unique: true },
  product_name: { type: String, required: true },
  category: { type: String, required: true },
  unit: { type: String, default: 'Pcs' },
  selling_price: { type: Number, required: true },
  description: { type: String },
  bom: [bomItemSchema]
}, { timestamps: true });

export default mongoose.model('Product', productSchema);
