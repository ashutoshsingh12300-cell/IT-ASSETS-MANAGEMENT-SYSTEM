# IT Asset & SaaS License Management System

An enterprise-grade IT Asset Management (ITAM) and SaaS Management Platform (SMP) built with **Next.js 14 (App Router)**, **TypeScript**, **Prisma ORM**, **PostgreSQL (Supabase)**, **NextAuth.js**, **Tailwind CSS**, and **shadcn/ui**.

Designed for enterprise IT teams to govern physical hardware lifecycles, optimize SaaS license seats, track maintenance repairs, manage vendors and departmental budgets, maintain an immutable audit trail, and automate employee offboarding with atomic transactions.

---

## 🌟 Core Modules & Implemented Features

### 1. Enterprise Authentication & Role-Based Access Control (RBAC)
- **Role Hierarchy**: `ADMIN`, `IT_MANAGER`, and `EMPLOYEE`.
- **Shared Auth Authorization Helper**: Shared role protection via `requireRole()` and `getSessionUser()` in `src/lib/authz.ts`.
- **Route Guarding**: Dual-layer security via edge `middleware.ts` protecting all administrative routes (`/dashboard`, `/assets`, `/licenses`, `/maintenance`, `/departments`, `/vendors`, `/users`, `/audit`) and server actions.
- **Temporary Passwords & First-Login Reset**: Admins create users with temporary passwords hashed with `bcryptjs`. The one-time password is displayed once in the UI and flags `mustChangePassword: true`, requiring a password update on `/account/password`.
- **Employee Self-Service View**: Logged-in employees can only view their own assigned hardware, allocated SaaS seats, and submit maintenance tickets for their assigned devices. Administrative navigation, controls, and currency switchers are hidden.
- **Deactivation Lockout**: Deactivated users (`isActive: false`) are rejected at the authentication layer with immediate access revocation.

### 2. Multi-Currency Display Engine (USD & INR)
- **Zero-Drift Architecture**: All monetary values (`purchaseCost`, `cost`, `monthlyBudget`) are strictly stored in base USD in PostgreSQL.
- **Display Conversion & Formatting**: Render-time conversion handled by `src/lib/currency.ts` and `src/providers/currency-provider.tsx` using `useCurrency()` and `formatMoney()`.
- **Configurable FX Rate**: Configured via `NEXT_PUBLIC_USD_TO_INR` (default: 86.50) with `en-US` and `en-IN` number formatting.
- **Cookie Persistence**: Currency preference is persisted across browser sessions via the `currency` HTTP cookie.
- **Dynamic Previews & CSVs**: Forms provide live INR preview calculations below USD inputs, and CSV exports dynamically convert currency and append a `Currency` column.

### 3. Hardware Asset Lifecycle Management (`/assets`, `/assets/[assetTag]`)
- **TanStack Table v8 Grid**: Searchable, sortable, paginated inventory with filters for Status, Type, and Department.
- **Lifecycle States**: `IN_STORAGE`, `ASSIGNED`, `IN_MAINTENANCE`, `RETIRED`, `DISPOSED`, `MISSING`.
- **Assignment & Return**:
  - Assign asset to active employee with custody date and audit logging.
  - Return asset to `IN_STORAGE` clearing employee custody with audit logging.
- **Decommissioning Safeguards**: Setting status to `RETIRED` or `DISPOSED` requires explicit confirmation in the modal.
- **Warranty Badges & Alerts**: Dynamic calculation of warranty status (`Active`, `Expiring Soon` within 60 days, `Expired`, `None`) computed on-the-fly without static database flags.
- **Asset Detail View (`/assets/[assetTag]`)**: Detailed hardware specs, assigned employee profile, total maintenance cost summation, printable QR code label, and activity timeline (last 20 audit events).
- **QR Code Physical Label Tracking**: Modal dialog with dynamic QR code generated via `qrcode.react` encoding deep-link `/assets/[assetTag]`.
- **In-Browser CSV Import**: Parse assets in the browser with `papaparse`, validate with Zod schema, detect duplicate `assetTag` or `serialNumber`, and batch insert in a single transaction with an audit log.

