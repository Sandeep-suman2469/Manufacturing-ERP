import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  user_name: { type: String },
  action: { type: String, required: true },
  details: { type: String },
  ip_address: { type: String, default: '127.0.0.1' }
}, { timestamps: true });

export default mongoose.model('AuditLog', auditLogSchema);
