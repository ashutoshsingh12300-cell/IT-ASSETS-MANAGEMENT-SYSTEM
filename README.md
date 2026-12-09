# IT Asset & License Hub (IT Asset & SaaS License Management System)

> **One platform to track every laptop, every license, and every repair.**

An enterprise-grade **IT Asset Management (ITAM)** and **SaaS Management Platform (SMP)** built with **Next.js 14 (App Router)**, **TypeScript**, **Prisma ORM**, **PostgreSQL (Supabase)**, **NextAuth.js**, **Tailwind CSS**, and **shadcn/ui** — bundled with a standalone, offline-ready **14-slide 3D Interactive Presentation Deck** ([index.html](index.html)).

---

## 📖 About & Detailed Explanation (How It Works, Problems Solved & Features)

Modern IT and operations teams frequently lose valuable time, budget, and security control when hardware inventory, cloud software subscriptions, and device repairs are managed across disconnected spreadsheets and long email threads. Without a unified system, organizations face six recurring operational failures: nobody has an accurate real-time view of which employee holds which laptop or device; companies continue paying every month for unused SaaS seats assigned to inactive or former staff; costly hardware warranty deadlines and software subscription renewals are missed until service disruption or unexpected auto-renewal occurs; maintenance and repair requests get buried in unstructured emails with zero repair cost or service history; when an employee leaves the company, physical hardware often goes unrecovered while cloud application seats remain active; and there is no reliable audit record showing who modified sensitive inventory or user records.

**IT Asset & License Hub** solves all of these challenges by consolidating physical hardware lifecycles, SaaS license governance, repair ticketing, department budgets, vendor management, and workforce offboarding into a single PostgreSQL database backed by strict TypeScript validation and role-based access control. When IT administrators or managers procure laptops, monitors, or peripherals, each item receives a serialized asset record and an instant scannable QR tag linking physical hardware directly to its digital custody history, warranty status (automatically flagging warranties expiring within 60 days), and maintenance log, with bulk CSV import validation supporting up to 500 hardware rows at a time. On the software side, recurring SaaS subscriptions are normalized into monthly USD equivalents alongside a zero-drift multi-currency display toggle (`USD` / `INR`), while seat assignments run inside `Serializable` database transactions so concurrent admins can never over-allocate beyond total purchased capacity, and inactive seats unused for 30+ days are surfaced automatically as wasted spend. Hardware repair tickets follow an enforced state machine (`SCHEDULED` → `IN_PROGRESS` → `COMPLETED` / `CANCELLED`) that allows employees to report issues on their own assigned devices and automatically moves equipment into and out of `IN_MAINTENANCE` without breaking custody tracking. Most critically, the platform replaces fragmented exit checklists with **1-Click Atomic Offboarding**: in a single ACID database transaction, the system reclaims all hardware assigned to a departing employee back to `IN_STORAGE`, permanently deletes all of their active SaaS license seats to free up paid capacity immediately, deactivates their user account, and writes an immutable entry to the application-level append-only audit trail. Access across all routes and server actions is enforced at two layers—both Next.js edge middleware and every individual server action—with bcrypt password hashing, automated login rate limiting (5 attempts per 15 minutes), mandatory first-login password rotation, and 60-second PostgreSQL session re-verification for three distinct roles: **Admin** (full control including users and departments), **IT Manager** (full asset, license, maintenance, vendor, and audit management with read-only user access), and **Employee** (self-service view of personal devices, active seats, and issue reporting).

---

## 🎓 Project & Team Information

- **Project Title:** IT Asset & License Hub
- **Institution:** Shri Ramswaroop Memorial University
- **Program:** B.Tech CSE (DS+AI) — Department of Computer Science & Engineering (`2025 – 2026`)
- **Seeded Demo Dataset:** 50 laptops, 10 SaaS tools, 5 departments, 28 users

| Name | Role | Roll Number |
| :--- | :--- | :--- |
| **Ashutosh Singh** | Team Head | `202510101150121` |
| **Subh Yadav** | Head Coordinator | `202510101150148` |
| **Gauri Yadav** | Group Tracker | `2025510101150174` |
| **Vinay Singh** | Data Collector | `202510101150132` |
| **Nakul Chaudhary** | Coordinator | `202510101150140` |

---

## 🎞️ Interactive 3D Presentation Deck (`index.html`)

This repository includes the full **14-slide static HTML/CSS/JS presentation website** built with **Three.js (r149 UMD)** and **GSAP (3.12)** stored locally under `vendor/`, so it runs completely offline without any build step or framework.

