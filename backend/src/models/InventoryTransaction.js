import mongoose from 'mongoose';

const inventoryTransactionSchema = new mongoose.Schema({
  type: { type: String, required: true, enum: ['Purchase', 'Material Issue', 'Production', 'Adjustment', 'Dispatch', 'Return'] },
  item_type: { type: String, required: true, enum: ['RawMaterial', 'FinishedGood'] },
  item_id: { type: mongoose.Schema.Types.ObjectId, required: true },
  quantity: { type: Number, required: true },
  reference_id: { type: String },
  remarks: { type: String },
  created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.model('InventoryTransaction', inventoryTransactionSchema);
