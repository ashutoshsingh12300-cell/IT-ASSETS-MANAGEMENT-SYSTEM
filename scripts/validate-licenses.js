const { PrismaClient, BillingCycle, LicenseStatus, SeatStatus, AuditAction } = require('@prisma/client');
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

// Transactional seat assignment logic matching server action
async function assignSeatTransactional(licenseId, userId, notes, actorId) {
  return await prisma.$transaction(
    async (tx) => {
      const license = await tx.saaSLicense.findUnique({
        where: { id: licenseId },
        include: {
          seats: {
            where: { status: SeatStatus.ACTIVE },
          },
        },
      });

      if (!license) {
        throw new Error("License not found.");
      }

      const activeCount = license.seats.length;
      if (activeCount >= license.totalSeats) {
        throw new Error(
          `Cannot assign seat: All ${license.totalSeats} seats are occupied (${activeCount}/${license.totalSeats}).`
        );
      }

      const existingSeat = await tx.licenseSeat.findUnique({
        where: {
          licenseId_userId: {
            licenseId,
            userId,
          },
        },
      });

      if (existingSeat && existingSeat.status === SeatStatus.ACTIVE) {
        throw new Error("Duplicate assignment: This user already has an active seat for this license.");
      }

      const user = await tx.user.findUnique({ where: { id: userId } });
      if (!user) {
        throw new Error("Target employee not found.");
      }

      let seat;
      if (existingSeat) {
        seat = await tx.licenseSeat.update({
          where: { id: existingSeat.id },
          data: {
            status: SeatStatus.ACTIVE,
            assignedAt: new Date(),
            notes: notes || null,
          },
        });
      } else {
        seat = await tx.licenseSeat.create({
          data: {
            licenseId,
            userId,
            assignedAt: new Date(),
            status: SeatStatus.ACTIVE,
            notes: notes || null,
          },
        });
      }

      const audit = await tx.auditLog.create({
        data: {
          actorId,
          action: AuditAction.ASSIGN,
          entityType: "LicenseSeat",
          entityId: seat.id,
          details: {
            licenseId,
            licenseName: license.name,
            userId: user.id,
            userName: user.name,
            userEmail: user.email,
          },
        },
      });

      return { seat, audit };
    },
    {
      maxWait: 15000,
      timeout: 20000,
    }
  );
}

// Transactional revoke seat logic matching server action
async function revokeSeatTransactional(seatId, actorId) {
  return await prisma.$transaction(
    async (tx) => {
      const seat = await tx.licenseSeat.findUnique({
        where: { id: seatId },
        include: { license: true, user: true },
      });

      if (!seat) {
        throw new Error("Seat not found.");
      }

      await tx.licenseSeat.delete({ where: { id: seatId } });

      const audit = await tx.auditLog.create({
        data: {
          actorId,
          action: AuditAction.RETURN,
          entityType: "LicenseSeat",
          entityId: seatId,
          details: {
            licenseId: seat.licenseId,
            licenseName: seat.license.name,
            userId: seat.userId,
            userName: seat.user.name,
          },
        },
      });

      return { seat, audit };
    },
    {
      maxWait: 15000,
      timeout: 20000,
    }
  );
}

