import mongoose from 'mongoose';

const dispatchSchema = new mongoose.Schema({
  dispatch_number: { type: String, required: true, unique: true },
  sales_order_id: { type: mongoose.Schema.Types.ObjectId, ref: 'SalesOrder', required: true },
  vehicle_number: { type: String, required: true },
  driver_name: { type: String, required: true },
  courier_company: { type: String },
  tracking_number: { type: String },
  invoice_number: { type: String, required: true, unique: true },
  dispatch_date: { type: Date, default: Date.now },
  status: { type: String, enum: ['Dispatched', 'Delivered'], default: 'Dispatched' },
  created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

export default mongoose.model('Dispatch', dispatchSchema);