### 4. SaaS Licenses & Subscription Governance (`/licenses`, `/licenses/[id]`)
- **Seat Utilization Metrics**: Visual progress bar indicating active seats vs. total seats and real-time utilization percentages.
- **Normalized Monthly Cost Calculations**: Automatically normalizes monthly equivalent costs:
  $$\text{Monthly} = \text{cost}, \quad \text{Quarterly} = \frac{\text{cost}}{3}, \quad \text{Annual} = \frac{\text{cost}}{12}$$
- **Renewal Alert Engine**: Computes renewal proximity (`Overdue`, `Due soon` within 30 days, `OK`) dynamically from `renewalDate`.
- **Serializable Seat Allocation Guard**:
  - Seat allocations execute inside a Prisma transaction with `isolationLevel: Prisma.TransactionIsolationLevel.Serializable`.
  - Strict concurrency guard rejects assignments if active seat count meets or exceeds `seatsTotal`.
  - Reassignment resilience handles previously revoked records cleanly.
- **Seat Usage CSV Import**: Upload usage CSV with `userEmail` and `lastUsedDate` to update `lastUsedAt` for active seats, with unmatched email reporting and a per-seat "Mark used today" action.
- **Activity Timeline**: Dedicated timeline displaying recent seat assignments and license modifications.

### 5. Maintenance & Repair Module (`/maintenance`)
- **Maintenance Tickets Table**: Filterable by Status (`SCHEDULED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`) and Type (`REPAIR`, `UPGRADE`, `PREVENTATIVE`, `INSPECTION`, `OTHER`).
- **Ticket Creation**: Binds ticket to asset, assigns IT technician (`performedBy`), records USD cost, and automatically transitions asset status to `IN_MAINTENANCE` while preserving employee custody.
- **Ticket Lifecycle**:
  - `SCHEDULED` &rarr; `IN_PROGRESS` &rarr; `COMPLETED` or `CANCELLED`.
  - Completing a ticket sets `completionDate` and atomically restores asset status to `ASSIGNED` if an assignee exists, or `IN_STORAGE` if unassigned (only if no other open tickets exist for that asset).
  - Cancelling a ticket requires an explicit confirmation checkbox.
- **Employee Issue Reporting**: Employees can report maintenance issues on their own assigned devices, generating a `SCHEDULED` ticket with `reportedBy`.
- **Financial Metrics**: Asset detail view sums total lifetime maintenance spend, and the executive dashboard tracks an "Open Maintenance Tickets" KPI.

### 6. Departments & Vendors Management (`/departments`, `/vendors`)
- **Departments (`/departments`)**: Admin-only creation and editing of department name, code, cost center, and monthly budget in USD. Deletion is safely blocked if active users, hardware assets, or SaaS licenses reference the department.
- **Vendors (`/vendors`)**: Admin and IT Manager creation and editing of vendor company name, contact representative, email, phone, website, and headquarters address. Deletion is safely blocked if hardware assets or SaaS licenses reference the vendor.
- **Relational Dropdowns**: Every hardware asset and SaaS license form populates its Department and Vendor selectors from these live database tables.

### 7. Users Management & 1-Click Atomic Offboarding (`/users`, `/users/[id]`)
- **Team Directory (`/users`)**: Search and filter company employees by role, department, and active status.
- **User Creation (Admin Only)**: Name, corporate email, role, department, job title, and one-time temporary password.
- **Profile Editing**: Edit role, department, and job title. Administrators cannot change their own role or demote the last remaining active Admin.
- **Reactivation**: Reactivate previously offboarded employees to restore login and assignment eligibility.
- **1-Click Atomic Offboarding (`deactivateAndOffboardEmployee` in `src/actions/users.ts`)**:
  - Single atomic database transaction:
    1. Returns all assigned hardware assets to storage (`status = IN_STORAGE`).
    2. **Deletes all active license seats** (`prisma.licenseSeat.deleteMany`) to instantly free up subscription seat capacity.
    3. Deactivates user account (`isActive = false`).
    4. Writes an immutable `EMPLOYEE_OFFBOARDING_COMPLETED` audit log entry with notes.
  - Confirmation modal lists exact hardware serial numbers and SaaS subscriptions to be reclaimed prior to execution.