### How to Open the Presentation
1. **Direct Double-Click (Offline `file://`)**: Double-click [`index.html`](index.html) or [`Launch_Presentation.cmd`](Launch_Presentation.cmd) in Windows Explorer to open the presentation directly in Chrome, Edge, or any modern browser.
2. **Via Local HTTP Server** (optional):
   ```bash
   npx serve .
   ```
   Then visit `http://localhost:3000` (or any chosen port).

### Presentation Controls & Presenter Tools
- **Slide Navigation:** `→` / `←`, `Space`, `PageUp` / `PageDown`, number keys `1`–`9`, `Home` / `End`, touch swipe, or bottom navigation dots
- **Fullscreen:** Press `F`
- **Speaker Notes Drawer:** Press `N` to open/close speaker notes for every slide (editable in `js/content.js`)
- **Slide Overview Grid:** Press `O` to see all 14 slides and click any card to jump
- **Presentation Timer:** Press `T` to toggle the live elapsed timer (`mm:ss`; click to pause/resume, double-click to reset)
- **Shortcuts Help:** Press `?` to view all keyboard shortcuts
- **Print / Save as PDF:** Open `index.html?print` or press `Ctrl + P` for landscape one-slide-per-page export
- **Product Tour (Slide 10):** Interactive 3D browser frame walking through all 22 real screenshots from `assets/screens/` (`↑` / `↓` or Auto-Play), plus an **Open live app** button (`http://localhost:3000/login`)

---

## 🌟 Core Modules & Implemented Features

### 1. Enterprise Authentication & Role-Based Access Control (RBAC)
- **Role Hierarchy**: `ADMIN`, `IT_MANAGER`, and `EMPLOYEE`.
- **Shared Auth Authorization Helper**: Shared role protection via `requireRole()` and `getSessionUser()` in `src/lib/authz.ts`.
- **In-Memory Login Rate Limiting**: Tracks failed authentication attempts per email in an in-memory Map (maximum 5 failed attempts per 15-minute window). Resets on successful sign-in, admin password reset, or server restart.
- **60-Second Database Session Re-check**: The NextAuth JWT callback queries PostgreSQL at most once every 60 seconds (`now - lastChecked >= 60 * 1000`) to verify user active status (`isActive`), role (`role`), and password change requirement (`mustChangePassword`), instantly revoking access for deactivated or modified accounts without waiting for JWT token expiration.
- **First-Login Password Flow & Admin Reset**:
  - When an administrator creates a user or resets an employee password via `resetUserPassword(userId)` in `src/actions/users.ts`, a secure temporary password is generated with `bcryptjs`, displayed once in the UI modal, and flagged with `mustChangePassword = true`. Admin reset also clears any active failed-login rate limit for that email. Admins cannot reset their own password.
  - Edge `middleware.ts` intercepts all requests from flagged users and redirects them directly to `/account/password` (exempting `/account/password`, `/api/auth/*`, and static assets).
  - Server actions guarded by `getSessionUser()` and `requireRole()` enforce this check, rejecting operations with `"You must change your temporary password first"` unless explicit `{ allowPasswordChange: true }` bypass is passed.
  - Upon successful password change (`changePassword` in `src/actions/account.ts`), an append-only audit log entry is created, `mustChangePassword` is cleared to `false`, and the user is signed out and redirected to `/login?message=Password changed. Please sign in again.`.
- **Route Guarding**: Dual-layer security via edge `middleware.ts` protecting administrative routes (`/dashboard`, `/assets`, `/licenses`, `/maintenance`, `/departments`, `/vendors`, `/users`, `/audit`) and server actions.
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
- **Decommissioning Safeguards & Ticket Cancellation**:
  - Setting status to `RETIRED` or `DISPOSED` requires explicit confirmation in the modal.
  - Transitioning an asset to `RETIRED`, `DISPOSED`, or `MISSING` (in `changeAssetStatus` or `updateAsset`) automatically cancels all open maintenance tickets (`SCHEDULED` or `IN_PROGRESS`) for that asset inside the same database transaction, appends `"Cancelled: asset marked <status>"` to the ticket description, and writes an audit log.
