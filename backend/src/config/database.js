import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';

import User from '../models/User.js';
import RawMaterial from '../models/RawMaterial.js';
import Product from '../models/Product.js';
import FinishedGoods from '../models/FinishedGoods.js';
import Customer from '../models/Customer.js';
import SalesOrder from '../models/SalesOrder.js';
import ProductionPlan from '../models/ProductionPlan.js';
import AuditLog from '../models/AuditLog.js';

let mongoMemoryServer = null;

export async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/manufacturing_erp';

  try {
    // Attempt standard connection to MongoDB
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
    console.log(`Connected to MongoDB at ${uri}`);
  } catch (err) {
    console.warn(`Standard MongoDB connection failed (${err.message}). Starting in-memory MongoDB server...`);
    mongoMemoryServer = await MongoMemoryServer.create();
    const memoryUri = mongoMemoryServer.getUri();
    await mongoose.connect(memoryUri);
    console.log(`Connected to In-Memory MongoDB at ${memoryUri}`);
  }

  await seedData();
}

export async function seedData() {
  await mongoose.connection.db.dropDatabase();

  const defaultPasswordHash = bcrypt.hashSync('password123', 10);

  // 1. Seed Users (1 for each of 6 roles)
  const users = [
    { name: 'System Admin', email: 'admin@manufacturing.com', role: 'Admin' },
    { name: 'Sarah Sales', email: 'sales@manufacturing.com', role: 'Sales Executive' },
    { name: 'Ian Inventory', email: 'inventory@manufacturing.com', role: 'Inventory Manager' },
    { name: 'Peter Production', email: 'production@manufacturing.com', role: 'Production Manager' },
    { name: 'Quincy Quality', email: 'qc@manufacturing.com', role: 'Quality Inspector' },
    { name: 'David Dispatch', email: 'dispatch@manufacturing.com', role: 'Dispatch Manager' },
  ];

  const createdUsers = [];
  for (const u of users) {
    const userDoc = await User.create({ name: u.name, email: u.email, password_hash: defaultPasswordHash, role: u.role });
    createdUsers.push(userDoc);
  }

  // 2. Seed Raw Materials
  const rawMaterialsData = [
    { material_code: 'RM-PIPE-01', material_name: 'Steel Pipe 1-inch', category: 'Metals', unit: 'Pcs', unit_cost: 15.0, minimum_stock: 100, reorder_level: 200, total_stock: 1500, reserved_quantity: 0, available_quantity: 1500 },
    { material_code: 'RM-SCRW-01', material_name: 'M6 Screw', category: 'Fasteners', unit: 'Pcs', unit_cost: 0.50, minimum_stock: 500, reorder_level: 1000, total_stock: 8000, reserved_quantity: 0, available_quantity: 8000 },
    { material_code: 'RM-CUSH-01', material_name: 'Seat Cushion Foam', category: 'Foam', unit: 'Pcs', unit_cost: 25.0, minimum_stock: 50, reorder_level: 100, total_stock: 600, reserved_quantity: 0, available_quantity: 600 },
    { material_code: 'RM-WOOD-01', material_name: 'Oak Wood Board 4x8', category: 'Timber', unit: 'Pcs', unit_cost: 45.0, minimum_stock: 30, reorder_level: 60, total_stock: 15, reserved_quantity: 0, available_quantity: 15 },
    { material_code: 'RM-PAINT-01', material_name: 'Black Powder Paint', category: 'Chemicals', unit: 'Kg', unit_cost: 12.0, minimum_stock: 20, reorder_level: 40, total_stock: 50, reserved_quantity: 0, available_quantity: 50 },
  ];

  const createdRMs = [];
  for (const rm of rawMaterialsData) {
    const rmDoc = await RawMaterial.create(rm);
    createdRMs.push(rmDoc);
  }

  // 3. Seed Products with BOM
  // Chair = 2 Steel Pipes (RM 0), 8 Screws (RM 1), 1 Seat Cushion (RM 2)
  // Table = 4 Steel Pipes (RM 0), 16 Screws (RM 1), 2 Oak Wood Board (RM 3)
  const productsData = [
    {
      product_code: 'PRD-CHAIR-01',
      product_name: 'Ergonomic Executive Chair',
      category: 'Furniture',
      unit: 'Pcs',
      selling_price: 180.0,
      description: 'High back office chair with steel frame',
      bom: [
        { raw_material_id: createdRMs[0]._id, quantity_required: 2 },
        { raw_material_id: createdRMs[1]._id, quantity_required: 8 },
        { raw_material_id: createdRMs[2]._id, quantity_required: 1 }
      ]
    },
    {
      product_code: 'PRD-TABLE-01',
      product_name: 'Executive Oak Desk',
      category: 'Furniture',
      unit: 'Pcs',
      selling_price: 450.0,
      description: 'Solid oak executive office table',
      bom: [
        { raw_material_id: createdRMs[0]._id, quantity_required: 4 },
        { raw_material_id: createdRMs[1]._id, quantity_required: 16 },
        { raw_material_id: createdRMs[3]._id, quantity_required: 2 }
      ]
    }
  ];

  const createdProducts = [];
  for (const p of productsData) {
    const pDoc = await Product.create(p);
    createdProducts.push(pDoc);
  }

  // 4. Seed Finished Goods Inventory
  await FinishedGoods.create({
    product_id: createdProducts[0]._id,
    batch_number: 'BATCH-2026-001',
    warehouse: 'Finished Goods Warehouse',
    quantity: 50,
    reserved_quantity: 0,
    manufacturing_date: new Date('2026-07-20')
  });

  await FinishedGoods.create({
    product_id: createdProducts[1]._id,
    batch_number: 'BATCH-2026-002',
    warehouse: 'Finished Goods Warehouse',
    quantity: 10,
    reserved_quantity: 0,
    manufacturing_date: new Date('2026-07-22')
  });

  // 5. Seed Customers
  const cust1 = await Customer.create({
    company_name: 'Acme Corporation',
    contact_person: 'John Doe',
    email: 'john@acme.com',
    phone: '+1-555-0199',
    billing_address: '100 Industrial Pkwy, NY',
    shipping_address: '100 Industrial Pkwy, NY',
    gst_number: 'GST29ABCDE1234F1Z5',
    status: 'Active'
  });

  const cust2 = await Customer.create({
    company_name: 'Global Tech Systems',
    contact_person: 'Jane Smith',
    email: 'jane@globaltech.com',
    phone: '+1-555-0244',
    billing_address: '500 Tech Blvd, CA',
    shipping_address: '500 Tech Blvd, CA',
    gst_number: 'GST06GHIJK5678L1Z9',
    status: 'Active'
  });

  // 6. Seed Sample Orders
  const order1 = await SalesOrder.create({
    order_number: 'ORD-2026-001',
    customer_id: cust1._id,
    items: [{ product_id: createdProducts[0]._id, quantity: 20, unit_price: 180.0, total_price: 3600.0 }],
    total_amount: 3600.0,
    expected_delivery_date: new Date('2026-08-10'),
    priority: 'High',
    remarks: 'Urgent office setup',
    status: 'Approved',
    inventory_status: 'FG Reserved',
    created_by: createdUsers[1]._id
  });

  const order2 = await SalesOrder.create({
    order_number: 'ORD-2026-002',
    customer_id: cust2._id,
    items: [{ product_id: createdProducts[0]._id, quantity: 50, unit_price: 180.0, total_price: 9000.0 }],
    total_amount: 9000.0,
    expected_delivery_date: new Date('2026-08-15'),
    priority: 'Medium',
    remarks: 'Standard quarterly order',
    status: 'In Production',
    inventory_status: 'RM Reserved',
    created_by: createdUsers[1]._id
  });

  // 7. Seed Production Plan for Order 2
  await ProductionPlan.create({
    production_order_number: 'PO-2026-001',
    sales_order_id: order2._id,
    product_id: createdProducts[0]._id,
    quantity: 50,
    machine: 'CNC Frame Bending Machine #1',
    shift: 'Day Shift',
    supervisor_id: createdUsers[3]._id,
    start_date: new Date('2026-07-27'),
    end_date: new Date('2026-07-30'),
    stage: 'Manufacturing'
  });

  // 8. Audit Log
  await AuditLog.create({
    user_id: createdUsers[0]._id,
    user_name: 'System Admin',
    action: 'DATABASE_INITIALIZATION',
    details: 'MongoDB database initialized and seeded with sample manufacturing data.',
    ip_address: '127.0.0.1'
  });

  console.log('🌱 MongoDB database seeded successfully.');
}
