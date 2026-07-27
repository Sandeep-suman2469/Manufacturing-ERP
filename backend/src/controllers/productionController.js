import ProductionPlan from '../models/ProductionPlan.js';
import SalesOrder from '../models/SalesOrder.js';
import RawMaterial from '../models/RawMaterial.js';
import InventoryTransaction from '../models/InventoryTransaction.js';
import QCInspection from '../models/QCInspection.js';
import { calculateMRPForItems } from '../services/mrpService.js';
import { createAuditLog } from '../middleware/auditMiddleware.js';

export async function getProductionPlans(req, res) {
  const { stage, sales_order_id } = req.query;
  const filter = {};

  if (stage) filter.stage = stage;
  if (sales_order_id) filter.sales_order_id = sales_order_id;

  const plans = await ProductionPlan.find(filter)
    .populate('sales_order_id', 'order_number')
    .populate('product_id', 'product_code product_name')
    .populate('supervisor_id', 'name')
    .sort({ createdAt: -1 });

  const result = [];
  for (const plan of plans) {
    const qcInspections = await QCInspection.find({ production_plan_id: plan._id }).sort({ createdAt: -1 });
    result.push({
      ...plan.toObject(),
      qc_inspections: qcInspections
    });
  }

  res.json({ success: true, data: result });
}

export async function createProductionPlan(req, res) {
  const { sales_order_id, product_id, quantity, machine, shift, supervisor_id, start_date, end_date } = req.body;

  if (!sales_order_id || !product_id || !quantity || !machine || !shift || !supervisor_id || !start_date || !end_date) {
    return res.status(400).json({ success: false, message: 'All production plan details are required' });
  }

  const year = new Date().getFullYear();
  const count = await ProductionPlan.countDocuments() + 1;
  const production_order_number = `PO-${year}-${String(count).padStart(3, '0')}`;

  const createdPlan = await ProductionPlan.create({
    production_order_number,
    sales_order_id,
    product_id,
    quantity,
    machine,
    shift,
    supervisor_id,
    start_date,
    end_date,
    stage: 'Planned'
  });

  await SalesOrder.findByIdAndUpdate(sales_order_id, { status: 'Production Planned' });

  await createAuditLog(req.user._id, req.user.name, 'PRODUCTION_PLAN_CREATED', `Created Production Plan ${production_order_number} for Order ID ${sales_order_id}`, req.ip);

  res.status(201).json({
    success: true,
    message: 'Production plan created successfully',
    data: createdPlan
  });
}

export async function updateProductionStage(req, res) {
  const { id } = req.params;
  const { stage } = req.body;

  const validStages = ['Planned', 'Material Issued', 'Manufacturing', 'Assembly', 'Packaging', 'Completed'];
  if (!validStages.includes(stage)) {
    return res.status(400).json({ success: false, message: `Invalid stage. Must be one of: ${validStages.join(', ')}` });
  }

  const plan = await ProductionPlan.findById(id);
  if (!plan) {
    return res.status(404).json({ success: false, message: 'Production plan not found' });
  }

  const oldStage = plan.stage;
  plan.stage = stage;
  await plan.save();

  // If stage is 'Material Issued', deduct raw materials
  if (stage === 'Material Issued' && oldStage !== 'Material Issued') {
    const items = [{ product_id: plan.product_id, quantity: plan.quantity }];
    const mrp = await calculateMRPForItems(items);

    for (const reqMat of mrp) {
      const rm = await RawMaterial.findById(reqMat.raw_material_id);
      if (rm) {
        rm.total_stock = Math.max(0, rm.total_stock - reqMat.required_quantity);
        rm.reserved_quantity = Math.max(0, rm.reserved_quantity - reqMat.required_quantity);
        await rm.save();

        await InventoryTransaction.create({
          type: 'Material Issue',
          item_type: 'RawMaterial',
          item_id: reqMat.raw_material_id,
          quantity: reqMat.required_quantity,
          reference_id: plan.production_order_number,
          remarks: 'Issued raw materials to production floor',
          created_by: req.user._id
        });
      }
    }
  }

  // Update Sales Order status
  if (['Manufacturing', 'Assembly', 'Packaging'].includes(stage)) {
    await SalesOrder.findByIdAndUpdate(plan.sales_order_id, { status: 'In Production' });
  } else if (stage === 'Completed') {
    await SalesOrder.findByIdAndUpdate(plan.sales_order_id, { status: 'Quality Check' });
  }

  await createAuditLog(req.user._id, req.user.name, 'PRODUCTION_STAGE_UPDATED', `Updated production order ${plan.production_order_number} stage to ${stage}`, req.ip);

  res.json({ success: true, message: `Production stage updated to ${stage}` });
}

export async function logProductionExecution(req, res) {
  const { id } = req.params;
  const { produced_quantity, rejected_quantity, machine_used, operator, production_time_hours } = req.body;

  if (produced_quantity === undefined || !machine_used || !operator || !production_time_hours) {
    return res.status(400).json({ success: false, message: 'Execution details missing' });
  }

  const plan = await ProductionPlan.findById(id);
  if (!plan) {
    return res.status(404).json({ success: false, message: 'Production plan not found' });
  }

  plan.logs.push({
    produced_quantity,
    rejected_quantity: rejected_quantity || 0,
    machine_used,
    operator,
    production_time_hours,
    logged_at: new Date()
  });

  await plan.save();

  await createAuditLog(req.user._id, req.user.name, 'PRODUCTION_LOG_ADDED', `Logged execution for ${plan.production_order_number}: Produced ${produced_quantity}, Rejected ${rejected_quantity || 0}`, req.ip);

  res.status(201).json({ success: true, message: 'Production execution log saved', data: plan });
}

export async function checkOrderMRP(req, res) {
  const { orderId } = req.params;

  const order = await SalesOrder.findById(orderId);
  if (!order || !order.items || order.items.length === 0) {
    return res.status(404).json({ success: false, message: 'Order items not found' });
  }

  const mrpResult = await calculateMRPForItems(order.items);
  const totalShortages = mrpResult.filter(r => r.has_shortage).length;

  res.json({
    success: true,
    data: {
      order_id: orderId,
      has_shortages: totalShortages > 0,
      shortages_count: totalShortages,
      material_requirements: mrpResult
    }
  });
}
