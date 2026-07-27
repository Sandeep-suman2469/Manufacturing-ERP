import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, required: true },
  unit_price: { type: Number, required: true },
  total_price: { type: Number, required: true }
}, { _id: false });

const salesOrderSchema = new mongoose.Schema({
  order_number: { type: String, required: true, unique: true },
  customer_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  items: [orderItemSchema],
  total_amount: { type: Number, default: 0 },
  expected_delivery_date: { type: Date, required: true },
  priority: { type: String, enum: ['Low', 'Medium', 'High', 'Urgent'], default: 'Medium' },
  remarks: { type: String },
  status: {
    type: String,
    enum: ['Draft', 'Approved', 'Inventory Check', 'Production Planned', 'In Production', 'Quality Check', 'Ready for Dispatch', 'Dispatched', 'Delivered', 'Cancelled'],
    default: 'Draft'
  },
  inventory_status: {
    type: String,
    enum: ['Pending', 'FG Reserved', 'RM Reserved', 'Stock Shortage'],
    default: 'Pending'
  },
  created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

export default mongoose.model('SalesOrder', salesOrderSchema);
