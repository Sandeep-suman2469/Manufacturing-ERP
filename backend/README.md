# Manufacturing Order Processing & Production Management System - Backend API

A complete, production-grade RESTful API backend built with **Node.js**, **Express.js**, and **SQLite (`better-sqlite3`)** for a **Manufacturing ERP System**. 

The system automates the manufacturing lifecycle across departments: Sales, Inventory, Production Planning, Quality Control (QC), and Dispatch, with complete **Role-Based Access Control (RBAC)**, **JWT authentication with refresh tokens**, **Material Requirement Planning (MRP)** calculations, and **audit logging**.

---

## 🌟 Key Features

### 🔐 1. Authentication & Role-Based Authorization (RBAC)
- **JWT Access Tokens (1 hour expiry) + Refresh Tokens (7 days expiry)** with token rotation and revocation.
- **Password Security**: Password hashing with `bcryptjs`.
- **6 Supported Roles & Permissions**:
  1. **`Admin`**: Full system access across all modules.
  2. **`Sales Executive`**: Customer Management, Order Creation, Order Tracking, Order Approval.
  3. **`Inventory Manager`**: Raw Materials & Finished Goods Inventory Management, Material Issue, Stock Adjustments, Low Stock Reports.
  4. **`Production Manager`**: Production Planning, MRP Calculations, Stage Transitions, Execution Logs.
  5. **`Quality Inspector`**: QC Inspection, Approve/Reject Finished Goods, Rework routing.
  6. **`Dispatch Manager`**: Shipment Planning, Invoice Generation, Dispatch Execution, Delivery Confirmation.

### 🏢 2. Customer Management
- Create, Edit, View Customer Profile with Order History, Active/Inactive status toggle, and Search.
- Tracks: Company Name, Contact Person, Email, Phone, Billing Address, Shipping Address, GST Number.

### 📦 3. Product & Bill of Materials (BOM) Management
- Finished Goods Product Catalog with Selling Price, Category, Unit, and Product Code.
- **Bill of Materials (BOM)**: Maps each finished product to required raw materials and exact quantities (e.g. 1 Chair = 2 Steel Pipes + 8 Screws + 1 Seat Cushion).

### 🏭 4. Inventory Management
- **Raw Materials Tracking**: Minimum Stock Level, Reorder Level, Reserved Quantity, Available Quantity, Unit Cost, Warehouse.
- **Finished Goods Tracking**: Batch Numbers, Warehouse, Quantity, Reserved Quantity, Manufacturing Date.
- **Inventory Transactions Log**: Auto-records all `Purchase`, `Material Issue`, `Production`, `Adjustment`, `Dispatch`, and `Return` movements.
- **Low Stock Alerts**: Real-time alerts for materials below minimum/reorder levels.

### 🛒 5. Sales Order Management & Automated Workflow
- Order Creation with Priority levels (`Low`, `Medium`, `High`, `Urgent`) and items breakdown.
- **Automated Inventory Validation upon Order Approval**:
  - **If Finished Goods Available**: Automatically reserves Finished Goods stock and transitions order status directly to `Ready for Dispatch` (skipping production).
  - **If Finished Goods Insufficient**: Performs **Material Requirement Planning (MRP)** calculation using Product BOM.
    - If Raw Materials are available: Reserves Raw Materials and transitions order to `Production Planned` for manufacturing.
    - If Raw Material Shortage occurs: Flags order with `Stock Shortage` alert for procurement.

### ⚙️ 6. Production Planning & Execution
- Create Production Plans assigning Machine, Shift, Supervisor, Schedule (Start/End Date).
- **Manufacturing Stage Progression**: `Planned` ➔ `Material Issued` (deducts raw materials from inventory) ➔ `Manufacturing` ➔ `Assembly` ➔ `Packaging` ➔ `Completed`.
- **Execution Tracking**: Produced Quantity, Rejected Quantity, Machine Used, Operator Name, Production Time (Hours).

### 🔍 7. Quality Control (QC)
- Inspection of completed production lots: Visual Inspection, Dimensions, Weight, Finish, Remarks.
- **QC Decisions**:
  - **`Passed`**: Automatically creates/adds Finished Goods inventory batch, logs production transaction, and updates order status to `Ready for Dispatch`.
  - **`Failed` / `Rework Required`**: Automatically routes order/production stage back to `Manufacturing` with inspector notes.

### 🚚 8. Dispatch Management
- List orders ready for dispatch.
- Generate Dispatch record with Vehicle Number, Driver Name, Courier Service, Tracking Number.
- **Automated Invoice & Inventory Settlement**: Generates unique Invoice Number (`INV-YYYY-XXXX`) and automatically deducts Finished Goods inventory upon dispatch.
- Delivery Confirmation (`Delivered`).

