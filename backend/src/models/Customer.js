import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema({
  company_name: { type: String, required: true },
  contact_person: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true },
  billing_address: { type: String, required: true },
  shipping_address: { type: String, required: true },
  gst_number: { type: String },
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' }
}, { timestamps: true });

export default mongoose.model('Customer', customerSchema);
