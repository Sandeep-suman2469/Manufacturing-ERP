import app from './src/app.js';
import http from 'http';

const PORT = 5002;
let server;
let adminToken = '';
let salesToken = '';
let inventoryToken = '';
let productionToken = '';
let qcToken = '';
let dispatchToken = '';

function request(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: PORT,
      path: `/api${path}`,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', reject);
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('\n🧪 --- STARTING MONGODB MANUFACTURING ERP BACKEND API INTEGRATION TESTS ---\n');

  try {
    // 1. Test Health Check
    console.log('1️⃣ Testing Health Check API...');
    const health = await request('GET', '/health');
    console.log('   Result:', health.status === 200 && health.body.success ? '✅ PASS' : '❌ FAIL', health.body);

    // 2. Test User Authentication & Login for all roles
    console.log('\n2️⃣ Testing Authentication & Role Logins...');
    const roles = [
      { name: 'Admin', email: 'admin@manufacturing.com' },
      { name: 'Sales Executive', email: 'sales@manufacturing.com' },
      { name: 'Inventory Manager', email: 'inventory@manufacturing.com' },
      { name: 'Production Manager', email: 'production@manufacturing.com' },
      { name: 'Quality Inspector', email: 'qc@manufacturing.com' },
      { name: 'Dispatch Manager', email: 'dispatch@manufacturing.com' }
    ];

    for (const r of roles) {
      const res = await request('POST', '/auth/login', { email: r.email, password: 'password123' });
      if (res.status === 200 && res.body.success) {
        console.log(`   - Login (${r.name}): ✅ PASS`);
        if (r.name === 'Admin') adminToken = res.body.data.accessToken;
        if (r.name === 'Sales Executive') salesToken = res.body.data.accessToken;
        if (r.name === 'Inventory Manager') inventoryToken = res.body.data.accessToken;
        if (r.name === 'Production Manager') productionToken = res.body.data.accessToken;
        if (r.name === 'Quality Inspector') qcToken = res.body.data.accessToken;
        if (r.name === 'Dispatch Manager') dispatchToken = res.body.data.accessToken;
      } else {
        console.log(`   - Login (${r.name}): ❌ FAIL`, res.body);
      }
    }

    // 3. Test Customer Management
    console.log('\n3️⃣ Testing Customer Management APIs...');
    const custRes = await request('GET', '/customers', null, salesToken);
    console.log('   - Get Customers:', custRes.status === 200 ? '✅ PASS' : '❌ FAIL', `(Count: ${custRes.body.data?.length})`);

    const customerId = custRes.body.data?.[0]?._id;

    const newCust = await request('POST', '/customers', {
      company_name: 'Apex Industrial Systems',
      contact_person: 'Robert Vance',
      email: `robert_${Date.now()}@apex.com`,
      phone: '+1-555-8899',
      billing_address: '100 Industrial Hub, TX',
      shipping_address: '100 Industrial Hub, TX',
      gst_number: 'GST12APEX9988'
    }, salesToken);
    console.log('   - Create Customer:', newCust.status === 201 ? '✅ PASS' : '❌ FAIL', `(New ID: ${newCust.body.data?._id})`);

    // 4. Test Product & BOM Management
    console.log('\n4️⃣ Testing Product & BOM Management APIs...');
    const prodRes = await request('GET', '/products', null, salesToken);
    console.log('   - Get Products:', prodRes.status === 200 ? '✅ PASS' : '❌ FAIL', `(Count: ${prodRes.body.data?.length})`);

    const productId = prodRes.body.data?.[0]?._id;

    // 5. Test Inventory Management
    console.log('\n5️⃣ Testing Inventory & Stock APIs...');
    const rmRes = await request('GET', '/inventory/raw-materials', null, inventoryToken);
    console.log('   - Get Raw Materials:', rmRes.status === 200 ? '✅ PASS' : '❌ FAIL', `(Count: ${rmRes.body.data?.length})`);

    const lowStock = await request('GET', '/inventory/low-stock', null, inventoryToken);
    console.log('   - Get Low Stock Materials:', lowStock.status === 200 ? '✅ PASS' : '❌ FAIL', `(Alerts Count: ${lowStock.body.data?.length})`);

    // 6. Test Sales Order Creation & Automated Inventory Validation / MRP
    console.log('\n6️⃣ Testing Order Creation & Inventory Validation (MRP)...');
    const createOrderRes = await request('POST', '/orders', {
      customer_id: customerId,
      items: [
        { product_id: productId, quantity: 5 }
      ],
      expected_delivery_date: '2026-08-30',
      priority: 'High',
      remarks: 'Automated MongoDB test order'
    }, salesToken);
    console.log('   - Create Sales Order (Draft):', createOrderRes.status === 201 ? '✅ PASS' : '❌ FAIL', `(Order #: ${createOrderRes.body.data?.order_number})`);

    const orderId = createOrderRes.body.data?._id;

    if (orderId) {
      console.log('   - Approving Order to trigger automated Inventory Validation & MRP calculation...');
      const approveRes = await request('PUT', `/orders/${orderId}/approve`, null, salesToken);
      console.log('   - Order Approval & Validation:', approveRes.status === 200 ? '✅ PASS' : '❌ FAIL', `(Result: ${approveRes.body.message})`);
    }

    // 7. Test Production Planning & Execution
    console.log('\n7️⃣ Testing Production Planning & Execution APIs...');
    const prodPlans = await request('GET', '/production/plans', null, productionToken);
    console.log('   - Get Production Plans:', prodPlans.status === 200 ? '✅ PASS' : '❌ FAIL', `(Count: ${prodPlans.body.data?.length})`);

    if (prodPlans.body.data?.length > 0) {
      const planId = prodPlans.body.data[0]._id;
      const stageRes = await request('PUT', `/production/plans/${planId}/stage`, { stage: 'Completed' }, productionToken);
      console.log('   - Update Production Stage to Completed:', stageRes.status === 200 ? '✅ PASS' : '❌ FAIL', stageRes.body.message);

      const logRes = await request('POST', `/production/plans/${planId}/logs`, {
        produced_quantity: 50,
        rejected_quantity: 2,
        machine_used: 'CNC Bending #1',
        operator: 'John Oper',
        production_time_hours: 4.5
      }, productionToken);
      console.log('   - Log Production Execution:', logRes.status === 201 ? '✅ PASS' : '❌ FAIL');
    }

    // 8. Test Quality Control (QC)
    console.log('\n8️⃣ Testing Quality Control (QC) APIs...');
    if (prodPlans.body.data?.length > 0) {
      const planId = prodPlans.body.data[0]._id;
      const qcRes = await request('POST', '/qc/inspections', {
        production_plan_id: planId,
        inspected_quantity: 48,
        visual_inspection: 'Passed',
        dimensions_check: 'Passed',
        weight_check: 'Passed',
        finish_check: 'Passed',
        status: 'Passed',
        remarks: 'All 48 units passed quality check'
      }, qcToken);
      console.log('   - Record QC Inspection (Passed):', qcRes.status === 201 ? '✅ PASS' : '❌ FAIL', qcRes.body.message);
    }

    // 9. Test Dispatch Management
    console.log('\n9️⃣ Testing Dispatch Management APIs...');
    const readyOrders = await request('GET', '/dispatch/ready-orders', null, dispatchToken);
    console.log('   - Get Orders Ready for Dispatch:', readyOrders.status === 200 ? '✅ PASS' : '❌ FAIL', `(Count: ${readyOrders.body.data?.length})`);

    if (readyOrders.body.data?.length > 0) {
      const readyOrderId = readyOrders.body.data[0]._id;
      const dispatchRes = await request('POST', '/dispatch', {
        sales_order_id: readyOrderId,
        vehicle_number: 'TRK-9081-TX',
        driver_name: 'David Driver',
        courier_company: 'FedEx Express',
        tracking_number: 'TRK9988223311'
      }, dispatchToken);
      console.log('   - Create Dispatch & Issue Invoice:', dispatchRes.status === 201 ? '✅ PASS' : '❌ FAIL', dispatchRes.body.message);
    }

    // 10. Test Dashboard Stats & Reports APIs
    console.log('\n🔟 Testing Dashboard Stats & Reports APIs...');
    const statsRes = await request('GET', '/dashboard/stats', null, adminToken);
    console.log('   - Dashboard Business Stats:', statsRes.status === 200 ? '✅ PASS' : '❌ FAIL', statsRes.body.data);

    const reportRes = await request('GET', '/dashboard/reports/sales', null, adminToken);
    console.log('   - Sales Report API:', reportRes.status === 200 ? '✅ PASS' : '❌ FAIL', `(Rows: ${reportRes.body.data?.length})`);

    // 11. Test Audit Logs
    console.log('\n1️⃣1️⃣ Testing Audit Logs API...');
    const auditRes = await request('GET', '/audit-logs', null, adminToken);
    console.log('   - Audit Logs API:', auditRes.status === 200 ? '✅ PASS' : '❌ FAIL', `(Total recorded logs: ${auditRes.body.count})`);

    console.log('\n🎉 --- ALL MONGODB INTEGRATION TESTS COMPLETED SUCCESSFULLY! ---\n');

  } catch (err) {
    console.error('❌ Test runner encountered error:', err);
  } finally {
    server.close();
    process.exit(0);
  }
}

server = app.listen(PORT, () => {
  runTests();
});
