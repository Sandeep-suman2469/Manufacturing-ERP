import Product from '../models/Product.js';
import FinishedGoods from '../models/FinishedGoods.js';
import { createAuditLog } from '../middleware/auditMiddleware.js';

export async function getProducts(req, res) {
  const { search, category } = req.query;
  const filter = {};

  if (search) {
    filter.$or = [
      { product_code: { $regex: search, $options: 'i' } },
      { product_name: { $regex: search, $options: 'i' } },
      { category: { $regex: search, $options: 'i' } }
    ];
  }

  if (category) {
    filter.category = category;
  }

  const products = await Product.find(filter).populate('bom.raw_material_id').sort({ createdAt: -1 });
  res.json({ success: true, data: products });
}

export async function getProductById(req, res) {
  const product = await Product.findById(req.params.id).populate('bom.raw_material_id');

  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found' });
  }

  const inventory = await FinishedGoods.find({ product_id: product._id });

  res.json({
    success: true,
    data: {
      ...product.toObject(),
      inventory
    }
  });
}

export async function createProduct(req, res) {
  const { product_code, product_name, category, unit, selling_price, description, bom } = req.body;

  if (!product_code || !product_name || !category || selling_price === undefined) {
    return res.status(400).json({ success: false, message: 'Missing required product information' });
  }

  const existing = await Product.findOne({ product_code });
  if (existing) {
    return res.status(400).json({ success: false, message: 'Product code already exists' });
  }

  const createdProduct = await Product.create({
    product_code,
    product_name,
    category,
    unit: unit || 'Pcs',
    selling_price,
    description: description || null,
    bom: Array.isArray(bom) ? bom : []
  });

  await createAuditLog(req.user._id, req.user.name, 'PRODUCT_CREATED', `Created product ${product_name} (${product_code}) with BOM`, req.ip);

  res.status(201).json({ success: true, message: 'Product and BOM created successfully', data: createdProduct });
}

export async function updateProduct(req, res) {
  const { id } = req.params;
  const { product_code, product_name, category, unit, selling_price, description, bom } = req.body;

  const updated = await Product.findByIdAndUpdate(
    id,
    { product_code, product_name, category, unit, selling_price, description, bom },
    { new: true }
  );

  if (!updated) {
    return res.status(404).json({ success: false, message: 'Product not found' });
  }

  await createAuditLog(req.user._id, req.user.name, 'PRODUCT_UPDATED', `Updated product ID: ${id}`, req.ip);

  res.json({ success: true, message: 'Product updated successfully', data: updated });
}