- **Warranty Badges & Alerts**: Dynamic calculation of warranty status (`Active`, `Expiring Soon` within 60 days, `Expired`, `None`) computed on-the-fly without static database flags.
- **Asset Detail View (`/assets/[assetTag]`)**: Detailed hardware specs, assigned employee profile, total maintenance cost summation, printable QR code label, and activity timeline (last 20 audit events).
- **QR Code Physical Label Tracking**: Modal dialog with dynamic QR code generated via `qrcode.react` encoding deep-link `/assets/[assetTag]`.
- **In-Browser CSV Import**: Parse assets in the browser with `papaparse`, validate row-by-row with Zod schema (rejects files over 500 rows), detect duplicate `assetTag` or `serialNumber`, and batch insert in a single transaction. Returns `{ imported, skippedDuplicates, invalid: [{ row, errors }] }` with invalid rows displayed in the modal and records an audit log.

### 4. SaaS Licenses & Subscription Governance (`/licenses`, `/licenses/[id]`)
- **Seat Utilization Metrics**: Visual progress bar indicating active seats vs. total seats and real-time utilization percentages.
- **Normalized Monthly Cost Calculations**: Automatically normalizes monthly equivalent costs:
  $$\text{Monthly} = \text{cost}, \quad \text{Quarterly} = \frac{\text{cost}}{3}, \quad \text{Annual} = \frac{\text{cost}}{12}$$
- **Renewal Alert Engine**: Computes renewal proximity (`Overdue`, `Due soon` within 30 days, `OK`) dynamically from `renewalDate`. Cancelled licenses are strictly excluded from alert counts, the renewals dashboard panel, and the badge column; expired licenses are labeled `Overdue`.
- **Serializable Seat Allocation Guard**:
  - Seat allocations execute inside a Prisma transaction with `isolationLevel: Prisma.TransactionIsolationLevel.Serializable`.
  - Strict concurrency guard rejects assignments if active seat count meets or exceeds `seatsTotal`.
  - Reassignment resilience handles previously revoked records cleanly.
- **Seat Usage CSV Import**: Upload usage CSV with `userEmail` and `lastUsedDate` (rejects files over 1000 rows and future dates) to update `lastUsedAt` for active seats, returning counts for updated seats, unmatched emails, and invalid rows, plus a per-seat "Mark used today" action.
- **Activity Timeline**: Dedicated timeline displaying recent seat assignments and license modifications.

### 5. Maintenance & Repair Module (`/maintenance`)
- **Maintenance Tickets Table**: Filterable by Status (`SCHEDULED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`) and Type (`REPAIR`, `UPGRADE`, `PREVENTATIVE`, `INSPECTION`, `OTHER`).
- **Ticket Creation**: Binds ticket to asset, assigns IT technician (`performedBy`), records USD cost, and automatically transitions asset status to `IN_MAINTENANCE` while preserving employee custody.
- **Strict Ticket Lifecycle State Machine**:
  - `SCHEDULED` &rarr; `IN_PROGRESS` or `CANCELLED`.
  - `IN_PROGRESS` &rarr; `COMPLETED` or `CANCELLED`.
  - `COMPLETED` and `CANCELLED` are terminal states; all invalid transitions are rejected.
- **Ticket Completion Safeguards**: Completing a ticket sets `completionDate` and atomically restores the asset status to `ASSIGNED` if an assignee exists, or `IN_STORAGE` if unassigned, **only** if the asset's current status is `IN_MAINTENANCE` and no other open tickets exist for that asset. Never modifies assets that are `RETIRED`, `DISPOSED`, or `MISSING`. Cancelling a ticket requires an explicit confirmation checkbox.
- **Employee Issue Reporting**: Employees can report maintenance issues on their own assigned devices via `reportMaintenanceIssue`. It creates a `SCHEDULED` ticket of forced type `REPAIR` and does **not** alter the asset status (remains `ASSIGNED`). Rejects if an open ticket already exists for that device. The asset moves to `IN_MAINTENANCE` only when IT sets the ticket to `IN_PROGRESS`.
- **Financial Metrics**: Asset detail view sums total lifetime maintenance spend, and the executive dashboard tracks an "Open Maintenance Tickets" KPI.

### 6. Departments & Vendors Management (`/departments`, `/vendors`)
- **Departments (`/departments`)**: Admin-only creation and editing of department name, code, cost center, and monthly budget in USD. Deletion is safely blocked if active users, hardware assets, or SaaS licenses reference the department.
- **Vendors (`/vendors`)**: Admin and IT Manager creation and editing of vendor company name, contact representative, email, phone, website, and headquarters address. Deletion is safely blocked if hardware assets or SaaS licenses reference the vendor.
- **Relational Dropdowns**: Every hardware asset and SaaS license form populates its Department and Vendor selectors from these live database tables.

