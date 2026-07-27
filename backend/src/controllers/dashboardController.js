import SalesOrder from '../models/SalesOrder.js';
import ProductionPlan from '../models/ProductionPlan.js';
import RawMaterial from '../models/RawMaterial.js';
import FinishedGoods from '../models/FinishedGoods.js';
import InventoryTransaction from '../models/InventoryTransaction.js';
import Dispatch from '../models/Dispatch.js';

export async function getDashboardStats(req, res) {
  // 1. Total Orders
  const totalOrders = await SalesOrder.countDocuments();

  // 2. Pending Orders
  const pendingOrders = await SalesOrder.countDocuments({
    status: { $nin: ['Dispatched', 'Delivered', 'Cancelled'] }
  });

  // 3. Running Production
  const runningProduction = await ProductionPlan.countDocuments({
    stage: { $in: ['Planned', 'Material Issued', 'Manufacturing', 'Assembly', 'Packaging'] }
  });

  // 4. Low Stock Materials Count
  const lowStockMaterials = await RawMaterial.countDocuments({
    $expr: {
      $or: [
        { $lte: ['$available_quantity', '$minimum_stock'] },
        { $lte: ['$available_quantity', '$reorder_level'] }
      ]
    }
  });

  // 5. Total Inventory Valuation
  const rawMaterials = await RawMaterial.find();
  const rawMaterialValue = rawMaterials.reduce((acc, rm) => acc + (rm.total_stock * rm.unit_cost), 0);

  const fgBatches = await FinishedGoods.find().populate('product_id');
  const fgValue = fgBatches.reduce((acc, fg) => {
    const price = fg.product_id ? fg.product_id.selling_price : 0;
    return acc + (fg.quantity * price);
  }, 0);

  const totalInventoryValue = Number((rawMaterialValue + fgValue).toFixed(2));

  // 6. Orders Ready for Dispatch
  const readyForDispatch = await SalesOrder.countDocuments({ status: 'Ready for Dispatch' });

  // 7. Total Revenue Summary
  const dispatchedOrders = await SalesOrder.find({ status: { $in: ['Dispatched', 'Delivered'] } });
  const revenueSummary = dispatchedOrders.reduce((acc, o) => acc + (o.total_amount || 0), 0);

  // 8. Today's Production
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const plansWithLogs = await ProductionPlan.find();
  let todaysProduction = 0;
  for (const p of plansWithLogs) {
    for (const log of p.logs) {
      if (new Date(log.logged_at) >= startOfDay) {
        todaysProduction += log.produced_quantity;
      }
    }
  }

  res.json({
    success: true,
    data: {
      total_orders: totalOrders,
      pending_orders: pendingOrders,
      running_production: runningProduction,
      low_stock_materials: lowStockMaterials,
      inventory_value: totalInventoryValue,
      orders_ready_for_dispatch: readyForDispatch,
      revenue_summary: Number(revenueSummary.toFixed(2)),
      todays_production: todaysProduction
    }
  });
}

export async function getReports(req, res) {
  const { type } = req.params;

  switch (type) {
    case 'sales': {
      const data = await SalesOrder.find().populate('customer_id', 'company_name').sort({ createdAt: -1 });
      return res.json({ success: true, report_type: 'Sales Report', data });
    }
    case 'inventory': {
      const rm = await RawMaterial.find().sort({ material_name: 1 });
      const fg = await FinishedGoods.find().populate('product_id', 'product_code product_name');
      return res.json({ success: true, report_type: 'Inventory Report', data: { raw_materials: rm, finished_goods: fg } });
    }
    case 'production': {
      const data = await ProductionPlan.find().populate('sales_order_id', 'order_number').populate('product_id', 'product_name').sort({ createdAt: -1 });
      return res.json({ success: true, report_type: 'Production Report', data });
    }
    case 'material-consumption': {
      const data = await InventoryTransaction.find({ type: 'Material Issue', item_type: 'RawMaterial' }).sort({ createdAt: -1 });
      return res.json({ success: true, report_type: 'Material Consumption Report', data });
    }
    case 'dispatch': {
      const data = await Dispatch.find().populate('sales_order_id', 'order_number').sort({ dispatch_date: -1 });
      return res.json({ success: true, report_type: 'Dispatch Report', data });
    }
    case 'low-stock': {
      const data = await RawMaterial.find({
        $expr: {
          $or: [
            { $lte: ['$available_quantity', '$minimum_stock'] },
            { $lte: ['$available_quantity', '$reorder_level'] }
          ]
        }
      }).sort({ available_quantity: 1 });
      return res.json({ success: true, report_type: 'Low Stock Report', data });
    }
    default:
      return res.status(400).json({ success: false, message: 'Invalid report type requested' });
  }
}
