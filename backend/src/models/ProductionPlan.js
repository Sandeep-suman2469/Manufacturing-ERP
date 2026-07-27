import mongoose from 'mongoose';

const productionLogSchema = new mongoose.Schema({
  produced_quantity: { type: Number, required: true },
  rejected_quantity: { type: Number, default: 0 },
  machine_used: { type: String, required: true },
  operator: { type: String, required: true },
  production_time_hours: { type: Number, required: true },
  logged_at: { type: Date, default: Date.now }
});

const productionPlanSchema = new mongoose.Schema({
  production_order_number: { type: String, required: true, unique: true },
  sales_order_id: { type: mongoose.Schema.Types.ObjectId, ref: 'SalesOrder', required: true },
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, required: true },
  machine: { type: String, required: true },
  shift: { type: String, required: true },
  supervisor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  start_date: { type: Date, required: true },
  end_date: { type: Date, required: true },
  stage: {
    type: String,
    enum: ['Planned', 'Material Issued', 'Manufacturing', 'Assembly', 'Packaging', 'Completed'],
    default: 'Planned'
  },
  logs: [productionLogSchema]
}, { timestamps: true });

export default mongoose.model('ProductionPlan', productionPlanSchema);
