# Project Audit & Handover Document for Claude

**Project**: IT Asset & SaaS License Management System  
**Framework**: Next.js 14.2 (App Router) + TypeScript + Tailwind CSS + shadcn/ui  
**Database**: PostgreSQL (Supabase Session Pooler) + Prisma ORM  
**Authentication**: NextAuth.js (Credentials Provider with bcrypt + JWT sessions)  
**Charts & Visuals**: Recharts + Lucide Icons + TanStack Table v8  
**Date**: November 2026  

---

## 1. Executive Summary

This repository contains a full-stack, enterprise-grade IT Asset and SaaS License Governance Platform. It manages physical hardware lifecycles (laptops, desktops, monitors, peripherals), software subscriptions, seat occupancy, amortized spend analytics, and automated one-click employee offboarding with atomic transactions and immutable audit logging.

The project has completed its final verification pass:
- `npx tsc --noEmit`: **0 errors**
- `npm run lint`: **0 errors**
- `npm run build`: **Compiled successfully**
- `npm run db:seed`: **Clean re-seed verified**
- Visual proof: **11 full-page screenshots** captured in `screenshots/`.

---

## 2. Completed Architecture & Feature Matrix

### A. Authentication & Role-Based Access Control (RBAC)
- **Roles**:
  - `ADMIN`: Full system access across hardware, SaaS subscriptions, employee directory, offboarding, and analytics.
  - `IT_MANAGER`: Operational access to manage hardware assets, SaaS licenses, and assignments.
  - `EMPLOYEE`: Dedicated self-service portal to view personal custody equipment and allocated software licenses.
- **Security & Route Guarding**:
  - Dual-layer route protection via edge `middleware.ts` (protecting `/dashboard`, `/assets`, `/licenses`, `/users`) and session validation in server actions.
  - `NEXTAUTH_SECRET`: Hard-coded fallback removed; strict runtime check throws an explicit error if missing.
  - Constant-time login handling: Failed attempts return one generic error (`"Invalid email or password"`) for both unknown emails and incorrect passwords to prevent user enumeration.
  - Deactivation check: Users with `isActive: false` are denied login with `"Account is deactivated. Please contact your IT administrator."`.
  - Passwords hashed with `bcryptjs` (salt rounds: 10).

### B. Multi-Currency Display Engine (USD & INR)
- **Zero-Drift Architecture**: All financial amounts in the PostgreSQL database remain strictly stored in base USD. Currency conversion occurs exclusively at display/render time.
- **Conversion & Formatting (`src/lib/currency.ts`)**:
  - Exchange rate configured via `NEXT_PUBLIC_USD_TO_INR="94.26"` with fallback to default constant.
  - Formatted via `Intl.NumberFormat` with regional grouping (`en-US` for USD, `en-IN` for INR, e.g., `₹8,26,075`).
  - State persisted via 1-year HTTP cookie (`currency=USD|INR`) and server actions (`setCurrency`).
  - `CurrencyProvider` client context exposes `useCurrency()` hook for components and Recharts charts.
  - Segmented toggle in navbar for `ADMIN` and `IT_MANAGER` (hidden for `EMPLOYEE`).
  - Live currency conversion preview beneath USD inputs in Asset and License forms.
  - Dynamic CSV exports convert amounts and append a `Currency` column.

### C. Hardware Asset Lifecycle Management (`/assets`, `/assets/[assetTag]`)
- **Data Grid**: Powered by TanStack Table v8 with fuzzy search, status/type/department filters, column sorting, and pagination.
- **Lifecycle States**: `IN_STORAGE`, `ASSIGNED`, `IN_MAINTENANCE`, `RETIRED`, `DISPOSED`, `MISSING`.
- **Assignment & Safety Guards (`src/actions/assets.ts`)**:
  - `assignAsset`: Rejects assignment if asset is `RETIRED`, `DISPOSED`, `IN_MAINTENANCE`, or `MISSING`.
  - Rejects assignment if already assigned (prompts user to return asset first).
  - Rejects assignment to inactive employees (`isActive: false`).
  - Safe Zod validation with full try/catch error boundaries.
  - `returnAsset`: Sets status to `IN_STORAGE`, clears `assignedUserId` and `assignedDate`.
- **Warranty & Physical Tagging**:
  - Warranty expiration date field (`warrantyExpires`) included in schema, forms, and detail view.
  - Printable hardware label modal with dynamic QR code pointing to `/assets/[assetTag]`.
  - Full audit history timeline on asset detail page.