### 7. Users Management & 1-Click Atomic Offboarding (`/users`, `/users/[id]`)
- **Team Directory (`/users`)**: Search and filter company employees by role, department, and active status.
- **User Creation (Admin Only)**: Name, corporate email, role, department, job title, and one-time temporary password (`mustChangePassword = true`).
- **Profile Editing**: Edit role, department, and job title. Administrators cannot change their own role or demote the last remaining active Admin.
- **Password Reset**: Admin can reset an employee's password via `resetUserPassword(userId)`, generating a new temporary password, setting `mustChangePassword = true`, and clearing failed login attempts. Admins cannot reset their own password.
- **Reactivation**: Reactivate previously offboarded employees to restore login and assignment eligibility.
- **1-Click Atomic Offboarding (`deactivateAndOffboardEmployee` in `src/actions/users.ts`)**:
  - Validates that the user is currently active (rejects already offboarded/inactive users).
  - Single atomic database transaction:
    1. Returns all assigned hardware assets to storage (`status = IN_STORAGE`).
    2. **Deletes all active license seats** (`prisma.licenseSeat.deleteMany`) to instantly free up subscription seat capacity.
    3. Deactivates user account (`isActive = false`).
    4. Writes an append-only `EMPLOYEE_OFFBOARDING_COMPLETED` audit log entry with notes.
  - Confirmation modal lists exact hardware serial numbers and SaaS subscriptions to be reclaimed prior to execution.

### 8. Compliance & Audit Trail (`/audit`)
- **Append-Only in Application Code**: Audit records are strictly append-only; no update or delete paths exist anywhere in the application code.
- **Server-Side Pagination & Filtering**: 25 records per page with filters for Action (`CREATE`, `UPDATE`, `DELETE`, `ASSIGN`, `RETURN`, `STATUS_CHANGE`), Entity Type, Actor, and Date Range.
- **Human-Readable Summaries**: Details JSON is transformed into concise, plain-English change descriptions.
- **Entity Deep-Linking**: Active links to referenced assets, licenses, or users where records still exist.
- **CSV Export**: Filtered audit records can be exported directly to a compliance CSV file with dynamic currency support.

### 9. Alerting & Notification Center
- **Navbar Notification Bell**: Notification count badge and interactive dropdown for Admins and IT Managers:
  - SaaS licenses renewing within 30 days or overdue (excluding cancelled subscriptions)
  - Hardware asset warranties expiring within 60 days
  - Open maintenance tickets requiring attention
- **Dashboard Alert Panels**: Dedicated chronological panels for "Warranty Expiring in 60 Days" and "Warranty Expired" (excluding retired and disposed equipment).

### 10. UI Polish & Usability
- **Responsive Navbar (375px–1440px)**:
  - Desktop (`>= 1280px`): Primary links (`Dashboard`, `Assets`, `Maintenance`, `Licenses`, `Users`) + compact `More ▾` dropdown (`Vendors`, `Departments` [Admin], `Audit Logs`). Truncated user name/email prevents layout shift.
  - Mobile & Tablet (`< 1280px`): Dedicated hamburger button opens a responsive collapsible drawer menu with touch targets `>= 40px`.
  - Active route highlighting across all navigation items.
- **Small-Screen Table Usability**: Internal horizontal scrolling with minimum widths and multi-line wrapping for model names at tablet breakpoints (1024px).
- **Route Boundaries**: Complete suite of `loading.tsx`, `error.tsx`, and `not-found.tsx` for all core application routes.
- **Field-Level Zod Validation & Toasts**: Instant inline error feedback beneath inputs and automated success/error toast notifications across all operations.
- **Contextual Empty States**: Friendly empty states with reset actions across all tables and charts.

### 11. Centralized Error Handling & Action Contract
- **Shared Error Handler (`src/lib/action-errors.ts`)**:
  - `handleActionError` translates database and runtime errors into clear, human-friendly messages without exposing database internals.
  - Maps Prisma `P2002` to `"That value already exists"`.
  - Maps Prisma `P2003` to `"The related record does not exist or is currently in use."`.
  - Maps Prisma `P2025` to `"The requested record was not found or no longer exists."`.
  - Extracts readable field errors from Zod validation exceptions.
  - Fallback safe error messages for unknown database or server failures.
- **Uniform Server Action Contract**: Every server action in `src/actions/*.ts` strictly returns `{ success: boolean, data?: T, error?: string }` and never throws uncaught exceptions to the UI.

