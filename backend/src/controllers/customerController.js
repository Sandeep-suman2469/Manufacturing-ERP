import Customer from '../models/Customer.js';
import SalesOrder from '../models/SalesOrder.js';
import { createAuditLog } from '../middleware/auditMiddleware.js';

export async function getCustomers(req, res) {
  const { search, status } = req.query;
  const filter = {};

  if (search) {
    filter.$or = [
      { company_name: { $regex: search, $options: 'i' } },
      { contact_person: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } }
    ];
  }

  if (status) {
    filter.status = status;
  }

  const customers = await Customer.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, data: customers });
}

export async function getCustomerById(req, res) {
  const customer = await Customer.findById(req.params.id);
  if (!customer) {
    return res.status(404).json({ success: false, message: 'Customer not found' });
  }

  const orders = await SalesOrder.find({ customer_id: req.params.id }).sort({ createdAt: -1 }).limit(10);

  res.json({
    success: true,
    data: {
      ...customer.toObject(),
      recent_orders: orders
    }
  });
}

export async function createCustomer(req, res) {
  const { company_name, contact_person, email, phone, billing_address, shipping_address, gst_number } = req.body;

  if (!company_name || !contact_person || !email || !phone || !billing_address || !shipping_address) {
    return res.status(400).json({ success: false, message: 'Required customer details missing' });
  }

  const existing = await Customer.findOne({ email });
  if (existing) {
    return res.status(400).json({ success: false, message: 'Customer with this email already exists' });
  }

  const newCustomer = await Customer.create({
    company_name,
    contact_person,
    email,
    phone,
    billing_address,
    shipping_address,
    gst_number: gst_number || null,
    status: 'Active'
  });

  await createAuditLog(req.user._id, req.user.name, 'CUSTOMER_CREATED', `Created customer ${company_name} (ID: ${newCustomer._id})`, req.ip);

  res.status(201).json({ success: true, message: 'Customer created successfully', data: newCustomer });
}

export async function updateCustomer(req, res) {
  const { id } = req.params;
  const { company_name, contact_person, email, phone, billing_address, shipping_address, gst_number, status } = req.body;

  const updated = await Customer.findByIdAndUpdate(
    id,
    { company_name, contact_person, email, phone, billing_address, shipping_address, gst_number, status: status || 'Active' },
    { new: true }
  );

  if (!updated) {
    return res.status(404).json({ success: false, message: 'Customer not found' });
  }

  await createAuditLog(req.user._id, req.user.name, 'CUSTOMER_UPDATED', `Updated customer ${company_name} (ID: ${id})`, req.ip);

  res.json({ success: true, message: 'Customer updated successfully', data: updated });
}

export async function toggleCustomerStatus(req, res) {
  const { id } = req.params;
  const customer = await Customer.findById(id);

  if (!customer) {
    return res.status(404).json({ success: false, message: 'Customer not found' });
  }

  customer.status = customer.status === 'Active' ? 'Inactive' : 'Active';
  await customer.save();

  await createAuditLog(req.user._id, req.user.name, 'CUSTOMER_STATUS_CHANGED', `Changed customer ${customer.company_name} status to ${customer.status}`, req.ip);

  res.json({ success: true, message: `Customer status updated to ${customer.status}`, data: { id, status: customer.status } });
}