### D. SaaS License & Seat Governance (`/licenses`, `/licenses/[id]`)
- **Cost Amortization**: Automatically calculates monthly equivalent spend across `MONTHLY`, `QUARTERLY`, and `ANNUAL` billing cycles.
- **Seat Allocation & Concurrency Guard**:
  - Allocations run inside a Prisma `$transaction` with `isolationLevel: Serializable` to prevent race conditions exceeding seat limits.
  - Rejects assignments to inactive users or inactive licenses.
  - **Seat Reassignment Resilience**: If a seat was previously revoked, reassigning the same user reactivates the seat record or creates a clean active entry without `P2002` unique constraint collisions.
- **Wasted Spend Tracking**:
  - Queries active seats whose `lastUsedAt` is over 30 days ago OR `lastUsedAt` is `null` (never logged in), multiplied by cost per seat.
- **Renewal Alert Engine**:
  - Dynamically calculates licenses renewing in ≤30 days (sorted chronologically) without relying on stale database flags.

### E. Executive Operations Dashboard (`/dashboard`)
- **Live Metrics**: Total Assets count, Deployment % (`ASSIGNED` vs total), Monthly SaaS Spend, Hardware Procurement Value.
- **Interactive Visualizations (Recharts)**:
  1. **Monthly SaaS Spend vs Department Budget**: Compares actual software spend against allocated monthly budget caps across Engineering, Product, Marketing, Finance, and HR.
  2. **Seat Utilization**: Visualizes used vs. unused seats per SaaS tool.
  3. **Wasted Spend**: Quantifies monthly financial waste on idle/inactive seats.
  4. **Renewals Due in 30 Days**: Imminent contract expiration countdown list.

### F. 1-Click Atomic Employee Offboarding (`/users`, `/users/[id]`)
- **Atomic Deactivation**:
  - Single database transaction executes:
    1. Returns all assigned hardware assets to storage (`status = IN_STORAGE`, preserves previous maintenance state where appropriate).
    2. Revokes all active SaaS seats (`status = REVOKED`).
    3. Deactivates user profile (`isActive = false`).
    4. Writes an immutable `EMPLOYEE_OFFBOARDING_COMPLETED` audit log entry with return reason.
- **Admin Lockout Prevention**:
  - Admins cannot deactivate their own account.
  - Admins cannot deactivate the last remaining active Admin in the system.

### G. Employee Portal View
- Logged-in employees are restricted from accessing management views (`/assets`, `/licenses`, `/users`).
- Dedicated self-service dashboard displays assigned hardware devices, serial numbers, custody dates, and active SaaS tools with last login timestamps.
- Currency switcher is hidden; amounts stay in standard currency.

---

## 3. Repository File Structure

```
.
├── src/
│   ├── actions/
│   │   ├── assets.ts             # Hardware CRUD, Assign, Return, Status mutations
│   │   ├── licenses.ts           # SaaS CRUD, Seat assignment, Revocation
│   │   └── offboarding.ts        # Atomic offboard transaction & Admin safety checks
│   ├── app/
│   │   ├── api/auth/[...nextauth]/route.ts  # NextAuth API route handler
│   │   ├── assets/               # Assets list & [assetTag] detail pages
│   │   ├── dashboard/            # Executive analytics dashboard
│   │   ├── licenses/             # Licenses list & [id] detail pages
│   │   ├── login/                # Sign-in page with demo quick-fill
│   │   ├── users/                # Employee directory & offboard modals
│   │   ├── layout.tsx            # Root layout with CurrencyProvider & AuthSession
│   │   └── page.tsx              # Root redirect
│   ├── components/
│   │   ├── assets/               # Asset tables, modals, QR code generator
│   │   ├── dashboard/            # KPI cards, Recharts components, Renewals list
│   │   ├── licenses/             # License tables, progress bars, seat assigners
│   │   ├── navigation/           # Navbar, Currency toggle, User badge
│   │   ├── ui/                   # shadcn/ui components (buttons, dialogs, inputs)
│   │   └── users/                # User table, offboarding dialog
│   ├── lib/
│   │   ├── auth.ts               # NextAuth options, role logic, authorize()
│   │   ├── currency.ts           # Multi-currency engine (USD/INR), cookies, Intl
│   │   ├── currency-context.tsx  # React Client Context & useCurrency hook
│   │   ├── csv-export.ts         # Client CSV generation with converted currency
│   │   ├── prisma.ts             # Prisma client singleton
│   │   └── utils.ts              # Styling helpers
│   └── middleware.ts             # Next.js edge route protection & RBAC
├── prisma/
│   ├── schema.prisma             # PostgreSQL schema (9 models, 7 enums)
│   └── seed.ts                   # Realistic test dataset generator
├── screenshots/                  # 11 full-page verification screenshots
│   ├── 01-login.png
│   ├── 02-admin-dashboard-usd.png
│   ├── 03-admin-dashboard-inr.png
│   ├── 04-assets-table.png
│   ├── 05-asset-qr-modal.png
│   ├── 06-asset-detail.png
│   ├── 07-licenses-list.png
│   ├── 08-license-detail.png
│   ├── 09-users-list.png
│   ├── 10-offboard-modal.png
│   └── 11-employee-dashboard.png
├── scripts/                      # Automated validation suites
├── .env.example                  # Environment template
├── package.json
└── README.md
```