---

## ⚠️ Known Limitations

1. **Fixed Exchange Rate**: Multi-currency conversion uses a static exchange rate (`NEXT_PUBLIC_USD_TO_INR`, default `86.50`) configured at deployment/runtime rather than querying live financial FX market APIs.
2. **In-Memory Rate Limiting**: Authentication rate limiting (5 failed attempts per 15 minutes) is stored in the local Node.js process memory. It resets when the server process restarts and does not synchronize across distributed, multi-instance, or serverless deployments (would require an external store like Redis/Upstash in clustered environments).
3. **No Email Notifications**: System alerts (warranty expirations, license renewals, maintenance tickets) are surfaced entirely in-app via the navbar notification bell, dashboard widgets, and contextual status badges; no external SMTP provider or email notification worker is configured.
4. **No Live FX**: There is no background worker or external API integration to fetch fluctuating exchange rates in real-time.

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
├── index.html                   # 14-slide 3D interactive offline presentation deck
├── Launch_Presentation.cmd      # Windows one-click launcher for index.html
├── assets/screens/              # Product tour screenshots (01-login.png to 22-employee-dashboard.png)
├── css/style.css                # Presentation styles, glassmorphism, 3D transforms & print layout
├── js/
│   ├── content.js               # Editable presentation text, tour captions & speaker notes
│   ├── engine.js                # GSAP slide engine, presenter tools (N/O/T/?) & video/tour logic
│   └── hero3d.js                # Three.js particle network & rotating icosahedron hero canvas
├── vendor/                      # Offline UMD libraries (three.min.js, gsap.min.js, ScrollTrigger.min.js)
├── prisma/
│   ├── schema.prisma            # 8 models: User, Department, Vendor, HardwareAsset,
│   │                            # SaaSLicense, LicenseSeat, MaintenanceLog, AuditLog
│   └── seed.ts                  # Comprehensive database seeder
├── public/                      # Static assets & icons
├── screenshots/                 # 22 full-page verification screenshots at 1440px
├── src/
│   ├── actions/                 # Next.js Server Actions (all return { success, error })
│   │   ├── account.ts           # Password changes & security
│   │   ├── alerts.ts            # Notification bell counts & alert queries
│   │   ├── assets.ts            # Hardware CRUD, assign, return, status, CSV import
│   │   ├── audit.ts             # Audit trail CSV export
│   │   ├── currency.ts          # Server action to set currency cookie
│   │   ├── departments.ts       # Department CRUD with reference check guards
│   │   ├── licenses.ts          # SaaS CRUD, Serializable seat assign, usage CSV import
│   │   ├── maintenance.ts       # Maintenance ticket CRUD & lifecycle transitions
│   │   ├── users.ts             # User CRUD, admin password reset, atomic offboard
│   │   └── vendors.ts           # Vendor CRUD with reference check guards
│   ├── app/                     # App Router pages and route boundaries (15 routes)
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
│   │   ├── layout/              # Responsive navbar, notification bell, mobile drawer
│   │   ├── licenses/            # License tables, detail view, seat assigner, usage import modal
│   │   ├── maintenance/         # Maintenance ticket table & logging/update modals
│   │   ├── providers/           # Session auth provider
│   │   ├── ui/                  # Modal, badge, data-table, empty-state, toast
│   │   ├── users/               # User directory, employee profile, user forms, offboard modal
│   │   └── vendors/             # Vendor table & creation/edit modals
│   ├── lib/
│   │   ├── action-errors.ts     # Shared error handler mapping Prisma codes & Zod errors
│   │   ├── audit-format.ts      # Human-readable audit log summaries
│   │   ├── auth.ts              # NextAuth configuration, credentials provider, rate limiting
│   │   ├── authz.ts             # Shared role check helper (requireRole, getSessionUser)
│   │   ├── csv-export.ts        # Dynamic CSV generation with currency conversions
│   │   ├── currency.ts          # USD/INR currency helpers & Intl formatters
│   │   ├── prisma.ts            # Global PrismaClient singleton
│   │   ├── utils.ts             # Tailwind class merging utility
│   │   └── validations/         # Zod schemas for assets, licenses, maintenance, users, etc.
│   ├── middleware.ts            # Edge authentication & role-based routing protection
│   ├── providers/
│   │   └── currency-provider.tsx# Multi-currency context provider & useCurrency hook
│   └── types/
│       └── next-auth.d.ts       # NextAuth module augmentation (User, Session, JWT)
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
