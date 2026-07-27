import mongoose from 'mongoose';

const qcInspectionSchema = new mongoose.Schema({
  production_plan_id: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductionPlan', required: true },
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  inspected_quantity: { type: Number, required: true },
  visual_inspection: { type: String, enum: ['Passed', 'Failed'], default: 'Passed' },
  dimensions_check: { type: String, enum: ['Passed', 'Failed'], default: 'Passed' },
  weight_check: { type: String, enum: ['Passed', 'Failed'], default: 'Passed' },
  finish_check: { type: String, enum: ['Passed', 'Failed'], default: 'Passed' },
  status: { type: String, enum: ['Passed', 'Failed', 'Rework Required'], required: true },
  remarks: { type: String },
  inspector_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

export default mongoose.model('QCInspection', qcInspectionSchema);
