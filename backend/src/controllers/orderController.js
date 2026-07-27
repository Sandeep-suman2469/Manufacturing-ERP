import SalesOrder from '../models/SalesOrder.js';
import Customer from '../models/Customer.js';
import Product from '../models/Product.js';
import ProductionPlan from '../models/ProductionPlan.js';
import Dispatch from '../models/Dispatch.js';
import { processOrderInventoryValidation } from '../services/mrpService.js';
import { createAuditLog } from '../middleware/auditMiddleware.js';

export async function getOrders(req, res) {
  const { status, priority, search } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (search) filter.order_number = { $regex: search, $options: 'i' };

  const orders = await SalesOrder.find(filter)
    .populate('customer_id', 'company_name contact_person')
    .populate('items.product_id', 'product_code product_name unit')
    .populate('created_by', 'name')
    .sort({ createdAt: -1 });

  res.json({ success: true, data: orders });
}

export async function getOrderById(req, res) {
  const order = await SalesOrder.findById(req.params.id)
    .populate('customer_id')
    .populate('items.product_id')
    .populate('created_by', 'name');

  if (!order) {
    return res.status(404).json({ success: false, message: 'Sales Order not found' });
  }

  const productionPlans = await ProductionPlan.find({ sales_order_id: order._id }).populate('supervisor_id', 'name');
  const dispatches = await Dispatch.find({ sales_order_id: order._id });

  res.json({
    success: true,
    data: {
      ...order.toObject(),
      productionPlans,
      dispatches
    }
  });
}

export async function createOrder(req, res) {
  const { customer_id, items, expected_delivery_date, priority, remarks } = req.body;

  if (!customer_id || !Array.isArray(items) || items.length === 0 || !expected_delivery_date) {
    return res.status(400).json({ success: false, message: 'Customer ID, items list, and expected delivery date are required' });
  }

  const customer = await Customer.findById(customer_id);
  if (!customer) {
    return res.status(400).json({ success: false, message: 'Invalid customer ID' });
  }

  const year = new Date().getFullYear();
  const count = await SalesOrder.countDocuments() + 1;
  const order_number = `ORD-${year}-${String(count).padStart(3, '0')}`;

  let total_amount = 0;
  const formattedItems = [];

  for (const item of items) {
    const product = await Product.findById(item.product_id);
    if (!product) {
      return res.status(400).json({ success: false, message: `Product ID ${item.product_id} not found` });
    }
    const unit_price = item.unit_price || product.selling_price;
    const total_price = unit_price * item.quantity;
    total_amount += total_price;

    formattedItems.push({
      product_id: product._id,
      quantity: item.quantity,
      unit_price,
      total_price
    });
  }

  const createdOrder = await SalesOrder.create({
    order_number,
    customer_id,
    items: formattedItems,
    total_amount,
    expected_delivery_date,
    priority: priority || 'Medium',
    remarks: remarks || null,
    status: 'Draft',
    inventory_status: 'Pending',
    created_by: req.user._id
  });

  await createAuditLog(req.user._id, req.user.name, 'ORDER_CREATED', `Created sales order ${order_number} for customer ID ${customer_id}`, req.ip);

  res.status(201).json({ success: true, message: 'Sales Order created in Draft state', data: createdOrder });
}

export async function updateOrder(req, res) {
  const { id } = req.params;
  const { expected_delivery_date, priority, remarks } = req.body;

  const order = await SalesOrder.findById(id);
  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found' });
  }

  if (['Dispatched', 'Delivered', 'Cancelled'].includes(order.status)) {
    return res.status(400).json({ success: false, message: `Cannot update order in ${order.status} state` });
  }

  if (expected_delivery_date) order.expected_delivery_date = expected_delivery_date;
  if (priority) order.priority = priority;
  if (remarks) order.remarks = remarks;

  await order.save();
  await createAuditLog(req.user._id, req.user.name, 'ORDER_UPDATED', `Updated order ${order.order_number}`, req.ip);

  res.json({ success: true, message: 'Order updated successfully', data: order });
}

export async function approveOrder(req, res) {
  const { id } = req.params;

  const order = await SalesOrder.findById(id);
  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found' });
  }

  if (order.status !== 'Draft' && order.status !== 'Inventory Check') {
    return res.status(400).json({ success: false, message: `Only Draft or Inventory Check orders can be approved. Current status: ${order.status}` });
  }

  try {
    order.status = 'Approved';
    await order.save();

    // Automated Inventory Validation & Workflow Routing
    const validationResult = await processOrderInventoryValidation(id);

    await createAuditLog(req.user._id, req.user.name, 'ORDER_APPROVED', `Approved order ${order.order_number}. Result: ${validationResult.message}`, req.ip);

    res.json({
      success: true,
      message: `Order ${order.order_number} approved successfully. ${validationResult.message}`,
      data: validationResult
    });
  } catch (err) {
    res.status(500).json({ success: false, message: `Approval failed: ${err.message}` });
  }
}

export async function cancelOrder(req, res) {
  const { id } = req.params;

  const order = await SalesOrder.findById(id);
  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found' });
  }

  if (['Dispatched', 'Delivered'].includes(order.status)) {
    return res.status(400).json({ success: false, message: `Cannot cancel order in ${order.status} state` });
  }

  order.status = 'Cancelled';
  await order.save();

  await createAuditLog(req.user._id, req.user.name, 'ORDER_CANCELLED', `Cancelled order ${order.order_number}`, req.ip);

  res.json({ success: true, message: `Order ${order.order_number} cancelled` });
}
