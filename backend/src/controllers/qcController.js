import QCInspection from '../models/QCInspection.js';
import ProductionPlan from '../models/ProductionPlan.js';
import FinishedGoods from '../models/FinishedGoods.js';
import InventoryTransaction from '../models/InventoryTransaction.js';
import SalesOrder from '../models/SalesOrder.js';
import { createAuditLog } from '../middleware/auditMiddleware.js';

export async function getQCInspections(req, res) {
  const { status, production_plan_id } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (production_plan_id) filter.production_plan_id = production_plan_id;

  const inspections = await QCInspection.find(filter)
    .populate('production_plan_id', 'production_order_number')
    .populate('product_id', 'product_code product_name')
    .populate('inspector_id', 'name')
    .sort({ createdAt: -1 });

  res.json({ success: true, data: inspections });
}

export async function createQCInspection(req, res) {
  const { production_plan_id, inspected_quantity, visual_inspection, dimensions_check, weight_check, finish_check, status, remarks } = req.body;

  if (!production_plan_id || !inspected_quantity || !status) {
    return res.status(400).json({ success: false, message: 'Production plan ID, quantity, and status are required' });
  }

  const validStatuses = ['Passed', 'Failed', 'Rework Required'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
  }

  const plan = await ProductionPlan.findById(production_plan_id);
  if (!plan) {
    return res.status(404).json({ success: false, message: 'Production plan not found' });
  }

  const createdInspection = await QCInspection.create({
    production_plan_id,
    product_id: plan.product_id,
    inspected_quantity,
    visual_inspection: visual_inspection || 'Passed',
    dimensions_check: dimensions_check || 'Passed',
    weight_check: weight_check || 'Passed',
    finish_check: finish_check || 'Passed',
    status,
    remarks: remarks || null,
    inspector_id: req.user._id
  });

  if (status === 'Passed') {
    const year = new Date().getFullYear();
    const batchNumber = `BATCH-${year}-${String(Math.floor(Math.random() * 900000) + 100000)}`;

    await FinishedGoods.create({
      product_id: plan.product_id,
      batch_number: batchNumber,
      warehouse: 'Finished Goods Warehouse',
      quantity: inspected_quantity,
      reserved_quantity: inspected_quantity,
      manufacturing_date: new Date()
    });

    await InventoryTransaction.create({
      type: 'Production',
      item_type: 'FinishedGood',
      item_id: plan.product_id,
      quantity: inspected_quantity,
      reference_id: batchNumber,
      remarks: 'QC Passed - Added to FG Inventory',
      created_by: req.user._id
    });

    plan.stage = 'Completed';
    await plan.save();

    await SalesOrder.findByIdAndUpdate(plan.sales_order_id, {
      status: 'Ready for Dispatch',
      inventory_status: 'FG Reserved'
    });
  } else {
    plan.stage = 'Manufacturing';
    await plan.save();

    await SalesOrder.findByIdAndUpdate(plan.sales_order_id, { status: 'In Production' });
  }

  await createAuditLog(req.user._id, req.user.name, 'QC_INSPECTION_COMPLETED', `Performed QC inspection for plan ${plan.production_order_number}. Status: ${status}`, req.ip);

  res.status(201).json({
    success: true,
    message: `Quality Control inspection recorded with status: ${status}`,
    data: createdInspection
  });
}
