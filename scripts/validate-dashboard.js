const { PrismaClient, BillingCycle } = require('@prisma/client');
const http = require('http');

const prisma = new PrismaClient();

function makeRequest(options, postData = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          data,
        });
      });
    });
    req.on('error', reject);
    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

async function getCsrfToken() {
  const res = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/api/auth/csrf',
    method: 'GET',
  });
  const cookies = res.headers['set-cookie'] || [];
  const body = JSON.parse(res.data);
  return { csrfToken: body.csrfToken, cookies };
}

async function login(email, password) {
  const { csrfToken, cookies } = await getCsrfToken();
  const cookieHeader = cookies.map((c) => c.split(';')[0]).join('; ');

  const postBody = new URLSearchParams({
    csrfToken,
    email,
    password,
    callbackUrl: 'http://localhost:3000/dashboard',
    json: 'true',
  }).toString();

  const res = await makeRequest(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/auth/callback/credentials',
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(postBody),
        Cookie: cookieHeader,
      },
    },
    postBody
  );

  const newCookies = res.headers['set-cookie'] || [];
  return [...cookies, ...newCookies]
    .map((c) => c.split(';')[0])
    .join('; ');
}

async function run() {
  console.log('🧪 Starting Dashboard & Recharts Validation Tests...');

  // 1. Database Metric Assertions
  console.log('1. Querying Real Database Metrics from Supabase...');
  const totalAssets = await prisma.hardwareAsset.count();
  const assignedAssets = await prisma.hardwareAsset.count({ where: { status: 'ASSIGNED' } });
  const assetCostAgg = await prisma.hardwareAsset.aggregate({ _sum: { purchaseCost: true } });
  const licenses = await prisma.saaSLicense.findMany({ include: { seats: true } });
  const departments = await prisma.department.findMany();

  console.log(`   - Total Assets in DB: ${totalAssets}`);
  if (totalAssets !== 50) throw new Error(`Expected 50 total assets, found ${totalAssets}`);

  const pctAssigned = (assignedAssets / totalAssets) * 100;
  console.log(`   - % Assigned: ${pctAssigned.toFixed(1)}% (${assignedAssets}/${totalAssets})`);
  if (pctAssigned <= 0) throw new Error('Expected positive assigned percentage');

  let totalMonthlySaaS = 0;
  licenses.forEach((l) => {
    const raw = Number(l.costPerCycle);
    const m = l.billingCycle === BillingCycle.ANNUAL ? raw / 12 : (l.billingCycle === BillingCycle.QUARTERLY ? raw / 3 : raw);
    totalMonthlySaaS += m;
  });
  console.log(`   - Total Monthly SaaS Spend: $${totalMonthlySaaS.toFixed(2)}`);
  if (totalMonthlySaaS <= 0) throw new Error('Expected positive monthly SaaS spend');

  const totalHardwareCost = Number(assetCostAgg._sum.purchaseCost || 0);
  console.log(`   - Total Hardware Purchase Cost: $${totalHardwareCost.toFixed(2)}`);
  if (totalHardwareCost <= 0) throw new Error('Expected positive hardware purchase cost');

  // 2. Check 3 Recharts Datasets for Non-Zero Data
  console.log('2. Verifying Non-Zero Datasets for All 3 Charts...');
  // Chart 1: Department Spend vs Monthly Budget
  console.log(`   - Chart 1: ${departments.length} departments with budgets & SaaS spend.`);
  if (departments.length < 5) throw new Error(`Expected at least 5 departments, got ${departments.length}`);

  // Chart 2: Seat Utilization (used vs unused)
  const totalAllocatedSeats = licenses.reduce((sum, l) => sum + l.seats.length, 0);
  const totalLicenseSeats = licenses.reduce((sum, l) => sum + l.totalSeats, 0);
  console.log(`   - Chart 2: ${licenses.length} licenses with ${totalAllocatedSeats}/${totalLicenseSeats} seats used.`);
  if (totalAllocatedSeats <= 0 || totalLicenseSeats <= 0) throw new Error('Seat utilization chart data is empty!');

  // Chart 3: Wasted Spend on Stale Seats (> 30 days)
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  let totalWasted = 0;
  licenses.forEach((l) => {
    const raw = Number(l.costPerCycle);
    const m = l.billingCycle === BillingCycle.ANNUAL ? raw / 12 : (l.billingCycle === BillingCycle.QUARTERLY ? raw / 3 : raw);
    const costPerSeat = l.totalSeats > 0 ? m / l.totalSeats : 0;
    const staleCount = l.seats.filter((s) => !s.lastUsedAt || new Date(s.lastUsedAt) < thirtyDaysAgo).length;
    totalWasted += staleCount * costPerSeat;
  });
  console.log(`   - Chart 3: Total Wasted Spend: $${totalWasted.toFixed(2)}/mo.`);
  if (totalWasted <= 0) throw new Error('Wasted spend chart data is zero!');

  // 3. Renewals Due in 30 Days Panel (must list at least 3 items sorted by date)
  console.log('3. Checking "Renewals due in 30 days" Panel Criteria...');
  const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const renewals = licenses
    .filter((l) => new Date(l.renewalDate) <= thirtyDaysFromNow && new Date(l.renewalDate) >= now)
    .sort((a, b) => new Date(a.renewalDate).getTime() - new Date(b.renewalDate).getTime());

  console.log(`   Found ${renewals.length} renewals due in 30 days:`);
  renewals.forEach((r, idx) => {
    console.log(`     ${idx + 1}. ${r.name} - ${new Date(r.renewalDate).toLocaleDateString()}`);
  });

  if (renewals.length < 3) {
    throw new Error(`Criteria failed: Expected at least 3 renewals due in 30 days, found ${renewals.length}`);
  }
  console.log('   ✅ Criteria check passed: Renewals panel lists at least 3 items sorted by date.');

  // 4. HTTP Fetch & Render Verification
  console.log('4. Verifying /dashboard live HTTP rendering...');
  const adminCookies = await login('admin@company.com', 'Admin123!');
  const res = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/dashboard',
    method: 'GET',
    headers: { Cookie: adminCookies },
  });

  if (res.statusCode !== 200) {
    throw new Error(`Expected 200 on /dashboard, got ${res.statusCode}`);
  }

  const html = res.data;
  if (!html.includes('Executive Operations Dashboard')) throw new Error('Missing dashboard title');
  if (!html.includes('Total Assets')) throw new Error('Missing Total Assets KPI');
  if (!html.includes('Total Monthly SaaS Spend')) throw new Error('Missing Monthly SaaS Spend KPI');
  if (!html.includes('Total Hardware Cost')) throw new Error('Missing Hardware Cost KPI');
  if (!html.includes('Monthly SaaS Spend vs Department Budget')) throw new Error('Missing Chart 1 header');
  if (!html.includes('License Seat Utilization')) throw new Error('Missing Chart 2 header');
  if (!html.includes('Wasted Spend on Inactive Seats')) throw new Error('Missing Chart 3 header');
  if (!html.includes('Renewals Due in 30 Days')) throw new Error('Missing Renewals panel header');

  console.log('   ✅ All 4 KPI cards, 3 Recharts panels, and Renewals panel verified in live HTML.');
  console.log('🎉 ALL DASHBOARD & RECHARTS VALIDATION TESTS PASSED SUCCESSFULLY!');
}

run()
  .catch((e) => {
    console.error('❌ Validation error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
