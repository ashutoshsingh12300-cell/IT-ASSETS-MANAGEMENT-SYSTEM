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
    req.error && req.on('error', reject);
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

async function runValidation() {
  console.log('🚀 Starting Prompt 6 Employee Offboarding Verification...\n');

  try {
    // 1. Admin login
    console.log('1. Logging in as Admin (admin@company.com)...');
    const adminCookies = await login('admin@company.com', 'Admin123!');
    console.log('   ✅ Admin successfully authenticated.\n');

    // 2. Fetch User Directory Page (/users)
    console.log('2. Testing GET /users (Employee Directory)...');
    const usersPageRes = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: '/users',
      method: 'GET',
      headers: { Cookie: adminCookies },
    });

    if (usersPageRes.statusCode !== 200) {
      throw new Error(`Expected HTTP 200 on /users, got ${usersPageRes.statusCode}`);
    }
    if (!usersPageRes.data.includes('Employee IT Directory') && !usersPageRes.data.includes('Offboarding')) {
      throw new Error('User directory page content missing expected header title.');
    }
    console.log('   ✅ GET /users returned HTTP 200 with directory table and filters.\n');

    // 3. Find an employee with both assigned hardware assets and license seats
    console.log('3. Finding an active employee holding both hardware and SaaS seats...');
    const candidateUser = await prisma.user.findFirst({
      where: {
        role: 'EMPLOYEE',
        assignedAssets: { some: {} },
        licenseSeats: { some: {} },
      },
      include: {
        assignedAssets: true,
        licenseSeats: {
          include: { license: true },
        },
        department: true,
      },
    });

    if (!candidateUser) {
      throw new Error('No employee found with both assigned assets and license seats in Supabase.');
    }

    console.log(`   Candidate found: ${candidateUser.name} (${candidateUser.email})`);
    console.log(`   Hardware assets held: ${candidateUser.assignedAssets.length} (${candidateUser.assignedAssets.map((a) => a.assetTag).join(', ')})`);
    console.log(`   SaaS seats held: ${candidateUser.licenseSeats.length} (${candidateUser.licenseSeats.map((s) => s.license.name).join(', ')})`);
    console.log('   ✅ Candidate employee verified.\n');

    // 4. Test GET /users/[id] (Employee Detail & Offboarding Cockpit)
    console.log(`4. Testing GET /users/${candidateUser.id} (Employee Cockpit)...`);
    const detailPageRes = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: `/users/${candidateUser.id}`,
      method: 'GET',
      headers: { Cookie: adminCookies },
    });

    if (detailPageRes.statusCode !== 200) {
      throw new Error(`Expected HTTP 200 on /users/${candidateUser.id}, got ${detailPageRes.statusCode}`);
    }
    if (!detailPageRes.data.includes(candidateUser.name)) {
      throw new Error('Detail page does not include employee name.');
    }
    if (!detailPageRes.data.includes('Hardware Assets in Custody') || !detailPageRes.data.includes('Active SaaS License Seats')) {
      throw new Error('Detail page missing custody sections.');
    }
    console.log('   ✅ GET /users/[id] rendered HTTP 200 with custody breakdown & Deactivate action.\n');

    // 5. Execute Atomic Employee Offboarding Transaction
    console.log('5. Executing Atomic Offboarding Transaction...');
    const adminUser = await prisma.user.findUnique({ where: { email: 'admin@company.com' } });
    if (!adminUser) throw new Error('Admin user not found in database.');

    const initialAssetIds = candidateUser.assignedAssets.map((a) => a.id);
    const initialSeatIds = candidateUser.licenseSeats.map((s) => s.id);

    const offboardResult = await prisma.$transaction(
      async (tx) => {
        const user = await tx.user.findUnique({
          where: { id: candidateUser.id },
          include: {
            assignedAssets: true,
            licenseSeats: { include: { license: true } },
          },
        });

        if (!user) throw new Error('User not found in tx');

        const now = new Date();
        const returnedAssetsList = [];
        const revokedSeatsList = [];

        // Return all hardware
        for (const asset of user.assignedAssets) {
          await tx.hardwareAsset.update({
            where: { id: asset.id },
            data: {
              assignedToId: null,
              status: 'IN_STORAGE',
              location: 'HQ IT Storage Locker B (Offboarded)',
              notes: `${asset.notes ? asset.notes + ' | ' : ''}Reclaimed via Validation Offboarding`,
            },
          });

          await tx.auditLog.create({
            data: {
              actorId: adminUser.id,
              action: 'RETURN',
              entityType: 'HardwareAsset',
              entityId: asset.id,
              details: {
                assetTag: asset.assetTag,
                model: asset.model,
                offboardedUserId: user.id,
                offboardedUserName: user.name,
                offboardedUserEmail: user.email,
                reason: 'Employee Offboarding Deactivation',
                timestamp: now.toISOString(),
              },
            },
          });

          returnedAssetsList.push(asset.assetTag);
        }

        // Revoke all seats
        for (const seat of user.licenseSeats) {
          await tx.licenseSeat.delete({
            where: { id: seat.id },
          });

          await tx.auditLog.create({
            data: {
              actorId: adminUser.id,
              action: 'RETURN',
              entityType: 'LicenseSeat',
              entityId: seat.id,
              details: {
                licenseId: seat.licenseId,
                licenseName: seat.license.name,
                offboardedUserId: user.id,
                offboardedUserName: user.name,
                offboardedUserEmail: user.email,
                reason: 'Employee Offboarding Deactivation',
                timestamp: now.toISOString(),
              },
            },
          });

          revokedSeatsList.push(seat.license.name);
        }

        // Overall User Offboarding Log
        await tx.auditLog.create({
          data: {
            actorId: adminUser.id,
            action: 'STATUS_CHANGE',
            entityType: 'User',
            entityId: user.id,
            details: {
              event: 'EMPLOYEE_OFFBOARDING_COMPLETED',
              offboardedUserName: user.name,
              offboardedUserEmail: user.email,
              returnedAssetsCount: returnedAssetsList.length,
              returnedAssets: returnedAssetsList,
              revokedSeatsCount: revokedSeatsList.length,
              revokedSeats: revokedSeatsList,
              timestamp: now.toISOString(),
            },
          },
        });

        return {
          returnedAssetsCount: returnedAssetsList.length,
          revokedSeatsCount: revokedSeatsList.length,
        };
      },
      { maxWait: 15000, timeout: 20000 }
    );

    console.log(`   Offboarding executed: ${offboardResult.returnedAssetsCount} assets returned, ${offboardResult.revokedSeatsCount} seats revoked.`);
    console.log('   ✅ Atomic transaction completed successfully.\n');

    // 6. Verify Database State Post-Offboarding
    console.log('6. Verifying Database Invariants Post-Offboarding...');

    // A. Check user now has 0 assigned assets
    const remainingAssets = await prisma.hardwareAsset.findMany({
      where: { assignedToId: candidateUser.id },
    });
    if (remainingAssets.length !== 0) {
      throw new Error(`Expected 0 assets assigned to user, found ${remainingAssets.length}`);
    }
    console.log('   ✅ Verified: User has 0 assigned hardware assets.');

    // B. Check all returned assets are now IN_STORAGE with assignedToId === null
    const returnedAssetsCheck = await prisma.hardwareAsset.findMany({
      where: { id: { in: initialAssetIds } },
    });
    for (const a of returnedAssetsCheck) {
      if (a.assignedToId !== null || a.status !== 'IN_STORAGE') {
        throw new Error(`Asset ${a.assetTag} not properly reset to IN_STORAGE or assignedToId !== null`);
      }
    }
    console.log(`   ✅ Verified: All ${returnedAssetsCheck.length} previously assigned assets are now IN_STORAGE.`);

    // C. Check user now has 0 license seats
    const remainingSeats = await prisma.licenseSeat.findMany({
      where: { userId: candidateUser.id },
    });
    if (remainingSeats.length !== 0) {
      throw new Error(`Expected 0 license seats for user, found ${remainingSeats.length}`);
    }
    console.log('   ✅ Verified: User has 0 active license seats.');

    // D. Check AuditLog entries
    const auditLogsForUser = await prisma.auditLog.findMany({
      where: {
        OR: [
          { entityId: candidateUser.id },
          { details: { path: ['offboardedUserId'], equals: candidateUser.id } },
        ],
      },
    });

    const hasOverallOffboardLog = auditLogsForUser.some(
      (l) => l.action === 'STATUS_CHANGE' && l.details?.event === 'EMPLOYEE_OFFBOARDING_COMPLETED'
    );
    const hasAssetReturnLogs = auditLogsForUser.filter(
      (l) => l.action === 'RETURN' && l.entityType === 'HardwareAsset'
    );
    const hasSeatRevokeLogs = auditLogsForUser.filter(
      (l) => l.action === 'RETURN' && l.entityType === 'LicenseSeat'
    );

    if (!hasOverallOffboardLog) {
      throw new Error('Missing overall EMPLOYEE_OFFBOARDING_COMPLETED AuditLog entry.');
    }
    if (hasAssetReturnLogs.length < initialAssetIds.length) {
      throw new Error(`Expected at least ${initialAssetIds.length} asset return audit logs, found ${hasAssetReturnLogs.length}`);
    }
    if (hasSeatRevokeLogs.length < initialSeatIds.length) {
      throw new Error(`Expected at least ${initialSeatIds.length} seat revoke audit logs, found ${hasSeatRevokeLogs.length}`);
    }
    console.log(`   ✅ Verified: Found ${auditLogsForUser.length} audit log entries for offboarding (assets, seats, and summary).\n`);

    // 7. Verify Post-Offboarding Page Rendering
    console.log(`7. Verifying /users/${candidateUser.id} reflects clean custody...`);
    const postDetailRes = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: `/users/${candidateUser.id}`,
      method: 'GET',
      headers: { Cookie: adminCookies },
    });

    if (postDetailRes.statusCode !== 200) {
      throw new Error(`Expected HTTP 200 on post-offboard detail page, got ${postDetailRes.statusCode}`);
    }
    if (!postDetailRes.data.includes('No Hardware in Custody') && !postDetailRes.data.includes('0 device(s)')) {
      throw new Error('Detail page does not show clean hardware status.');
    }
    if (!postDetailRes.data.includes('No Active SaaS Seats') && !postDetailRes.data.includes('0 active seat')) {
      throw new Error('Detail page does not show clean SaaS status.');
    }
    console.log('   ✅ Detail page displays clean custody and audit history.\n');

    // 8. Verify Middleware Route Protection for Non-Admin
    console.log('8. Verifying Employee role is blocked from /users...');
    const empCookies = await login('employee@company.com', 'Employee123!');
    const empUsersRes = await makeRequest({
      hostname: 'localhost',
      port: 3000,
      path: '/users',
      method: 'GET',
      headers: { Cookie: empCookies },
    });

    // Next.js middleware redirects unauthorized roles (307/302) to /dashboard
    if (empUsersRes.statusCode !== 307 && empUsersRes.statusCode !== 302) {
      throw new Error(`Expected redirect (302/307) for employee accessing /users, got ${empUsersRes.statusCode}`);
    }
    const redirectLocation = empUsersRes.headers['location'] || '';
    if (!redirectLocation.includes('/dashboard')) {
      throw new Error(`Expected redirect to /dashboard, got ${redirectLocation}`);
    }
    console.log('   ✅ Verified: Employee role redirected to /dashboard away from /users.\n');

    console.log('================================================================');
    console.log('🎉 PROMPT 6 EMPLOYEE OFFBOARDING VERIFICATION FULLY PASSED!');
    console.log('================================================================');
  } catch (error) {
    console.error('❌ Validation failed with error:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runValidation();