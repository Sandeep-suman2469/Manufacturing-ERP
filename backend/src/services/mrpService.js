import Product from '../models/Product.js';
import RawMaterial from '../models/RawMaterial.js';
import FinishedGoods from '../models/FinishedGoods.js';
import SalesOrder from '../models/SalesOrder.js';

/**
 * Calculates raw material requirements for order items using Product BOM.
 * @param {Array<{product_id: string, quantity: number}>} items 
 */
export async function calculateMRPForItems(items) {
  const requirementsMap = new Map();

  for (const item of items) {
    const product = await Product.findById(item.product_id).populate('bom.raw_material_id');
    if (!product || !product.bom) continue;

    for (const bomEntry of product.bom) {
      const rm = bomEntry.raw_material_id;
      if (!rm) continue;

      const neededQty = bomEntry.quantity_required * item.quantity;
      const rmIdStr = rm._id.toString();

      if (requirementsMap.has(rmIdStr)) {
        const current = requirementsMap.get(rmIdStr);
        current.required_quantity += neededQty;
      } else {
        requirementsMap.set(rmIdStr, {
          raw_material_id: rm._id,
          material_code: rm.material_code,
          material_name: rm.material_name,
          unit: rm.unit,
          required_quantity: neededQty,
          available_quantity: rm.available_quantity,
          total_stock: rm.total_stock,
          reserved_quantity: rm.reserved_quantity
        });
      }
    }
  }

  const result = [];
  for (const req of requirementsMap.values()) {
    const shortage = Math.max(0, req.required_quantity - req.available_quantity);
    result.push({
      ...req,
      shortage,
      has_shortage: shortage > 0
    });
  }

  return result;
}

/**
 * Validates inventory for a Sales Order when approved.
 */
export async function processOrderInventoryValidation(orderId) {
  const order = await SalesOrder.findById(orderId);
  if (!order || !order.items || order.items.length === 0) {
    throw new Error(`Order ID ${orderId} has no items`);
  }

  // 1. Check Finished Goods Availability
  let allFGAvailable = true;
  const fgReservations = [];

  for (const item of order.items) {
    const fgBatches = await FinishedGoods.find({ product_id: item.product_id });
    const availableFG = fgBatches.reduce((acc, b) => acc + (b.quantity - b.reserved_quantity), 0);

    if (availableFG < item.quantity) {
      allFGAvailable = false;
    } else {
      fgReservations.push({ product_id: item.product_id, quantity: item.quantity });
    }
  }

  if (allFGAvailable) {
    // Option A: Finished Goods available! Reserve FG & Skip Production
    for (const res of fgReservations) {
      const batch = await FinishedGoods.findOne({ product_id: res.product_id });
      if (batch) {
        batch.reserved_quantity += res.quantity;
        await batch.save();
      }
    }

    order.status = 'Ready for Dispatch';
    order.inventory_status = 'FG Reserved';
    await order.save();

    return {
      mode: 'FINISHED_GOODS_RESERVED',
      message: 'Finished goods available in stock. Stock reserved; production skipped.',
      order_status: 'Ready for Dispatch'
    };
  } else {
    // Option B: Finished Goods insufficient. Calculate Raw Materials MRP
    const mrpResult = await calculateMRPForItems(order.items);
    const hasShortage = mrpResult.some(r => r.has_shortage);

    if (!hasShortage) {
      // Reserve Raw Materials
      for (const req of mrpResult) {
        await RawMaterial.findByIdAndUpdate(req.raw_material_id, {
          $inc: {
            reserved_quantity: req.required_quantity,
            available_quantity: -req.required_quantity
          }
        });
      }

      order.status = 'Production Planned';
      order.inventory_status = 'RM Reserved';
      await order.save();

      return {
        mode: 'PRODUCTION_PLANNED',
        message: 'Raw materials verified and reserved. Order forwarded to Production Planning.',
        order_status: 'Production Planned',
        mrp: mrpResult
      };
    } else {
      // Raw Material Shortage
      order.status = 'Inventory Check';
      order.inventory_status = 'Stock Shortage';
      await order.save();

      return {
        mode: 'STOCK_SHORTAGE',
        message: 'Raw material shortage detected. Order flagged for procurement.',
        order_status: 'Inventory Check',
        mrp: mrpResult
      };
    }
  }
}
