/**
 * IT Asset & License Hub - Presentation Content
 * All presentation text and structured content lives here.
 * The team can edit text without touching engine or UI code.
 * Strict adherence to verified project facts (no fabricated metrics or claims).
 */

window.CONTENT = {
  project: {
    title: 'IT Asset & License Hub',
    subtitle: 'IT Asset & SaaS License Management System',
    tagline: 'One platform to track every laptop, every license and every repair.',
    welcomeLabel: 'WELCOME',
    badge: 'INTERNAL REVIEW',
    startHint: 'Press → to begin',
    version: 'v1.0 Production'
  },
  meta: {
    college: 'Shri Ramswaroop Memorial University',
    course: 'B.Tech CSE(DS+AI)',
    lead: 'Ashutosh Singh',
    department: 'Department of Computer Science & Engineering',
    academicYear: '2025 - 2026'
  },
  team: [
    {
      name: 'Ashutosh Singh',
      role: 'Team Head',
      roll: '202510101150121',
      initials: 'AS',
      isLead: true
    },
    {
      name: 'Subh Yadav',
      role: 'Head Coordinator',
      roll: '202510101150148',
      initials: 'SY',
      isLead: false
    },
    {
      name: 'Gauri Yadav',
      role: 'Group Tracker',
      roll: '2025510101150174',
      initials: 'GY',
      isLead: false
    },
    {
      name: 'Vinay Singh',
      role: 'Data Collector',
      roll: '202510101150132',
      initials: 'VS',
      isLead: false
    },
    {
      name: 'Nakul Chaudhary',
      role: 'Coordinator',
      roll: '202510101150140',
      initials: 'NC',
      isLead: false
    }
  ],
  // Slide 3 Content: The Problem
  slide3: {
    tag: 'THE PROBLEM',
    title: 'Where IT teams lose time and money',
    subtitle: 'Critical operational bottlenecks across decentralized device fleets and unmanaged software',
    problems: [
      {
        num: '01',
        title: 'Spreadsheet Tracking',
        desc: 'Laptops and devices tracked in spreadsheets, so nobody knows who has what.'
      },
      {
        num: '02',
        title: 'Unused Subscriptions',
        desc: 'Software subscriptions paid for but unused month after month.'
      },
      {
        num: '03',
        title: 'Missed Renewals',
        desc: 'License renewals and warranty expiries missed with no proactive warning.'
      },
      {
        num: '04',
        title: 'Unrecorded Repairs',
        desc: 'Repairs handled over email with no maintenance history or cost logging.'
      },
      {
        num: '05',
        title: 'Incomplete Offboarding',
        desc: 'When an employee leaves, hardware is not recovered and access is not removed.'
      },
      {
        num: '06',
        title: 'Zero Accountability',
        desc: 'No record of who changed what, creating critical security and compliance gaps.'
      }
    ]
  },

  // Slide 4 Content: Before vs After
  slide4: {
    tag: 'OPERATIONAL PARADIGM SHIFT',
    title: 'Before vs After',
    subtitle: 'Replacing error-prone manual spreadsheets with unified automated governance',
    before: {
      badge: 'LEGACY APPROACH',
      title: 'Today',
      status: 'Chaotic & Vulnerable',
      items: [
        'Spreadsheets scattered across departments',
        'Repairs coordinated via ad-hoc email chains',
        'Manual follow-ups with zero central visibility',
        'No audit trail or change accountability',
        'Guessing who holds an active software license'
      ]
    },
    after: {
      badge: 'UNIFIED PLATFORM',
      title: 'With IT Asset & License Hub',
      status: 'Automated & Authoritative',
      items: [
        'A single authoritative database for all assets',
        'Granular role-based access for all teams',
        'Automatic proactive warranty and renewal alerts',
        'Atomic 1-click employee offboarding',
        'A full append-only immutable audit log'
      ]
    }
  },

  // Slide 5 Content: Our Solution
  slide5: {
    tag: 'SYSTEM ARCHITECTURE',
    title: 'Our Solution',
    subtitle: 'A centralized enterprise operations engine connecting six core operational pillars',
    hubLabel: 'IT Asset & License Hub',
    hubTag: 'Central Engine',
    summary: 'A unified platform that automates hardware lifecycles, reclaims unused software spend, and enforces compliance.',
    modules: [
      {
        id: 'hardware',
        name: 'Hardware Assets',
        shortDesc: 'End-to-end lifecycle, warranties, and QR tags'
      },
      {
        id: 'licenses',
        name: 'SaaS Licenses',
        shortDesc: 'Seat allocation, amortization, and waste detection'
      },
      {
        id: 'maintenance',
        name: 'Maintenance',
        shortDesc: 'State-machine ticketing and automated status recovery'
      },
      {
        id: 'users',
        name: 'Users & Offboarding',
        shortDesc: 'Atomic recovery of hardware and instant seat reclamation'
      },
      {
        id: 'analytics',
        name: 'Analytics Dashboard',
        shortDesc: 'Fleet valuations, multi-currency USD/INR, and budget alerts'
      },
      {
        id: 'audit',
        name: 'Audit & Alerts',
        shortDesc: 'Append-only activity logging and session protection'
      }
    ]
  },

  // Slide 6 Content: Features (3D Flip-Card Grid)
  slide6: {
    tag: 'SYSTEM CAPABILITIES',
    title: 'Core Platform Features',
    subtitle: '10 enterprise features built for zero-drift physical and digital asset governance',
    flipHint: 'Hover or click any card to reveal technical details',
    cards: [
      {
        id: 'hardware',
        num: '01',
        title: 'Hardware Lifecycle',
        frontLine: '6-stage status tracking with QR tagging and bulk CSV operations.',
        details: [
          'Stages: In Storage, Assigned, In Maintenance, Retired, Disposed, Missing',
          'Instant assign and return workflows with employee attribution',
          'QR asset tag generation & scanning, live search, and CSV import/export'
        ]
      },
      {
        id: 'saas',
        num: '02',
        title: 'SaaS License Governance',
        frontLine: 'Serializable transaction safety with automated stale-seat reclamation.',
        details: [
          'Seat allocations protected against over-allocation via Serializable transactions',
          'Stale-seat detection flagging seats unused for 30+ days as wasted spend',
          'Monthly cost normalisation reconciling annual and monthly subscriptions'
        ]
      },
      {
        id: 'maintenance',
        num: '03',
        title: 'Maintenance & Repairs',
        frontLine: 'Strict state-machine ticketing with employee issue reporting.',
        details: [
          'End-to-end status flow: Reported → Under Review → In Repair → Resolved',
          'Self-service issue reporting portal for all active staff',
          'Automated asset status transitions and historical repair cost tracking'
        ]
      },
      {
        id: 'offboarding',
        num: '04',
        title: '1-Click Offboarding',
        frontLine: 'Simultaneous hardware recovery and license revocation in one transaction.',
        details: [
          'User lifecycle: Create, edit, deactivate, and reactivate accounts',
          '1-Click atomic action returns all hardware and frees all assigned seats',
          'Zero orphan licenses or unrecovered laptops during employee departures'
        ]
      },
      {
        id: 'analytics',
        num: '05',
        title: 'Analytics Dashboard',
        frontLine: 'Real-time visibility into fleet health, budgets, and pending expiries.',
        details: [
          'Executive KPIs: Seat utilisation %, wasted spend, and department budgets',
          'Proactive license renewal alerts configured at 30 days prior',
          'Hardware warranty expiry alerts triggered at 60 days before expiration'
        ]
      },
      {
        id: 'audit',
        num: '06',
        title: 'Audit Log & Alerts',
        frontLine: 'Append-only chronological audit logging with live notification bell.',
        details: [
          'Immutable records capturing user, action, target entity, and timestamp',
          'Advanced multi-criteria filtering with one-click CSV export',
          'Header notification bell alerting admins to urgent system events'
        ]
      },
      {
        id: 'currency',
        num: '07',
        title: 'USD / INR Engine',
        frontLine: 'Global financial storage in USD with dynamic fixed-rate INR toggle.',
        details: [
          'Database values reliably stored in standard zero-drift USD currency',
          'Configurable fixed exchange rate for local budget reporting',
          'Instant client-side UI currency toggle across all financial charts'
        ]
      },
      {
        id: 'rbac',
        num: '08',
        title: 'Role-Based Access (RBAC)',
        frontLine: 'Strict role boundaries: Admin, IT Manager, and Employee tiers.',
        details: [
          'Admin: Full system governance, offboarding, and financial configuration',
          'IT Manager: Hardware catalog, maintenance tickets, and license allocations',
          'Employee: Personal assigned inventory viewing and self-service ticketing'
        ]
      },
      {
        id: 'org',
        num: '09',
        title: 'Departments & Vendors',
        frontLine: 'Centralized directory linking physical inventory, licenses, and suppliers.',
        details: [
          'Department-level budget caps and asset distribution tracking',
          'Vendor portfolio tracking for hardware suppliers and SaaS publishers',
          'Direct mapping of licenses and devices to responsible cost centers'
        ]
      },
      {
        id: 'auth',
        num: '10',
        title: 'Account Security',
        frontLine: 'First-login credential protection and administrative reset workflows.',
        details: [
          'Mandatory first-login password change for newly provisioned users',
          'Administrative password reset workflows with secure temporary keys',
          'Full integration with NextAuth session management and hashing'
        ]
      }
    ]
  },

  // Slide 7 Content: How It Works
  slide7: {
    tag: 'OPERATIONAL LIFECYCLES',
    title: 'How It Works',
    subtitle: 'Automated state flows from procurement to disposal and instant atomic offboarding',
    assetFlow: {
      title: 'Hardware Asset Lifecycle Flow',
      nodes: [
        { label: 'Purchase', desc: 'Procured from vendor & tagged with QR' },
        { label: 'In Storage', desc: 'Stocked in IT inventory ready to deploy' },
        { label: 'Assigned', desc: 'Active deployment with employee' },
        { label: 'In Maintenance', desc: 'Under repair with ticket tracking' },
        { label: 'Retired', desc: 'Decommissioned or safely disposed' }
      ]
    },
    licenseFlow: {
      title: 'SaaS License Lifecycle Flow',
      nodes: [
        { label: 'Subscription', desc: 'Purchased & monthly cost normalised' },
        { label: 'Seats', desc: 'Pool created with total capacity' },
        { label: 'Assigned', desc: 'Allocated via Serializable safety' },
        { label: 'Usage Tracked', desc: '30+ day inactivity flagged as waste' },
        { label: 'Renewal Alert', desc: 'Proactive notification at 30 days' }
      ]
    },
    offboardingDemo: {
      title: '1-Click Atomic Offboarding Workflow',
      subtitle: 'Returns all physical devices and revokes all software licenses in a single ACID transaction',
      employee: {
        name: 'Sarah Connor',
        role: 'Senior Staff Engineer',
        dept: 'Cloud Infrastructure'
      },
      items: [
        { name: 'MacBook Pro 16"', type: 'laptop', tag: 'HW-8492' },
        { name: 'GitHub Enterprise', type: 'license', seat: 'Seat #14' },
        { name: 'Figma Organization', type: 'license', seat: 'Seat #08' },
        { name: 'Slack Business+', type: 'license', seat: 'Seat #22' }
      ],
      returnedBoxTitle: 'Returned to Inventory',
      returnedBoxDesc: 'Hardware → In Storage · Seats → Available Pool'
    }
  },

  // Slide 8 Content: Architecture & Tech Stack
  slide8: {
    tag: 'FULL-STACK INFRASTRUCTURE',
    title: 'Architecture & Tech Stack',
    subtitle: 'Modern Next.js App Router stack decomposed across 4 decoupled execution tiers',
    layers: [
      {
        id: 'browser',
        tier: 'CLIENT TIER',
        name: 'Browser UI Layer',
        stack: 'Next.js 14 App Router · Tailwind CSS · Recharts · TanStack Table · qrcode.react',
        desc: 'Responsive dark glassmorphic interface, interactive financial charts, real-time QR generation & barcode scanning, and sortable filtered tables.'
      },
      {
        id: 'server',
        tier: 'APPLICATION TIER',
        name: 'Next.js Server Actions',
        stack: 'Server Actions · NextAuth.js · Zod Schema Validation · RBAC Gates',
        desc: 'Direct server mutations without REST boilerplate, role-based session enforcement (Admin, IT Manager, Employee), and strict runtime schema verification.'
      },
      {
        id: 'data',
        tier: 'DATA ACCESS TIER',
        name: 'Prisma ORM & Transactions',
        stack: 'Prisma ORM · Serializable Transaction Engine · Type-Safe Client',
        desc: 'Strict ACID concurrency control protecting seat allocations from over-subscription, atomic multi-table mutations, and complete relational safety.'
      },
      {
        id: 'database',
        tier: 'PERSISTENCE TIER',
        name: 'PostgreSQL on Supabase',
        stack: 'PostgreSQL Relational DB · Hosted Cloud Supabase · Automated Backups',
        desc: 'Normalized relational storage across 8 tables, foreign key constraints, connection pooling, and append-only audit trail integrity.'
      }
    ],
    techChips: [
      'Next.js 14',
      'React 18',
      'TypeScript',
      'Tailwind CSS',
      'Prisma ORM',
      'PostgreSQL',
      'Supabase',
      'NextAuth.js',
      'Zod',
      'Recharts',
      'TanStack Table',
      'qrcode.react'
    ]
  },

  // Slide 9 Content: Database Design
  slide9: {
    tag: 'ENTITY RELATIONSHIP DIAGRAM',
    title: 'Database Design & Relations',
    subtitle: 'Relational data model enforcing strict referential integrity across 8 core tables',
    legend: {
      oneToMany: '1 : N (One-to-Many)',
      manyToMany: 'M : N (Many-to-Many via Junction)'
    },
    tables: [
      {
        id: 'Department',
        name: 'Department',
        tag: 'Organization',
        fields: ['id (PK)', 'name', 'code', 'budgetUSD', 'createdAt']
      },
      {
        id: 'Vendor',
        name: 'Vendor',
        tag: 'Suppliers',
        fields: ['id (PK)', 'name', 'contactEmail', 'website', 'createdAt']
      },
      {
        id: 'User',
        name: 'User',
        tag: 'Identity',
        fields: ['id (PK)', 'name', 'email', 'role', 'departmentId (FK)', 'status']
      },
      {
        id: 'HardwareAsset',
        name: 'HardwareAsset',
        tag: 'Physical Assets',
        fields: ['id (PK)', 'assetTag (QR)', 'model', 'status', 'assignedToId (FK)', 'vendorId (FK)']
      },
      {
        id: 'SaaSLicense',
        name: 'SaaSLicense',
        tag: 'Digital Subscriptions',
        fields: ['id (PK)', 'softwareName', 'totalSeats', 'monthlyCostUSD', 'renewalDate', 'vendorId (FK)']
      },
      {
        id: 'LicenseSeat',
        name: 'LicenseSeat',
        tag: 'Junction Seat Table',
        fields: ['id (PK)', 'licenseId (FK)', 'userId (FK)', 'assignedAt', 'lastActiveAt']
      },
      {
        id: 'MaintenanceLog',
        name: 'MaintenanceLog',
        tag: 'Service Tickets',
        fields: ['id (PK)', 'assetId (FK)', 'issue', 'costUSD', 'status', 'reportedAt']
      },
      {
        id: 'AuditLog',
        name: 'AuditLog',
        tag: 'Security & Compliance',
        fields: ['id (PK)', 'userId (FK)', 'action', 'entity', 'details', 'createdAt']
      }
    ],
    relations: [
      { from: 'Department', to: 'User', type: '1:N', label: '1 : N' },
      { from: 'Department', to: 'HardwareAsset', type: '1:N', label: '1 : N' },
      { from: 'Department', to: 'SaaSLicense', type: '1:N', label: '1 : N' },
      { from: 'Vendor', to: 'HardwareAsset', type: '1:N', label: '1 : N' },
      { from: 'Vendor', to: 'SaaSLicense', type: '1:N', label: '1 : N' },
      { from: 'User', to: 'LicenseSeat', type: 'M:N', label: '1 : N' },
      { from: 'SaaSLicense', to: 'LicenseSeat', type: 'M:N', label: '1 : N' },
      { from: 'HardwareAsset', to: 'MaintenanceLog', type: '1:N', label: '1 : N' },
      { from: 'User', to: 'AuditLog', type: '1:N', label: '1 : N' }
    ]
  },

  // Slide 10 Content: Product Tour (22 Real Screenshots)
  slide10: {
    tag: 'LIVE APPLICATION TOUR',
    title: 'Product Tour',
    subtitle: 'Interactive 3D browser walkthrough across 22 real application interfaces and operational flows',
    liveAppUrl: 'http://localhost:3000/login',
    liveAppText: 'Open the live app',
    autoPlayIntervalSeconds: 5,
    screens: [
      {
        file: '01-login.png',
        title: 'Authentication Portal',
        caption: 'Role-based login with email, secure password hashing, and session protection.',
        url: 'http://localhost:3000/login'
      },
      {
        file: '02-admin-dashboard-usd.png',
        title: 'Executive Dashboard (USD)',
        caption: 'Real-time fleet valuation, monthly SaaS burn, active tickets, and department allocations in USD.',
        url: 'http://localhost:3000/dashboard'
      },
      {
        file: '03-admin-dashboard-inr.png',
        title: 'Multi-Currency Switch (INR)',
        caption: 'One-click fixed-rate INR conversion dynamically updating all asset values and budget totals.',
        url: 'http://localhost:3000/dashboard?currency=INR'
      },
      {
        file: '04-dashboard-warranty-panels.png',
        title: 'Warranty & Renewal Alerts',
        caption: 'Proactive alerts for hardware warranties expiring within 60 days and SaaS renewals due in 30 days.',
        url: 'http://localhost:3000/dashboard#alerts'
      },
      {
        file: '05-assets-table-filter.png',
        title: 'Hardware Asset Inventory',
        caption: 'Sortable data grid with multi-status filtering across Storage, Assigned, Maintenance, and Retired.',
        url: 'http://localhost:3000/assets'
      },
      {
        file: '06-qr-modal.png',
        title: 'QR Asset Tag Generator',
        caption: 'Instant SVG/Canvas QR generation linking physical laptops to serialized digital records.',
        url: 'http://localhost:3000/assets?modal=qr'
      },
      {
        file: '07-asset-detail-maintenance.png',
        title: 'Hardware Asset Details',
        caption: 'Comprehensive specifications, purchase invoice, assigned employee, and service ticket history.',
        url: 'http://localhost:3000/assets/HW-8492'
      },
      {
        file: '08-log-maintenance-modal.png',
        title: 'Maintenance Issue Logging',
        caption: 'Modal dialog to dispatch hardware into maintenance with vendor assignment and initial diagnosis.',
        url: 'http://localhost:3000/maintenance?new=true'
      },
      {
        file: '09-maintenance-page.png',
        title: 'Repair Ticket Management',
        caption: 'Kanban-style state tracking: Reported → Under Review → In Repair → Resolved.',
        url: 'http://localhost:3000/maintenance'
      },
      {
        file: '10-licenses-list.png',
        title: 'SaaS License Directory',
        caption: 'Subscription overview with seat capacity, monthly cost normalization, and renewal tracking.',
        url: 'http://localhost:3000/licenses'
      },
      {
        file: '11-license-detail.png',
        title: 'Seat Allocation & Utilization',
        caption: 'Serializable seat allocations with 30+ day inactive seat detection highlighting wasted spend.',
        url: 'http://localhost:3000/licenses/LIC-041'
      },
      {
        file: '12-import-preview-modal.png',
        title: 'CSV Bulk Import Preview',
        caption: 'Pre-flight validation matrix parsing uploaded asset CSV files with error and duplicate detection.',
        url: 'http://localhost:3000/assets/import'
      },
      {
        file: '13-users-list.png',
        title: 'User & Workforce Directory',
        caption: 'Centralized personnel roster tracking roles, assigned hardware count, and active software seats.',
        url: 'http://localhost:3000/users'
      },
      {
        file: '14-add-user-modal.png',
        title: 'Provision New Employee',
        caption: 'Granular onboarding modal configuring department, role access tier, and initial temp credentials.',
        url: 'http://localhost:3000/users?action=new'
      },
      {
        file: '15-user-detail.png',
        title: 'Employee Profile & Assets',
        caption: 'Consolidated view of all physical equipment and cloud software licenses checked out to a user.',
        url: 'http://localhost:3000/users/USR-029'
      },
      {
        file: '16-offboard-modal.png',
        title: '1-Click Atomic Offboarding',
        caption: 'Single ACID transaction simultaneously reclaiming all hardware and revoking all SaaS seats.',
        url: 'http://localhost:3000/users/USR-029?action=offboard'
      },
      {
        file: '17-departments.png',
        title: 'Department Cost Centers',
        caption: 'Budget cap allocations, employee headcounts, and total infrastructure expenditure per unit.',
        url: 'http://localhost:3000/departments'
      },
      {
        file: '18-vendors.png',
        title: 'Supplier & Vendor Registry',
        caption: 'Hardware manufacturer warranties and software publisher contract management directory.',
        url: 'http://localhost:3000/vendors'
      },
      {
        file: '19-audit-filter.png',
        title: 'Security Audit Trail',
        caption: 'Immutable chronological logging with actor tracking, entity diffs, and instant CSV export.',
        url: 'http://localhost:3000/audit'
      },
      {
        file: '20-notification-bell-open.png',
        title: 'Real-Time Notification Center',
        caption: 'Interactive dropdown highlighting critical license expiration warnings and repair updates.',
        url: 'http://localhost:3000/notifications'
      },
      {
        file: '21-change-password.png',
        title: 'First-Login Security Gate',
        caption: 'Enforced password rotation workflow for new accounts and secure administrative resets.',
        url: 'http://localhost:3000/change-password'
      },
      {
        file: '22-employee-dashboard.png',
        title: 'Employee Self-Service Portal',
        caption: 'Non-admin dashboard allowing staff to review their assigned hardware and report repair issues.',
        url: 'http://localhost:3000/portal'
      }
    ]
  },

  // Slide 11 Content: Demo Video
  slide11: {
    tag: 'SYSTEM DEMONSTRATION',
    title: 'Demo Video',
    subtitle: 'Cinematic video walkthrough with custom player controls, interactive chapters, and offline fallback',
    videoSrc: 'assets/demo.mp4',
    missingVideoMessage: 'Add assets/demo.mp4',
    fallbackButtonText: 'Switch to Screenshot Tour',
    chapters: [
      { title: 'Login and roles', time: '0:00', seconds: 0 },
      { title: 'Dashboard', time: '0:20', seconds: 20 },
      { title: 'Assets and QR', time: '0:50', seconds: 50 },
      { title: 'Licenses and seats', time: '1:20', seconds: 80 },
      { title: 'Maintenance', time: '1:50', seconds: 110 },
      { title: 'Offboarding', time: '2:15', seconds: 135 },
      { title: 'Employee view', time: '2:40', seconds: 160 }
    ]
  },

  // Slide 12 Content: Security and Roles
  slide12: {
    tag: 'SYSTEM HARDENING & ACCESS CONTROL',
    title: 'Security & Role-Based Access',
    subtitle: 'Defense-in-depth architecture with 6 security pillars and strict 3-tier authorization',
    securityPoints: [
      {
        num: '01',
        title: 'Bcrypt Password Hashing',
        desc: 'Salted bcrypt hashing with strong work factor protects credentials at rest against rainbow table attacks.'
      },
      {
        num: '02',
        title: '60s Session Re-Verification',
        desc: 'Active sessions re-checked against the database every 60 seconds; instant revocation on credential changes or offboarding.'
      },
      {
        num: '03',
        title: 'Dual-Layer Role Checks',
        desc: 'Role checks enforced in both edge middleware and inside every individual server action to prevent privilege escalation.'
      },
      {
        num: '04',
        title: 'Input Validation with Zod',
        desc: 'Every inbound payload strictly validated with Zod schemas at runtime to eliminate injection vectors and malformed state mutations.'
      },
      {
        num: '05',
        title: 'Login Rate Limiting',
        desc: 'Automated in-memory login throttling stops brute-force credential stuffing by tracking and restricting failed attempts per IP address.'
      },
      {
        num: '06',
        title: 'Append-Only Audit Trail',
        desc: 'Application-level immutable audit logging captures all state mutations, actor IDs, timestamps, and target entity snapshots.'
      }
    ],
    roleMatrix: {
      columns: ['Functional Area', 'Admin', 'IT Manager', 'Employee'],
      rows: [
        {
          area: 'Hardware Assets',
          admin: 'Full (CRUD + CSV + QR)',
          manager: 'Full (CRUD + CSV + QR)',
          employee: 'View Own Hardware',
          adminStatus: 'full',
          managerStatus: 'full',
          employeeStatus: 'own'
        },
        {
          area: 'SaaS Licenses & Seats',
          admin: 'Full (CRUD + Seats)',
          manager: 'Full (CRUD + Seats)',
          employee: 'View Own Seats',
          adminStatus: 'full',
          managerStatus: 'full',
          employeeStatus: 'own'
        },
        {
          area: 'Maintenance & Tickets',
          admin: 'Dispatch & Resolve',
          manager: 'Dispatch & Resolve',
          employee: 'Report Issue on Device',
          adminStatus: 'full',
          managerStatus: 'full',
          employeeStatus: 'own'
        },
        {
          area: 'User Management',
          admin: 'Full (Create, Edit, Offboard)',
          manager: 'Read-Only Directory',
          employee: 'No Access',
          adminStatus: 'full',
          managerStatus: 'read',
          employeeStatus: 'none'
        },
        {
          area: 'Departments & Vendors',
          admin: 'Full Management',
          manager: 'Vendors Full / Dept Read',
          employee: 'No Access',
          adminStatus: 'full',
          managerStatus: 'partial',
          employeeStatus: 'none'
        },
        {
          area: 'Security Audit Log',
          admin: 'View & CSV Export',
          manager: 'View & CSV Export',
          employee: 'No Access',
          adminStatus: 'full',
          managerStatus: 'full',
          employeeStatus: 'none'
        },
        {
          area: 'Analytics & Budgets',
          admin: 'All KPIs & Spend',
          manager: 'Operational Metrics',
          employee: 'Self-Service Summary',
          adminStatus: 'full',
          managerStatus: 'partial',
          employeeStatus: 'own'
        }
      ]
    }
  },

  // Slide 13 Content: Benefits, Limitations & Future Scope
  slide13: {
    tag: 'PROJECT EVALUATION & ROADMAP',
    title: 'Benefits, Limitations & Future Scope',
    subtitle: 'Comprehensive evaluation of operational impact, current architectural boundaries, and roadmap',
    seedDataNote: 'All demonstration metrics are generated from seeded sample data: 50 laptops, 10 SaaS tools, 5 departments, and 28 users.',
    columns: [
      {
        id: 'achieved',
        title: 'What We Achieved',
        badge: 'DELIVERED',
        icon: 'check',
        color: 'emerald',
        items: [
          'Single source of truth eliminating fragmented spreadsheets across hardware and SaaS',
          'Significant reduction in manual tracking overhead, lost equipment, and chaotic email threads',
          'Proactive detection of unused licenses (30+ days stale) preventing wasted software spend',
          'Full end-to-end auditability and atomic 1-click offboarding safeguarding corporate assets'
        ]
      },
      {
        id: 'limitations',
        title: 'Limitations',
        badge: 'CURRENT BOUNDARIES',
        icon: 'warn',
        color: 'amber',
        items: [
          'Fixed configurable USD/INR exchange rate rather than live real-time currency feeds',
          'In-memory login rate limiting reset on application server restarts',
          'No external SMTP email notifications for license expiries or warranty alerts',
          'Operational figures populated with seeded sample data for demonstration purposes'
        ]
      },
      {
        id: 'future',
        title: 'Future Scope',
        badge: 'UPCOMING ROADMAP',
        icon: 'rocket',
        color: 'cyan',
        items: [
          'Live currency conversion API integration for dynamic foreign exchange updates',
          'Automated email notifications and webhook alerts for 30-day renewals and 60-day warranties',
          'Direct OAuth/SaaS usage API connectors (Google Workspace, Slack, Microsoft 365)',
          'Enterprise SSO (SAML/OIDC), mobile camera QR scanning, and multi-region cloud deployment'
        ]
      }
    ]
  },

  // Slide 14 Content: Thank You
  slide14: {
    tag: 'CONCLUSION & Q&A',
    title: 'Thank You',
    subtitle: 'Questions & Discussion',
    qaHeading: 'Questions?',
    qaPrompt: 'We are ready to take your questions and discuss architecture or implementation details.',
    closingTagline: 'One platform to track every laptop, every license and every repair.'
  },

  // Presenter Speaker Notes (2 to 3 sentences per slide for the team)
  speakerNotes: [
    /* Slide 1 */ 'Welcome everyone to the IT Asset & License Hub presentation. Today we will walk you through a unified platform designed to track every laptop, SaaS license, and repair workflow. We built this to replace error-prone spreadsheets with an automated, auditable system.',
    /* Slide 2 */ 'Here is our core project team: Ashutosh Singh leading system architecture, Subh Yadav coordinating workflows, Gauri Yadav managing data tracking, Vinay Singh collecting requirements, and Nakul Chaudhary overseeing coordination. Each member owned critical parts of the lifecycle design and implementation.',
    /* Slide 3 */ 'IT operations frequently suffer from six critical pain points: spreadsheets drifting out of date, paying for unused SaaS licenses, missing expensive warranty deadlines, repair requests lost in email chains, uncollected equipment upon employee exit, and zero audit visibility.',
    /* Slide 4 */ 'This side-by-side contrast illustrates the transformation. Where legacy teams struggle with manual chasing and blind spots, our platform introduces serialized hardware records, automated utilization insights, and a centralized audit log.',
    /* Slide 5 */ 'Our solution is built on six interconnected modules orbiting a unified hub. Hardware, SaaS, maintenance, users, analytics, and security communicate synchronously to provide end-to-end asset lifecycle governance.',
    /* Slide 6 */ 'Here are ten flagship capabilities built directly into the system, including QR asset tags, serializable seat allocation preventing over-subscription, 30-day stale seat detection, and role-based permissions.',
    /* Slide 7 */ 'Let us follow the operational flows: physical assets transition through distinct stages from purchase to retirement, while cloud licenses track seat utilization. Crucially, our atomic offboarding reclaims all hardware and software seats in a single ACID database transaction.',
    /* Slide 8 */ 'Our engineering stack leverages Next.js 14 App Router, TypeScript, Tailwind CSS, Prisma ORM, and PostgreSQL. The architecture cleanly separates presentation, business logic, ORM data access, and storage across four decoupled tiers.',
    /* Slide 9 */ 'The database schema enforces referential integrity across eight relational entities. Foreign key constraints, unique indexing, and cascade behaviors guarantee that asset assignments, licenses, and tickets stay strictly synchronized.',
    /* Slide 10 */ 'This interactive product tour showcases twenty-two real application screens. You can explore the authentication portal, currency switch, QR generator, bulk CSV import, and employee self-service view.',
    /* Slide 11 */ 'Here is our cinematic demonstration video covering key user journeys. Interactive chapters allow immediate jumping between admin workflows, maintenance ticketing, and the employee portal.',
    /* Slide 12 */ 'Security is enforced at multiple layers: bcrypt password hashing, 60-second database session re-verification, dual-layer role checks, Zod schema validation, login rate limiting, and an append-only audit trail. The role matrix cleanly separates Admin, IT Manager, and Employee permissions.',
    /* Slide 13 */ 'Reflecting on the project: we successfully delivered a single source of truth and eliminated manual spreadsheets. We recognize current limitations such as fixed currency rates and seeded demo data, and our roadmap prioritizes live APIs, email alerts, and mobile QR scanning.',
    /* Slide 14 */ 'Thank you for your time and attention. We would love to answer any questions regarding the platform, architecture, or roadmap.'
  ],

  slides: [
    {
      id: 1,
      title: 'Welcome',
      type: 'hero'
    },
    {
      id: 2,
      title: 'Meet the Team',
      type: 'team',
      subtitle: 'Project Leadership, System Engineering & Coordination'
    },
    {
      id: 3,
      title: 'The Problem',
      type: 'problem',
      subtitle: 'Where IT teams lose time and money'
    },
    {
      id: 4,
      title: 'Before vs After',
      type: 'comparison',
      subtitle: 'Today vs With IT Asset & License Hub'
    },
    {
      id: 5,
      title: 'Our Solution',
      type: 'solution',
      subtitle: 'Unified ecosystem of 6 core interconnected modules'
    },
    {
      id: 6,
      title: 'Core Platform Features',
      type: 'features',
      subtitle: '10 enterprise features built for zero-drift physical and digital asset governance'
    },
    {
      id: 7,
      title: 'How It Works',
      type: 'how-it-works',
      subtitle: 'Automated state flows from procurement to disposal and instant atomic offboarding'
    },
    {
      id: 8,
      title: 'Architecture & Tech Stack',
      type: 'architecture',
      subtitle: 'Modern Next.js App Router stack decomposed across 4 decoupled execution tiers'
    },
    {
      id: 9,
      title: 'Database Design & Relations',
      type: 'database',
      subtitle: 'Relational data model enforcing strict referential integrity across 8 core tables'
    },
    {
      id: 10,
      title: 'Product Tour',
      type: 'tour',
      subtitle: 'Interactive 3D browser walkthrough across 22 real application interfaces and operational flows'
    },
    {
      id: 11,
      title: 'Demo Video',
      type: 'video',
      subtitle: 'Cinematic video walkthrough with custom player controls, interactive chapters, and offline fallback'
    },
    {
      id: 12,
      title: 'Security & Role-Based Access',
      type: 'security',
      subtitle: 'Defense-in-depth architecture with 6 security pillars and strict 3-tier authorization'
    },
    {
      id: 13,
      title: 'Benefits, Limitations & Future Scope',
      type: 'evaluation',
      subtitle: 'Comprehensive evaluation of operational impact, current architectural boundaries, and roadmap'
    },
    {
      id: 14,
      title: 'Thank You & Q&A',
      type: 'closing',
      subtitle: 'Discussion, questions and team credits'
    }
  ]
};
