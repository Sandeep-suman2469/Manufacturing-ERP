import Dispatch from '../models/Dispatch.js';
import SalesOrder from '../models/SalesOrder.js';
import FinishedGoods from '../models/FinishedGoods.js';
import InventoryTransaction from '../models/InventoryTransaction.js';
import { createAuditLog } from '../middleware/auditMiddleware.js';

export async function getReadyOrders(req, res) {
  const orders = await SalesOrder.find({ status: 'Ready for Dispatch' })
    .populate('customer_id', 'company_name contact_person shipping_address')
    .populate('items.product_id', 'product_code product_name unit')
    .sort({ createdAt: 1 });

  res.json({ success: true, data: orders });
}

export async function getDispatches(req, res) {
  const dispatches = await Dispatch.find()
    .populate('sales_order_id', 'order_number')
    .populate('created_by', 'name')
    .sort({ createdAt: -1 });

  res.json({ success: true, data: dispatches });
}

export async function createDispatch(req, res) {
  const { sales_order_id, vehicle_number, driver_name, courier_company, tracking_number } = req.body;

  if (!sales_order_id || !vehicle_number || !driver_name) {
    return res.status(400).json({ success: false, message: 'Sales order ID, vehicle number, and driver name are required' });
  }

  const order = await SalesOrder.findById(sales_order_id);
  if (!order) {
    return res.status(404).json({ success: false, message: 'Sales order not found' });
  }

  if (order.status !== 'Ready for Dispatch') {
    return res.status(400).json({ success: false, message: `Order must be in 'Ready for Dispatch' state. Current: ${order.status}` });
  }

  const year = new Date().getFullYear();
  const count = await Dispatch.countDocuments() + 1;
  const dispatch_number = `DSP-${year}-${String(count).padStart(3, '0')}`;
  const invoice_number = `INV-${year}-${String(count).padStart(4, '0')}`;

  const createdDispatch = await Dispatch.create({
    dispatch_number,
    sales_order_id,
    vehicle_number,
    driver_name,
    courier_company: courier_company || null,
    tracking_number: tracking_number || null,
    invoice_number,
    status: 'Dispatched',
    created_by: req.user._id
  });

  // Deduct Finished Goods inventory
  for (const item of order.items) {
    const batch = await FinishedGoods.findOne({ product_id: item.product_id });
    if (batch) {
      batch.quantity = Math.max(0, batch.quantity - item.quantity);
      batch.reserved_quantity = Math.max(0, batch.reserved_quantity - item.quantity);
      await batch.save();
    }

    await InventoryTransaction.create({
      type: 'Dispatch',
      item_type: 'FinishedGood',
      item_id: item.product_id,
      quantity: item.quantity,
      reference_id: dispatch_number,
      remarks: `Dispatched for Invoice ${invoice_number}`,
      created_by: req.user._id
    });
  }

  order.status = 'Dispatched';
  await order.save();

  await createAuditLog(req.user._id, req.user.name, 'ORDER_DISPATCHED', `Dispatched order ${order.order_number} via ${vehicle_number}. Dispatch: ${dispatch_number}, Invoice: ${invoice_number}`, req.ip);

  res.status(201).json({
    success: true,
    message: `Order ${order.order_number} successfully dispatched!`,
    data: createdDispatch
  });
}

export async function markDelivered(req, res) {
  const { id } = req.params;

  const dispatch = await Dispatch.findById(id);
  if (!dispatch) {
    return res.status(404).json({ success: false, message: 'Dispatch record not found' });
  }

  dispatch.status = 'Delivered';
  await dispatch.save();

  await SalesOrder.findByIdAndUpdate(dispatch.sales_order_id, { status: 'Delivered' });

  await createAuditLog(req.user._id, req.user.name, 'ORDER_DELIVERED', `Marked dispatch ${dispatch.dispatch_number} as Delivered`, req.ip);

  res.json({ success: true, message: `Shipment ${dispatch.dispatch_number} marked as Delivered` });
}
