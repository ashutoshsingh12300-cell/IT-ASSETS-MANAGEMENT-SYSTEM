const http = require('http');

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
  const allCookies = [...cookies, ...newCookies]
    .map((c) => c.split(';')[0])
    .join('; ');

  return { res, allCookies };
}

async function getSession(cookieHeader) {
  const res = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/api/auth/session',
    method: 'GET',
    headers: {
      Cookie: cookieHeader,
    },
  });
  return JSON.parse(res.data);
}

async function getDashboard(cookieHeader) {
  const res = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/dashboard',
    method: 'GET',
    headers: {
      Cookie: cookieHeader,
    },
  });
  return res.data;
}

async function run() {
  console.log('🧪 Starting Auth & RBAC Verification Tests...');

  // 1. Admin Login Test
  console.log('1. Testing Admin Login (admin@company.com)...');
  const adminLogin = await login('admin@company.com', 'Admin123!');
  const adminSession = await getSession(adminLogin.allCookies);
  console.log('   Admin Session:', adminSession.user);
  if (adminSession.user?.role !== 'ADMIN') {
    throw new Error(`Expected ADMIN role, got: ${adminSession.user?.role}`);
  }
  console.log('   ✅ Admin role verified in session.');

  // 2. IT Manager Login Test
  console.log('2. Testing IT Manager Login (itmanager@company.com)...');
  const mgrLogin = await login('itmanager@company.com', 'Manager123!');
  const mgrSession = await getSession(mgrLogin.allCookies);
  console.log('   Manager Session:', mgrSession.user);
  if (mgrSession.user?.role !== 'IT_MANAGER') {
    throw new Error(`Expected IT_MANAGER role, got: ${mgrSession.user?.role}`);
  }
  console.log('   ✅ IT_MANAGER role verified in session.');

  // 3. Employee Login Test
  console.log('3. Testing Employee Login (employee@company.com)...');
  const empLogin = await login('employee@company.com', 'Employee123!');
  const empSession = await getSession(empLogin.allCookies);
  console.log('   Employee Session:', empSession.user);
  if (empSession.user?.role !== 'EMPLOYEE') {
    throw new Error(`Expected EMPLOYEE role, got: ${empSession.user?.role}`);
  }
  console.log('   ✅ EMPLOYEE role verified in session.');

  // 4. Invalid Password Test
  console.log('4. Testing Invalid Password Rejection...');
  const badLogin = await login('admin@company.com', 'WrongPassword!');
  const badSession = await getSession(badLogin.allCookies);
  if (badSession?.user) {
    throw new Error('Expected invalid credentials to fail, but got session!');
  }
  console.log('   ✅ Invalid password rejected.');

  // 5. Employee Dashboard Scope Test
  console.log('5. Testing Employee Scoped View (Personal Assets & Seats Only)...');
  const empHtml = await getDashboard(empLogin.allCookies);
  if (!empHtml.includes('Employee Portal')) {
    throw new Error('Employee dashboard does not include Employee Portal header!');
  }
  if (!empHtml.includes('My Assigned Hardware Devices')) {
    throw new Error('Employee dashboard does not show personal assigned hardware devices!');
  }
  if (!empHtml.includes('My SaaS License Seats')) {
    throw new Error('Employee dashboard does not show personal license seats!');
  }
  if (empHtml.includes('Hardware Fleet Lifecycle (50 Laptops)')) {
    throw new Error('Employee should NOT see company-wide 50 laptop fleet breakdown!');
  }
  console.log('   ✅ Employee view successfully scoped to personal devices and seats.');

  // 6. Admin Dashboard Scope Test
  console.log('6. Testing Admin / IT Manager Overview...');
  const adminHtml = await getDashboard(adminLogin.allCookies);
  if (!adminHtml.includes('Executive Operations Dashboard')) {
    throw new Error('Admin dashboard missing global governance header!');
  }
  if (!adminHtml.includes('Total Assets')) {
    throw new Error('Admin dashboard missing Total Assets card!');
  }
  if (!adminHtml.includes('Renewals Due in 30 Days')) {
    throw new Error('Admin dashboard missing renewals due in 30 days alert!');
  }
  console.log('   ✅ Admin view has company-wide operations and metrics.');

  console.log('🎉 ALL AUTH & RBAC VALIDATORS PASSED SUCCESSFULLY!');
}

run().catch((err) => {
  console.error('❌ Validation failed:', err);
  process.exit(1);
});