### 8. Compliance & Audit Trail (`/audit`)
- **Server-Side Pagination & Filtering**: 25 records per page with filters for Action (`CREATE`, `UPDATE`, `DELETE`, `ASSIGN`, `RETURN`, `STATUS_CHANGE`), Entity Type, Actor, and Date Range.
- **Human-Readable Summaries**: Details JSON is transformed into concise, plain-English change descriptions.
- **Entity Deep-Linking**: Active links to referenced assets, licenses, or users where records still exist.
- **CSV Export**: Filtered audit records can be exported directly to a compliance CSV file.

### 9. Alerting & Notification Center
- **Navbar Notification Bell**: Notification count and interactive dropdown for Admins and IT Managers:
  - SaaS licenses renewing within 30 days or overdue
  - Hardware asset warranties expiring within 60 days
  - Open maintenance tickets requiring attention
- **Dashboard Alert Panels**: Dedicated chronological panels for "Warranty Expiring in 60 Days" and "Warranty Expired" (excluding retired and disposed equipment).

### 10. UI Polish & Usability
- **Responsive Navbar (375px–1440px)**: Collapsible mobile drawer on small screens, truncated user name/email to prevent layout shift, and active link highlighting.
- **Small-Screen Table Usability**: Internal horizontal scrolling with minimum widths and multi-line wrapping for model names at tablet breakpoints (1024px).
- **Route Boundaries**: Complete suite of `loading.tsx`, `error.tsx`, and `not-found.tsx` for all 12 core application routes.
- **Field-Level Zod Validation & Toasts**: Instant inline error feedback beneath inputs and automated success/error toast notifications across all operations.
- **Contextual Empty States**: Friendly empty states with reset actions across all tables and charts.

---

## 🛠 Tech Stack

- **Framework**: Next.js 14.2.35 (App Router, Server Actions)
- **Language**: TypeScript (Strict mode)
- **Database**: PostgreSQL (Supabase Connection Pooler)
- **ORM**: Prisma v5.22.0 (8 Data Models)
- **Authentication**: NextAuth.js v4 (JWT session strategy, bcryptjs password hashing)
- **Styling**: Tailwind CSS, Tailwind Animate, Lucide React
- **Data Table**: TanStack Table v8
- **Charts**: Recharts v3
- **Validation**: Zod v4
- **CSV Parsing**: PapaParse v5.7
- **QR Codes**: qrcode.react v4.2

---

## 📁 Repository Structure

