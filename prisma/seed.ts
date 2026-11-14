import { PrismaClient, UserRole, AssetType, AssetStatus, BillingCycle, LicenseStatus, SeatStatus, MaintenanceType, MaintenanceStatus, AuditAction } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // 1. Clean existing records in reverse dependency order
  await prisma.auditLog.deleteMany();
  await prisma.maintenanceLog.deleteMany();
  await prisma.licenseSeat.deleteMany();
  await prisma.hardwareAsset.deleteMany();
  await prisma.saaSLicense.deleteMany();
  await prisma.user.deleteMany();
  await prisma.vendor.deleteMany();
  await prisma.department.deleteMany();

  console.log('🧹 Cleaned existing database tables.');

  // 2. Seed 5 Departments (with monthlyBudget)
  const departmentsData = [
    { name: 'Engineering', code: 'ENG', costCenter: 'CC-ENG-101', monthlyBudget: 6000.00 },
    { name: 'Product & Design', code: 'PRD', costCenter: 'CC-PRD-201', monthlyBudget: 800.00 },
    { name: 'Sales & Marketing', code: 'MKT', costCenter: 'CC-MKT-301', monthlyBudget: 1200.00 },
    { name: 'Finance & Legal', code: 'FIN', costCenter: 'CC-FIN-401', monthlyBudget: 1500.00 },
    { name: 'Human Resources', code: 'HR', costCenter: 'CC-HR-501', monthlyBudget: 400.00 },
  ];

  const departments: Record<string, any> = {};
  for (const dept of departmentsData) {
    const created = await prisma.department.create({ data: dept });
    departments[dept.code] = created;
  }
  console.log(`✅ Seeded ${Object.keys(departments).length} departments.`);

  // 3. Seed 12 Vendors (Hardware + Software)
  const vendorsData = [
    { name: 'Apple Inc.', contactName: 'Enterprise Sales', email: 'business@apple.com', website: 'https://apple.com' },
    { name: 'Dell Technologies', contactName: 'David Miller', email: 'sales@dell.com', website: 'https://dell.com' },
    { name: 'Lenovo Group', contactName: 'Sarah Zhang', email: 'commercial@lenovo.com', website: 'https://lenovo.com' },
    { name: 'HP Enterprise', contactName: 'Robert Vance', email: 'enterprise@hp.com', website: 'https://hp.com' },
    { name: 'Samsung Electronics', contactName: 'Enterprise B2B', email: 'b2b@samsung.com', website: 'https://samsung.com' },
    { name: 'Cisco Systems', contactName: 'Networks Team', email: 'licensing@cisco.com', website: 'https://cisco.com' },
    { name: 'Google Cloud & Workspace', contactName: 'Google Cloud Sales', email: 'support@google.com', website: 'https://workspace.google.com' },
    { name: 'Slack Technologies', contactName: 'Customer Success', email: 'feedback@slack.com', website: 'https://slack.com' },
    { name: 'Microsoft Corporation', contactName: 'M365 Licensing', email: 'ms365@microsoft.com', website: 'https://microsoft.com' },
    { name: 'GitHub (Microsoft)', contactName: 'GitHub Enterprise Team', email: 'sales@github.com', website: 'https://github.com' },
    { name: 'Figma Inc.', contactName: 'Design Systems Ops', email: 'sales@figma.com', website: 'https://figma.com' },
    { name: 'Zoom Video Communications', contactName: 'Zoom Business', email: 'business@zoom.us', website: 'https://zoom.us' },
    { name: '1Password', contactName: 'Enterprise Security', email: 'sales@1password.com', website: 'https://1password.com' },
    { name: 'Datadog', contactName: 'Cloud Monitoring Sales', email: 'sales@datadoghq.com', website: 'https://datadoghq.com' },
    { name: 'HubSpot', contactName: 'Growth CRM Team', email: 'sales@hubspot.com', website: 'https://hubspot.com' },
    { name: 'Notion', contactName: 'Workspaces Ops', email: 'enterprise@makenotion.com', website: 'https://notion.so' },
  ];

  const vendors: Record<string, any> = {};
  for (const v of vendorsData) {
    const created = await prisma.vendor.create({ data: v });
    vendors[v.name] = created;
  }
  console.log(`✅ Seeded ${Object.keys(vendors).length} vendors.`);

  // 4. Seed 3 Demo Users + 25 Additional Employees
  const adminPassword = await bcrypt.hash('Admin123!', 10);
  const managerPassword = await bcrypt.hash('Manager123!', 10);
  const employeePassword = await bcrypt.hash('Employee123!', 10);

  // 3 Demo Users
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@company.com',
      name: 'Alex Morgan (Admin)',
      passwordHash: adminPassword,
      role: UserRole.ADMIN,
      jobTitle: 'Director of IT & Infrastructure',
      departmentId: departments['ENG'].id,
    },
  });

  const managerUser = await prisma.user.create({
    data: {
      email: 'itmanager@company.com',
      name: 'Jordan Lee (IT Manager)',
      passwordHash: managerPassword,
      role: UserRole.IT_MANAGER,
      jobTitle: 'IT Operations Manager',
      departmentId: departments['ENG'].id,
    },
  });

  const employeeDemoUser = await prisma.user.create({
    data: {
      email: 'employee@company.com',
      name: 'Taylor Brooks (Employee)',
      passwordHash: employeePassword,
      role: UserRole.EMPLOYEE,
      jobTitle: 'Senior Product Designer',
      departmentId: departments['PRD'].id,
    },
  });

  // 25 Additional Employees
  const staffData = [
    // Engineering (7)
    { name: 'Evelyn Reed', email: 'evelyn.reed@company.com', jobTitle: 'Principal Software Engineer', dept: 'ENG' },
    { name: 'Liam Chen', email: 'liam.chen@company.com', jobTitle: 'DevOps / SRE Lead', dept: 'ENG' },
    { name: 'Marcus Johnson', email: 'marcus.j@company.com', jobTitle: 'Backend Tech Lead', dept: 'ENG' },
    { name: 'Aria Patel', email: 'aria.patel@company.com', jobTitle: 'Senior Frontend Engineer', dept: 'ENG' },
    { name: 'Noah Kim', email: 'noah.kim@company.com', jobTitle: 'Full-Stack Developer', dept: 'ENG' },
    { name: 'Sophia Kowalski', email: 'sophia.k@company.com', jobTitle: 'QA Automation Engineer', dept: 'ENG' },
    { name: 'Lucas Rossi', email: 'lucas.rossi@company.com', jobTitle: 'Security Engineer', dept: 'ENG' },

    // Product & Design (5)
    { name: 'Chloe Martin', email: 'chloe.m@company.com', jobTitle: 'Director of Product', dept: 'PRD' },
    { name: 'Ethan Wright', email: 'ethan.w@company.com', jobTitle: 'Staff UX Researcher', dept: 'PRD' },
    { name: 'Maya Lin', email: 'maya.lin@company.com', jobTitle: 'UI/UX Visual Designer', dept: 'PRD' },
    { name: 'Oliver Davis', email: 'oliver.d@company.com', jobTitle: 'Technical Product Manager', dept: 'PRD' },
    { name: 'Zoe Becker', email: 'zoe.b@company.com', jobTitle: 'Product Operations Specialist', dept: 'PRD' },

    // Sales & Marketing (5)
    { name: 'Harper Brown', email: 'harper.b@company.com', jobTitle: 'VP of Global Sales', dept: 'MKT' },
    { name: 'Daniel Garcia', email: 'daniel.g@company.com', jobTitle: 'Enterprise Account Executive', dept: 'MKT' },
    { name: 'Isabella Silva', email: 'isabella.s@company.com', jobTitle: 'Growth Marketing Lead', dept: 'MKT' },
    { name: 'James Wilson', email: 'james.w@company.com', jobTitle: 'Customer Success Manager', dept: 'MKT' },
    { name: 'Mia Martinez', email: 'mia.m@company.com', jobTitle: 'Content & Brand Strategist', dept: 'MKT' },

    // Finance & Legal (4)
    { name: 'Benjamin Scott', email: 'ben.scott@company.com', jobTitle: 'Financial Controller', dept: 'FIN' },
    { name: 'Ava Robinson', email: 'ava.r@company.com', jobTitle: 'Corporate Legal Counsel', dept: 'FIN' },
    { name: 'Henry Clark', email: 'henry.c@company.com', jobTitle: 'Senior Financial Analyst', dept: 'FIN' },
    { name: 'Grace Adams', email: 'grace.a@company.com', jobTitle: 'Procurement Specialist', dept: 'FIN' },

    // Human Resources (4)
    { name: 'Charlotte Evans', email: 'charlotte.e@company.com', jobTitle: 'Head of People Operations', dept: 'HR' },
    { name: 'Samuel Taylor', email: 'samuel.t@company.com', jobTitle: 'Senior Talent Acquisition Partner', dept: 'HR' },
    { name: 'Ella Hughes', email: 'ella.h@company.com', jobTitle: 'HR Business Partner', dept: 'HR' },
    { name: 'William Murphy', email: 'william.m@company.com', jobTitle: 'Workplace & Facilities Coordinator', dept: 'HR' },
  ];

  const allEmployees = [adminUser, managerUser, employeeDemoUser];
  for (const staff of staffData) {
    const created = await prisma.user.create({
      data: {
        name: staff.name,
        email: staff.email,
        jobTitle: staff.jobTitle,
        passwordHash: employeePassword,
        role: UserRole.EMPLOYEE,
        departmentId: departments[staff.dept].id,
      },
    });
    allEmployees.push(created);
  }
  console.log(`✅ Seeded ${allEmployees.length} total users (3 demo + 25 staff).`);

  // 5. Seed 50 Laptops with Plan Distribution
  // ~32 Assigned, ~10 In Storage, ~5 In Maintenance, ~3 Retired
  const laptopModels = [
    { model: 'MacBook Pro 16" M3 Max', vendor: 'Apple Inc.', cost: 3499.00 },
    { model: 'MacBook Pro 14" M3 Pro', vendor: 'Apple Inc.', cost: 2399.00 },
    { model: 'Dell XPS 15 9530 Core i9', vendor: 'Dell Technologies', cost: 2199.00 },
    { model: 'Lenovo ThinkPad X1 Carbon Gen 11', vendor: 'Lenovo Group', cost: 1899.00 },
    { model: 'HP EliteBook 840 G10 Core i7', vendor: 'HP Enterprise', cost: 1699.00 },
    { model: 'Lenovo ThinkPad T14 Gen 4 AMD', vendor: 'Lenovo Group', cost: 1450.00 },
  ];

  const seededAssets = [];
  const now = new Date();

  for (let i = 1; i <= 50; i++) {
    const tag = `ASSET-LAP-${String(i).padStart(3, '0')}`;
    const serial = `SN-LAP-${100000 + i * 137}`;
    const modelObj = laptopModels[(i - 1) % laptopModels.length];
    const vendor = vendors[modelObj.vendor];

    // Status distribution
    let status: AssetStatus;
    let assignedToId: string | null = null;
    let assignedDate: Date | null = null;
    let departmentId: string | null = null;
    let location = 'HQ IT Storage Locker B';

    if (i <= 32) {
      // 32 Assigned to employees
      status = AssetStatus.ASSIGNED;
      const emp = allEmployees[(i - 1) % allEmployees.length];
      assignedToId = emp.id;
      departmentId = emp.departmentId;
      assignedDate = new Date(now.getTime() - (i * 3 + 10) * 24 * 60 * 60 * 1000);
      location = `Deployed - ${emp.name}`;
    } else if (i <= 42) {
      // 10 In Storage
      status = AssetStatus.IN_STORAGE;
      location = i % 2 === 0 ? 'HQ Server Room - Rack Shelf 3' : 'Main Storage Locker A';
      departmentId = null;
    } else if (i <= 47) {
      // 5 In Maintenance
      status = AssetStatus.IN_MAINTENANCE;
      location = 'IT Repair Lab - Bench 2';
      departmentId = departments['ENG'].id;
    } else {
      // 3 Retired
      status = AssetStatus.RETIRED;
      location = 'Decommissioning Warehouse';
      departmentId = null;
    }

    const purchaseMonthsAgo = 2 + (i % 24);
    const purchaseDate = new Date(now.getTime() - purchaseMonthsAgo * 30 * 24 * 60 * 60 * 1000);
    const warrantyExpires = new Date(purchaseDate.getTime() + 3 * 365 * 24 * 60 * 60 * 1000);

    const asset = await prisma.hardwareAsset.create({
      data: {
        assetTag: tag,
        serialNumber: serial,
        model: modelObj.model,
        type: AssetType.LAPTOP,
        status,
        purchaseDate,
        purchaseCost: modelObj.cost,
        warrantyExpires,
        location,
        vendorId: vendor ? vendor.id : null,
        assignedToId,
        assignedDate,
        departmentId,
        notes: i <= 32 ? `Standard issue corporate laptop configured for employee.` : undefined,
      },
    });
    seededAssets.push(asset);
  }
  console.log(`✅ Seeded ${seededAssets.length} laptops (32 Assigned, 10 In Storage, 5 In Maintenance, 3 Retired).`);

  // 6. Maintenance Logs for the 5 laptops currently in maintenance + 2 past completed logs
  const maintenanceAssets = seededAssets.filter(a => a.status === AssetStatus.IN_MAINTENANCE);
  const maintenanceTitles = [
    { title: 'Screen flicker and backlight failure', type: MaintenanceType.REPAIR, cost: 280.00 },
    { title: 'Battery swelling & degradation diagnostic', type: MaintenanceType.REPAIR, cost: 150.00 },
    { title: 'Keyboard keycap sticking (liquid spill inspection)', type: MaintenanceType.INSPECTION, cost: 95.00 },
    { title: 'RAM upgrade from 16GB to 32GB', type: MaintenanceType.UPGRADE, cost: 180.00 },
    { title: 'Thermal paste reapplication & fan cleaning', type: MaintenanceType.PREVENTATIVE, cost: 65.00 },
  ];

  for (let idx = 0; idx < maintenanceAssets.length; idx++) {
    const item = maintenanceTitles[idx % maintenanceTitles.length];
    await prisma.maintenanceLog.create({
      data: {
        assetId: maintenanceAssets[idx].id,
        title: item.title,
        description: `Service request opened by IT Desk. Diagnostics verified issue on hardware asset ${maintenanceAssets[idx].assetTag}.`,
        type: item.type,
        status: MaintenanceStatus.IN_PROGRESS,
        cost: item.cost,
        startDate: new Date(now.getTime() - (idx + 2) * 24 * 60 * 60 * 1000),
        reportedById: adminUser.id,
        performedById: managerUser.id,
      },
    });
  }

  // 7. Seed 10 SaaS Licenses (at least 3 renewing within 30 days)
  // local time: 2026-11-14
  const saasData = [
    {
      name: 'Google Workspace Enterprise',
      category: 'Productivity & Email',
      vendor: 'Google Cloud & Workspace',
      dept: 'ENG',
      billingCycle: BillingCycle.MONTHLY,
      costPerCycle: 1450.00,
      totalSeats: 35,
      renewalDaysFromNow: 12, // < 30 days!
      status: LicenseStatus.ACTIVE,
    },
    {
      name: 'Slack Business+',
      category: 'Communication',
      vendor: 'Slack Technologies',
      dept: 'ENG',
      billingCycle: BillingCycle.ANNUAL,
      costPerCycle: 9600.00,
      totalSeats: 35,
      renewalDaysFromNow: 22, // < 30 days!
      status: LicenseStatus.ACTIVE,
    },
    {
      name: 'GitHub Enterprise Cloud',
      category: 'Developer Tools',
      vendor: 'GitHub (Microsoft)',
      dept: 'ENG',
      billingCycle: BillingCycle.ANNUAL,
      costPerCycle: 14400.00,
      totalSeats: 25,
      renewalDaysFromNow: 8, // < 30 days!
      status: LicenseStatus.ACTIVE,
    },
    {
      name: 'Figma Organization',
      category: 'Design Systems',
      vendor: 'Figma Inc.',
      dept: 'PRD',
      billingCycle: BillingCycle.ANNUAL,
      costPerCycle: 6800.00,
      totalSeats: 15,
      renewalDaysFromNow: 195,
      status: LicenseStatus.ACTIVE,
    },
    {
      name: 'Zoom One Pro',
      category: 'Video Conferencing',
      vendor: 'Zoom Video Communications',
      dept: 'HR',
      billingCycle: BillingCycle.ANNUAL,
      costPerCycle: 3200.00,
      totalSeats: 30,
      renewalDaysFromNow: 18, // < 30 days! (4th one)
      status: LicenseStatus.ACTIVE,
    },
    {
      name: 'Microsoft 365 E5 Suite',
      category: 'Office & Security',
      vendor: 'Microsoft Corporation',
      dept: 'FIN',
      billingCycle: BillingCycle.ANNUAL,
      costPerCycle: 18500.00,
      totalSeats: 35,
      renewalDaysFromNow: 110,
      status: LicenseStatus.ACTIVE,
    },
    {
      name: 'Datadog Pro Infrastructure',
      category: 'Cloud Observability',
      vendor: 'Datadog',
      dept: 'ENG',
      billingCycle: BillingCycle.MONTHLY,
      costPerCycle: 2200.00,
      totalSeats: 12,
      renewalDaysFromNow: 85,
      status: LicenseStatus.ACTIVE,
    },
    {
      name: '1Password Business',
      category: 'Credential Security',
      vendor: '1Password',
      dept: 'ENG',
      billingCycle: BillingCycle.ANNUAL,
      costPerCycle: 2900.00,
      totalSeats: 35,
      renewalDaysFromNow: 250,
      status: LicenseStatus.ACTIVE,
    },
    {
      name: 'HubSpot Marketing Hub',
      category: 'CRM & Marketing',
      vendor: 'HubSpot',
      dept: 'MKT',
      billingCycle: BillingCycle.ANNUAL,
      costPerCycle: 11200.00,
      totalSeats: 10,
      renewalDaysFromNow: 65,
      status: LicenseStatus.ACTIVE,
    },
    {
      name: 'Notion Enterprise Workspace',
      category: 'Knowledge Base & Docs',
      vendor: 'Notion',
      dept: 'PRD',
      billingCycle: BillingCycle.ANNUAL,
      costPerCycle: 4200.00,
      totalSeats: 30,
      renewalDaysFromNow: 140,
      status: LicenseStatus.ACTIVE,
    },
  ];

  const seededLicenses = [];
  for (const s of saasData) {
    const renewalDate = new Date(now.getTime() + s.renewalDaysFromNow * 24 * 60 * 60 * 1000);
    const vendor = vendors[s.vendor];
    const dept = departments[s.dept];

    const lic = await prisma.saaSLicense.create({
      data: {
        name: s.name,
        category: s.category,
        vendorId: vendor ? vendor.id : null,
        departmentId: dept ? dept.id : null,
        billingCycle: s.billingCycle,
        costPerCycle: s.costPerCycle,
        renewalDate,
        totalSeats: s.totalSeats,
        status: s.status,
        licenseKey: `LIC-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
      },
    });
    seededLicenses.push(lic);
  }
  console.log(`✅ Seeded ${seededLicenses.length} SaaS licenses (4 renewing in < 30 days).`);

  // 8. License Seats:
  // - Some seats unassigned (totalSeats > assigned)
  // - Some assigned seats have lastUsedAt older than 45 days (inactive/stale)
  // - Some assigned seats have recent lastUsedAt
  // - Employee demo user has assigned seats for testing
  const seatsToInsert = [];

  for (const lic of seededLicenses) {
    // Determine how many seats to assign (e.g. 60% to 85% of totalSeats so there are ALWAYS unassigned seats)
    const seatsToAssign = Math.max(2, Math.floor(lic.totalSeats * 0.75));
    // Pick employees
    const candidateEmployees = [...allEmployees].sort(() => 0.5 - Math.random()).slice(0, seatsToAssign);

    // Ensure the employee demo user gets seats in Google Workspace, Slack, and Figma for testing
    if (['Google Workspace Enterprise', 'Slack Business+', 'Figma Organization'].includes(lic.name)) {
      if (!candidateEmployees.some(e => e.id === employeeDemoUser.id)) {
        candidateEmployees[0] = employeeDemoUser;
      }
    }

    for (let sIdx = 0; sIdx < candidateEmployees.length; sIdx++) {
      const user = candidateEmployees[sIdx];

      // Stale seat simulation: some older than 45 days (e.g., 50-90 days ago)
      let lastUsedAt: Date | null = null;
      if (sIdx % 4 === 0) {
        // Stale seat (> 45 days ago)
        const daysAgo = 48 + (sIdx * 7);
        lastUsedAt = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
      } else if (sIdx % 4 === 1) {
        // Active seat (recent 1-5 days)
        lastUsedAt = new Date(now.getTime() - (sIdx + 1) * 24 * 60 * 60 * 1000);
      } else if (sIdx % 4 === 2) {
        // Moderately active (15-25 days)
        lastUsedAt = new Date(now.getTime() - (15 + sIdx) * 24 * 60 * 60 * 1000);
      } else {
        // Never used
        lastUsedAt = null;
      }

      seatsToInsert.push({
        licenseId: lic.id,
        userId: user.id,
        assignedAt: new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000),
        lastUsedAt,
        status: SeatStatus.ACTIVE,
      });
    }
  }

  await prisma.licenseSeat.createMany({
    data: seatsToInsert,
  });
  console.log(`✅ Seeded ${seatsToInsert.length} license seat allocations with unassigned buffers and stale usage (>45 days).`);

  // 9. Initial Audit Log Entries
  await prisma.auditLog.createMany({
    data: [
      {
        actorId: adminUser.id,
        action: AuditAction.CREATE,
        entityType: 'HardwareAsset',
        entityId: seededAssets[0].id,
        details: { message: 'Bulk imported 50 corporate laptops from vendor Dell & Apple.' },
      },
      {
        actorId: managerUser.id,
        action: AuditAction.ASSIGN,
        entityType: 'HardwareAsset',
        entityId: seededAssets[2].id,
        details: { assignedTo: employeeDemoUser.email, assetTag: seededAssets[2].assetTag },
      },
      {
        actorId: adminUser.id,
        action: AuditAction.STATUS_CHANGE,
        entityType: 'HardwareAsset',
        entityId: maintenanceAssets[0].id,
        details: { oldStatus: 'ASSIGNED', newStatus: 'IN_MAINTENANCE', reason: 'Display repair' },
      },
    ],
  });
  console.log(`✅ Seeded initial audit logs.`);

  console.log('🎉 Seeding successfully completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