### 📊 9. Dashboard Statistics & Reports
- **Real-time Business Statistics**: Total Orders, Pending Orders, Running Production, Low Stock Alert Count, Total Inventory Value ($), Ready for Dispatch Count, Revenue Summary ($), Today's Production output.
- **Comprehensive Reports APIs**: Sales Report, Inventory Report, Production Report, Material Consumption Report, Dispatch Report, Low Stock Report.

### 📝 10. Activity Audit Logs
- Automated logging of critical user activities (Logins, Order Creation, Stock Updates, Stage Changes, QC Inspections, Dispatches) containing User ID, User Name, Action, IP Address, Details, and Timestamps.

---

## 🛠️ Getting Started & Installation

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher

### Step 1: Clone / Access Directory
```bash
cd C:\Users\Asus\.gemini\antigravity\scratch\manufacturing-erp-backend
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Start Server
```bash
npm start
```
The server will start on `http://localhost:5000` and automatically initialize the SQLite database with seed data!

---

## 🔑 Demo Login Credentials (Pre-seeded)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@manufacturing.com` | `password123` |
| **Sales Executive** | `sales@manufacturing.com` | `password123` |
| **Inventory Manager** | `inventory@manufacturing.com` | `password123` |
| **Production Manager** | `production@manufacturing.com` | `password123` |
| **Quality Inspector** | `qc@manufacturing.com` | `password123` |
| **Dispatch Manager** | `dispatch@manufacturing.com` | `password123` |

---

## 🧪 Running Automated API Integration Tests

Run the complete integration test suite to verify all endpoints, RBAC permissions, and automated workflows:

```bash
npm test
```

---

## 📡 API Reference Endpoint Summary

### Auth
- `POST /api/auth/login` - Authenticate user & get JWT tokens
- `POST /api/auth/refresh` - Refresh access token
- `GET /api/auth/me` - Get current user profile
- `POST /api/auth/logout` - Logout & revoke refresh token

### Customers
- `GET /api/customers` - List customers (Filter by search, status)
- `GET /api/customers/:id` - Customer profile & order history
- `POST /api/customers` - Create customer (Sales/Admin)
- `PUT /api/customers/:id` - Update customer details
- `PATCH /api/customers/:id/status` - Toggle active/inactive status

### Products & BOM
- `GET /api/products` - List finished products with BOM
- `GET /api/products/:id` - Get product details
- `POST /api/products` - Create product & BOM (Inventory/Admin)
- `PUT /api/products/:id` - Update product & BOM

### Inventory
- `GET /api/inventory/raw-materials` - List raw materials & stock
- `POST /api/inventory/raw-materials` - Add raw material
- `POST /api/inventory/raw-materials/:id/stock` - Adjust stock (Purchase/Issue/Return)
- `GET /api/inventory/finished-goods` - List finished goods inventory batches
- `POST /api/inventory/finished-goods` - Add finished goods batch
- `GET /api/inventory/transactions` - Inventory transaction history
- `GET /api/inventory/low-stock` - Low stock alerts

### Sales Orders
- `GET /api/orders` - List sales orders (Filter by status/priority)
- `GET /api/orders/:id` - Get order details, items, production & dispatch history
- `POST /api/orders` - Create sales order (Sales/Admin)
- `PUT /api/orders/:id` - Update sales order
- `PUT /api/orders/:id/approve` - Approve order & trigger automated inventory validation / MRP
- `POST /api/orders/:id/cancel` - Cancel order

### Production Planning & Execution
- `GET /api/production/plans` - List production plans
- `POST /api/production/plans` - Create production plan (Production/Admin)
- `PUT /api/production/plans/:id/stage` - Advance stage (Planned ➔ Material Issued ➔ Manufacturing ➔ Assembly ➔ Packaging ➔ Completed)
- `POST /api/production/plans/:id/logs` - Log execution metrics (Produced/Rejected qty, operator, time)
- `GET /api/production/mrp-check/:orderId` - Check order material requirements & shortages

### Quality Control (QC)
- `GET /api/qc/inspections` - List QC inspections
- `POST /api/qc/inspections` - Submit QC inspection (Passed/Failed/Rework)

### Dispatch Management
- `GET /api/dispatch/ready-orders` - List orders ready for dispatch
- `GET /api/dispatch` - List dispatch records
- `POST /api/dispatch` - Create dispatch, issue invoice & deduct FG inventory
- `PUT /api/dispatch/:id/deliver` - Mark order as delivered

### Dashboard & Reports
- `GET /api/dashboard/stats` - Overall business statistics
- `GET /api/dashboard/reports/:type` - Reports (`sales`, `inventory`, `production`, `material-consumption`, `dispatch`, `low-stock`)

### Audit Logs
- `GET /api/audit-logs` - View activity audit logs