---

## 4. Work Done vs. Remaining & Recommended Roadmap

### ✅ Completed Work
- [x] Full database schema with relations, enums, and indexes.
- [x] Realistic database seeder with 28 users, 50 assets, 10 SaaS tools, 193 seats, and budget caps.
- [x] Multi-role authentication (`ADMIN`, `IT_MANAGER`, `EMPLOYEE`).
- [x] Multi-currency engine (USD / INR at 94.26) with zero database drift and cookie persistence.
- [x] TanStack Table v8 grids with global search, column filters, and CSV export.
- [x] QR code physical asset tracking and printable label modal.
- [x] Concurrency-safe seat allocation (`isolationLevel: Serializable`).
- [x] Re-assignment conflict handling for revoked seats.
- [x] Wasted spend calculations treating `null` last login as unused.
- [x] Atomic 1-click employee offboarding with self/last-admin safety guards.
- [x] Employee self-service view with restricted navbar.
- [x] Verification pass: 0 TypeScript errors, 0 linter errors, clean production build.
- [x] 11 full-page visual evidence screenshots captured and verified.

### 🔍 Known Limitations & Recommended Future Work (For Claude / Viva Review)
1. **Immediate JWT Invalidation**:
   - *Current Behavior*: When an employee is deactivated, `isActive` is set to `false`. Login is blocked immediately on subsequent attempts. However, an already-active JWT session remains valid until its natural expiry unless cleared.
   - *Recommended Enhancement*: Implement server-side JWT blacklisting (in Redis) or use database session strategy to immediately terminate active web sessions upon deactivation.
2. **Live Forex API Integration**:
   - *Current Behavior*: Exchange rate is read from `process.env.NEXT_PUBLIC_USD_TO_INR` (configured to `94.26`) with a static fallback constant.
   - *Recommended Enhancement*: Connect to an external live FX rate API (e.g., Open Exchange Rates or Frankfurter) with a 24-hour cache.
3. **Automated Notification Webhooks**:
   - *Current Behavior*: Expiring licenses are highlighted in the UI renewals panel.
   - *Recommended Enhancement*: Schedule an automated cron job or webhook (via Resend or Slack incoming webhook) to notify IT admins at 30, 14, and 7 days prior to contract renewal.
4. **Physical Barcode / QR Camera Scanner**:
   - *Current Behavior*: The system generates printable QR labels and deep-links directly to `/assets/[assetTag]`.
   - *Recommended Enhancement*: Add an in-app HTML5/WebRTC camera scanner modal on mobile devices to scan physical tags and directly open asset records.
5. **Bulk Hardware Import**:
   - *Current Behavior*: Single asset creation and CSV exports are fully functional.
   - *Recommended Enhancement*: Add a CSV batch-upload parser to import 100+ hardware serial numbers and specs in bulk.

---

## 5. Quick Verification Guide

```bash
# 1. Install dependencies
npm install

# 2. Sync database schema & seed sample data
npx prisma db push
npm run db:seed

# 3. Run type checks and build
npx tsc --noEmit
npm run lint
npm run build

# 4. Start production server
npm start
# App is accessible at http://localhost:3000
```

### Test Accounts
- **Admin**: `admin@company.com` / `Admin123!`
- **IT Manager**: `itmanager@company.com` / `Manager123!`
- **Employee**: `employee@company.com` / `Employee123!`
