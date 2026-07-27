import mongoose from 'mongoose';

const finishedGoodsSchema = new mongoose.Schema({
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  batch_number: { type: String, required: true, unique: true },
  warehouse: { type: String, default: 'Finished Goods Warehouse' },
  quantity: { type: Number, default: 0 },
  reserved_quantity: { type: Number, default: 0 },
  manufacturing_date: { type: Date, default: Date.now }
}, { timestamps: true });

export default mongoose.model('FinishedGoods', finishedGoodsSchema);
