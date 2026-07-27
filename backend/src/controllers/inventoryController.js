import RawMaterial from '../models/RawMaterial.js';
import FinishedGoods from '../models/FinishedGoods.js';
import InventoryTransaction from '../models/InventoryTransaction.js';
import { createAuditLog } from '../middleware/auditMiddleware.js';

export async function getRawMaterials(req, res) {
  const { search, warehouse } = req.query;
  const filter = {};

  if (search) {
    filter.$or = [
      { material_code: { $regex: search, $options: 'i' } },
      { material_name: { $regex: search, $options: 'i' } },
      { category: { $regex: search, $options: 'i' } }
    ];
  }

  if (warehouse) {
    filter.warehouse = warehouse;
  }

  const materials = await RawMaterial.find(filter).sort({ material_name: 1 });
  res.json({ success: true, data: materials });
}

export async function addRawMaterial(req, res) {
  const { material_code, material_name, category, unit, unit_cost, warehouse, minimum_stock, reorder_level, initial_stock } = req.body;

  if (!material_code || !material_name || !category || unit_cost === undefined) {
    return res.status(400).json({ success: false, message: 'Missing raw material information' });
  }

  const existing = await RawMaterial.findOne({ material_code });
  if (existing) {
    return res.status(400).json({ success: false, message: 'Raw material code already exists' });
  }

  const stock = initial_stock || 0;

  const newRM = await RawMaterial.create({
    material_code,
    material_name,
    category,
    unit: unit || 'Pcs',
    unit_cost,
    warehouse: warehouse || 'Main Warehouse',
    minimum_stock: minimum_stock || 10,
    reorder_level: reorder_level || 20,
    total_stock: stock,
    reserved_quantity: 0,
    available_quantity: stock
  });

  if (stock > 0) {
    await InventoryTransaction.create({
      type: 'Purchase',
      item_type: 'RawMaterial',
      item_id: newRM._id,
      quantity: stock,
      reference_id: 'INITIAL_STOCK',
      remarks: 'Initial raw material stock',
      created_by: req.user._id
    });
  }

  await createAuditLog(req.user._id, req.user.name, 'RAW_MATERIAL_CREATED', `Created raw material ${material_name} (${material_code})`, req.ip);

  res.status(201).json({ success: true, message: 'Raw material added successfully', data: newRM });
}

export async function updateRawMaterialStock(req, res) {
  const { id } = req.params;
  const { quantity, transaction_type, remarks } = req.body;

  if (!quantity || !transaction_type) {
    return res.status(400).json({ success: false, message: 'Quantity and transaction type required' });
  }

  const rm = await RawMaterial.findById(id);
  if (!rm) {
    return res.status(404).json({ success: false, message: 'Raw material not found' });
  }

  let stockDelta = Number(quantity);
  if (['Material Issue', 'Dispatch'].includes(transaction_type)) {
    stockDelta = -Math.abs(stockDelta);
  } else {
    stockDelta = Math.abs(stockDelta);
  }

  const newTotal = rm.total_stock + stockDelta;
  const newAvailable = rm.available_quantity + stockDelta;

  if (newTotal < 0 || newAvailable < 0) {
    return res.status(400).json({ success: false, message: 'Stock cannot drop below 0' });
  }

  rm.total_stock = newTotal;
  rm.available_quantity = newAvailable;
  await rm.save();

  await InventoryTransaction.create({
    type: transaction_type,
    item_type: 'RawMaterial',
    item_id: id,
    quantity: Math.abs(quantity),
    reference_id: 'MANUAL_ADJUSTMENT',
    remarks: remarks || 'Stock update',
    created_by: req.user._id
  });

  await createAuditLog(req.user._id, req.user.name, 'INVENTORY_UPDATED', `Updated raw material ${rm.material_name} stock by ${quantity} (${transaction_type})`, req.ip);

  res.json({ success: true, message: 'Stock updated successfully', data: { newTotal, newAvailable } });
}

export async function getFinishedGoods(req, res) {
  const fg = await FinishedGoods.find().populate('product_id').sort({ createdAt: -1 });
  res.json({ success: true, data: fg });
}

export async function addFinishedGoods(req, res) {
  const { product_id, batch_number, warehouse, quantity, manufacturing_date } = req.body;

  if (!product_id || !batch_number || !quantity) {
    return res.status(400).json({ success: false, message: 'Product ID, batch number, and quantity are required' });
  }

  const existingBatch = await FinishedGoods.findOne({ batch_number });
  if (existingBatch) {
    return res.status(400).json({ success: false, message: 'Batch number already exists' });
  }

  const newFG = await FinishedGoods.create({
    product_id,
    batch_number,
    warehouse: warehouse || 'Finished Goods Warehouse',
    quantity,
    reserved_quantity: 0,
    manufacturing_date: manufacturing_date || new Date()
  });

  await InventoryTransaction.create({
    type: 'Production',
    item_type: 'FinishedGood',
    item_id: product_id,
    quantity,
    reference_id: batch_number,
    remarks: 'Manual Finished Goods Addition',
    created_by: req.user._id
  });

  await createAuditLog(req.user._id, req.user.name, 'FINISHED_GOODS_ADDED', `Added FG batch ${batch_number} quantity ${quantity}`, req.ip);

  res.status(201).json({ success: true, message: 'Finished goods added successfully', data: newFG });
}

export async function getTransactions(req, res) {
  const { type, item_type } = req.query;
  const filter = {};

  if (type) filter.type = type;
  if (item_type) filter.item_type = item_type;

  const transactions = await InventoryTransaction.find(filter).populate('created_by', 'name email').sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, data: transactions });
}

export async function getLowStockMaterials(req, res) {
  const lowStock = await RawMaterial.find({
    $expr: {
      $or: [
        { $lte: ['$available_quantity', '$minimum_stock'] },
        { $lte: ['$available_quantity', '$reorder_level'] }
      ]
    }
  }).sort({ available_quantity: 1 });

  res.json({ success: true, data: lowStock });
}