```
├── prisma/
│   ├── schema.prisma            # 8 models: User, Department, Vendor, HardwareAsset,
│   │                            # SaaSLicense, LicenseSeat, MaintenanceLog, AuditLog
│   └── seed.ts                  # Comprehensive database seeder
├── public/                      # Static assets & icons
├── screenshots/                 # Full-page verification screenshots at 1440px
├── src/
│   ├── actions/                 # Next.js Server Actions (all return { success, error })
│   │   ├── account.ts           # Password changes & security
│   │   ├── assets.ts            # Hardware CRUD, assign, return, status, CSV import
│   │   ├── audit.ts             # Audit trail CSV export
│   │   ├── departments.ts       # Department CRUD with reference check guards
│   │   ├── licenses.ts          # SaaS CRUD, Serializable seat assign, usage CSV import
│   │   ├── maintenance.ts       # Maintenance ticket CRUD & lifecycle transitions
│   │   ├── users.ts             # User CRUD, reactivation, and atomic offboard transaction
│   │   └── vendors.ts           # Vendor CRUD with reference check guards
│   ├── app/                     # App Router pages and route boundaries
│   │   ├── account/password/    # Password change page (client component & layout)
│   │   ├── api/auth/            # NextAuth route handler
│   │   ├── assets/              # Hardware assets catalog & [assetTag] detail page
│   │   ├── audit/               # Compliance audit trail page
│   │   ├── dashboard/           # Executive & Employee dashboard views
│   │   ├── departments/         # Department management page
│   │   ├── licenses/            # SaaS licenses list & [id] detail page
│   │   ├── login/               # Authentication portal with quick demo buttons
│   │   ├── maintenance/         # Hardware maintenance & repairs page
│   │   ├── users/               # Team directory & [id] profile page
│   │   ├── vendors/             # Supplier & vendor management page
│   │   ├── error.tsx            # Global error boundary
│   │   ├── layout.tsx           # Root layout with AuthProvider, CurrencyProvider & ToastProvider
│   │   ├── loading.tsx          # Global loading skeleton
│   │   ├── not-found.tsx        # Global 404 page
│   │   └── page.tsx             # Root redirector
│   ├── components/
│   │   ├── assets/              # Asset tables, detail view, forms, QR modal, import modal
│   │   ├── audit/               # Audit table with filters & pagination
│   │   ├── dashboard/           # Analytics charts, KPI summary cards, renewal/warranty panels
│   │   ├── departments/         # Department table & creation/edit modals
│   │   ├── layout/              # Responsive navbar, notification bell, mobile menu
│   │   ├── licenses/            # License tables, detail view, seat assigner, usage import modal
│   │   ├── maintenance/         # Maintenance ticket table & logging/update modals
│   │   ├── providers/           # Session auth provider
│   │   ├── ui/                  # Modal, badge, data-table, empty-state, toast
│   │   ├── users/               # User directory, employee profile, user forms, offboard modal
│   │   └── vendors/             # Vendor table & creation/edit modals
│   ├── lib/
│   │   ├── audit-format.ts      # Human-readable audit log summaries
│   │   ├── auth.ts              # NextAuth configuration & credentials provider
│   │   ├── authz.ts             # Shared role check helper (requireRole, getSessionUser)
│   │   ├── csv-export.ts        # Dynamic CSV generation with currency conversions
│   │   ├── currency.ts          # USD/INR currency helpers & Intl formatters
│   │   ├── prisma.ts            # Global PrismaClient singleton
│   │   ├── utils.ts             # Tailwind class merging utility
│   │   └── validations/         # Zod schemas for assets, licenses, maintenance, users, etc.
│   ├── middleware.ts            # Edge authentication & role-based routing protection
│   └── providers/
│       └── currency-provider.tsx# Multi-currency context provider & useCurrency hook
├── .env.example                 # Template environment variables
├── package.json                 # Project dependencies & build scripts
└── tsconfig.json                # Strict TypeScript configuration
```

---

## 🔑 Demo Access Credentials

| Role | Email | Password | Permissions & Views |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@company.com` | `Admin123!` | Full system control: Users, Departments, Vendors, Assets, Licenses, Maintenance, Audit Trail, Currency Switcher |
| **IT Manager** | `itmanager@company.com` | `Manager123!` | Operations control: Assets, Licenses, Maintenance, Vendors, Read-only Users/Departments, Currency Switcher |
| **Employee** | `employee@company.com` | `Employee123!` | Self-service portal: Personal assigned hardware, active SaaS software, and issue reporting |

---

## 🚀 Setup & Verification

### 1. Prerequisites
- Node.js 18.17+ or 20+
- PostgreSQL database (e.g. Supabase)

### 2. Installation
```bash
npm install
```

### 3. Environment Variables
Create `.env` based on `.env.example`:
```env
DATABASE_URL="postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres?schema=public"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-32-character-secret-key-here"
NEXT_PUBLIC_USD_TO_INR="86.50"
NEXT_PUBLIC_DEMO_MODE="true"
```

### 4. Database Setup & Seeding
```bash
npx prisma db push
npm run db:seed
```

### 5. Type Check, Lint & Build
```bash
npx tsc --noEmit
npm run lint
npm run build
```

### 6. Start Production Server
```bash
npm run start
```
Access the application at `http://localhost:3000`.
