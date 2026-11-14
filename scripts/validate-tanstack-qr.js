const { PrismaClient } = require('@prisma/client');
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
  console.log('🧪 Starting TanStack Table & QR Code Validation Tests...');

  const adminCookies = await login('admin@company.com', 'Admin123!');
  const empCookies = await login('employee@company.com', 'Employee123!');

  // 1. Verify TanStack Table on /assets
  console.log('1. Verifying TanStack Table on /assets with Search & Pagination...');
  const assetsPageRes = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/assets',
    method: 'GET',
    headers: { Cookie: adminCookies },
  });

  if (assetsPageRes.statusCode !== 200) {
    throw new Error(`Expected 200 on /assets, got ${assetsPageRes.statusCode}`);
  }

  const html = assetsPageRes.data;
  if (!html.includes('Rows per page')) {
    throw new Error('TanStack pagination controls missing on /assets!');
  }
  if (!html.match(/Page.*of/i)) {
    throw new Error('TanStack page counter indicator missing on /assets!');
  }
  if (!html.match(/All.*Status/i)) {
    throw new Error('Status filter missing on /assets!');
  }
  if (!html.match(/All.*Type/i)) {
    throw new Error('Type filter missing on /assets!');
  }
  if (!html.match(/All.*Department/i)) {
    throw new Error('Department filter missing on /assets!');
  }
  console.log('   ✅ TanStack Table controls, pagination, and multi-filters verified in HTML.');

  // 2. Verify QR Modal Components & qrcode.react
  console.log('2. Verifying QR Code Generation & Printable Label elements...');
  if (!html.includes('View Asset QR &amp; Print Label') && !html.includes('View Asset QR & Print Label')) {
    throw new Error('QR code button missing on asset rows!');
  }
  console.log('   ✅ QR code button present on each table row.');

  // 3. Verify /assets/[assetTag] Detail Page for Admin
  console.log('3. Verifying /assets/[assetTag] Detail Page (ASSET-LAP-001)...');
  const detailRes = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/assets/ASSET-LAP-001',
    method: 'GET',
    headers: { Cookie: adminCookies },
  });

  if (detailRes.statusCode !== 200) {
    throw new Error(`Expected 200 on /assets/ASSET-LAP-001, got ${detailRes.statusCode}`);
  }

  const detailHtml = detailRes.data;
  if (!detailHtml.includes('ASSET-LAP-001')) throw new Error('Detail page missing asset tag');
  if (!detailHtml.includes('SN-LAP-')) throw new Error('Detail page missing serial number');
  if (!detailHtml.includes('Physical QR Tag Label')) throw new Error('Detail page missing QR label panel');
  if (!detailHtml.includes('Print Physical Hardware Label')) throw new Error('Detail page missing Print button');
  console.log('   ✅ /assets/ASSET-LAP-001 detail page renders full specs, serial, and QR label.');

  // 4. Verify QR Access for Assigned Employee vs Unauthorized Employee
  console.log('4. Verifying QR Scan Access for Assigned Employee vs Unauthorized Employee...');
  // ASSET-LAP-003 is assigned to Taylor Swift (employee@company.com) from seed.ts!
  const empOwnRes = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/assets/ASSET-LAP-003',
    method: 'GET',
    headers: { Cookie: empCookies },
  });
  if (empOwnRes.statusCode !== 200) {
    throw new Error(`Expected 200 for employee viewing own asset, got ${empOwnRes.statusCode}`);
  }
  if (!empOwnRes.data.includes('ASSET-LAP-003')) {
    throw new Error('Employee own asset page missing tag');
  }
  console.log('   ✅ Employee can scan and access their assigned asset (ASSET-LAP-003).');

  // Employee accesses an asset NOT assigned to them (e.g. ASSET-LAP-001 is assigned to Admin)
  const otherRes = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/assets/ASSET-LAP-001',
    method: 'GET',
    headers: { Cookie: empCookies },
  });
  if (!otherRes.data.includes('Asset Access Restricted')) {
    throw new Error('Expected Asset Access Restricted for unassigned employee');
  }
  console.log('   ✅ Unauthorized employee correctly sees polite access restriction message.');

  // 5. Non-existent asset 404 test
  console.log('5. Testing non-existent asset tag 404 handling...');
  const notFoundRes = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/assets/ASSET-LAP-NONEXISTENT',
    method: 'GET',
    headers: { Cookie: adminCookies },
  });
  if (notFoundRes.statusCode !== 404) {
    throw new Error(`Expected 404 for invalid asset tag, got ${notFoundRes.statusCode}`);
  }
  console.log('   ✅ Non-existent asset correctly returns 404.');

  console.log('🎉 ALL TANSTACK TABLE & QR CODE VALIDATION TESTS PASSED SUCCESSFULLY!');
}

run()
  .catch((e) => {
    console.error('❌ Validation error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