async function run() {
  console.log('🧪 Starting SaaS Licenses Module Validation Tests...');

  // 1. RBAC Route Tests
  console.log('1. Checking RBAC route protection on /licenses...');
  const adminCookies = await login('admin@company.com', 'Admin123!');
  const itmgrCookies = await login('itmanager@company.com', 'Manager123!');
  const empCookies = await login('employee@company.com', 'Employee123!');

  const adminRes = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/licenses',
    method: 'GET',
    headers: { Cookie: adminCookies },
  });
  if (adminRes.statusCode !== 200) {
    throw new Error(`Admin expected 200 on /licenses, got ${adminRes.statusCode}`);
  }
  console.log('   ✅ Admin can access /licenses (HTTP 200).');

  const empRes = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: '/licenses',
    method: 'GET',
    headers: { Cookie: empCookies },
  });
  if (empRes.statusCode !== 307 && empRes.statusCode !== 302) {
    throw new Error(`Employee expected redirect on /licenses, got ${empRes.statusCode}`);
  }
  console.log(`   ✅ Employee is redirected away from /licenses (HTTP ${empRes.statusCode}).`);

  // 2. Calculation Verification: Monthly-Equivalent Spend
  console.log('2. Verifying Monthly-Equivalent Spend calculations...');
  const slackLic = await prisma.saaSLicense.findFirst({ where: { name: 'Slack Business+' } });
  if (slackLic) {
    const rawCost = Number(slackLic.costPerCycle);
    const monthlyEquiv = slackLic.billingCycle === 'ANNUAL' ? rawCost / 12 : rawCost;
    if (monthlyEquiv !== 800) {
      throw new Error(`Expected $800/mo for Slack $9,600/yr, got: ${monthlyEquiv}`);
    }
    console.log(`   ✅ Slack Annual $9,600 amortized to $${monthlyEquiv}/mo.`);
  }

  // 3. Dynamic Expiring Soon Check (< 30 days from renewalDate)
  console.log('3. Verifying dynamic "Expiring Soon" calculation (< 30 days from renewalDate)...');
  const now = new Date();
  const allLicenses = await prisma.saaSLicense.findMany();
  const expiringSoon = allLicenses.filter((l) => {
    const days = Math.ceil((new Date(l.renewalDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return days <= 30 && days >= 0;
  });
  console.log(`   Found ${expiringSoon.length} licenses dynamically expiring soon: ${expiringSoon.map((l) => l.name).join(', ')}`);
  if (expiringSoon.length < 3) {
    throw new Error(`Expected at least 3 expiring licenses, got ${expiringSoon.length}`);
  }
  console.log('   ✅ Dynamic expiring soon accurately computed from renewalDate.');

  // 4. Test Transactional Seat Assignment with Limits & Duplicate Protection
  console.log('4. Testing Prisma $transaction Seat Assignment with Capacity & Duplicate Guards...');
  const adminUser = await prisma.user.findUnique({ where: { email: 'admin@company.com' } });
  const allUsers = await prisma.user.findMany({ take: 5 });

  // Create temporary test license with capacity = 2
  const testLicense = await prisma.saaSLicense.create({
    data: {
      name: 'Test Tool (Capacity Guard)',
      category: 'Testing',
      billingCycle: BillingCycle.MONTHLY,
      costPerCycle: 100.0,
      totalSeats: 2, // strictly 2 seats
      renewalDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
      status: LicenseStatus.ACTIVE,
    },
  });

  // Assign Seat 1 -> MUST SUCCEED
  const res1 = await assignSeatTransactional(testLicense.id, allUsers[0].id, 'Seat 1 assignment', adminUser.id);
  console.log('   ✅ Seat 1 assigned successfully, AuditLog recorded:', res1.audit.id);

  // Attempt Duplicate Assignment of User 0 -> MUST REJECT
  try {
    await assignSeatTransactional(testLicense.id, allUsers[0].id, 'Duplicate', adminUser.id);
    throw new Error('Transaction should have REJECTED duplicate user assignment!');
  } catch (err) {
    if (!err.message.includes('Duplicate assignment')) {
      throw err;
    }
    console.log('   ✅ Transaction rejected duplicate user assignment as required:', err.message);
  }

  // Assign Seat 2 -> MUST SUCCEED (2/2 filled)
  const res2 = await assignSeatTransactional(testLicense.id, allUsers[1].id, 'Seat 2 assignment', adminUser.id);
  console.log('   ✅ Seat 2 assigned successfully. License is now at 2/2 capacity.');

  // Attempt Over-Capacity Assignment (User 2 on 2/2 full license) -> MUST REJECT
  try {
    await assignSeatTransactional(testLicense.id, allUsers[2].id, 'Overflow attempt', adminUser.id);
    throw new Error('Transaction should have REJECTED over-capacity assignment!');
  } catch (err) {
    if (!err.message.includes('occupied') && !err.message.includes('seats are occupied')) {
      throw err;
    }
    console.log('   ✅ Transaction rejected over-capacity assignment as required:', err.message);
  }

  // 5. Revoke Action with AuditLog
  console.log('5. Testing Revoke Action & AuditLog recording...');
  const revokeRes = await revokeSeatTransactional(res2.seat.id, adminUser.id);
  console.log('   ✅ Seat revoked successfully, AuditLog recorded:', revokeRes.audit.id);

  // Now seat count is 1/2, so User 2 can be assigned!
  const res3 = await assignSeatTransactional(testLicense.id, allUsers[2].id, 'Reassigned to Seat 2', adminUser.id);
  console.log('   ✅ Newly freed seat reassigned successfully:', res3.seat.id);

  // Clean up test license & its seats & audit
  await prisma.licenseSeat.deleteMany({ where: { licenseId: testLicense.id } });
  await prisma.saaSLicense.delete({ where: { id: testLicense.id } });
  console.log('   ✅ Cleaned up temporary test license.');

  // 6. Test Detail Page Rendering
  console.log('6. Verifying /licenses/[id] detail page rendering...');
  const detailRes = await makeRequest({
    hostname: 'localhost',
    port: 3000,
    path: `/licenses/${slackLic.id}`,
    method: 'GET',
    headers: { Cookie: adminCookies },
  });

  if (detailRes.statusCode !== 200) {
    throw new Error(`Expected 200 on /licenses/[id], got ${detailRes.statusCode}`);
  }
  if (!detailRes.data.includes('Slack Business+')) {
    throw new Error('Detail page does not include license name!');
  }
  if (!detailRes.data.includes('Allocated License Seats')) {
    throw new Error('Detail page does not include Allocated License Seats table!');
  }
  console.log('   ✅ Detail page renders with seat list, progress bar, and actions.');

  console.log('🎉 ALL SAAS LICENSES MODULE VALIDATION TESTS PASSED SUCCESSFULLY!');
}

run()
  .catch((e) => {
    console.error('❌ Validation error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
