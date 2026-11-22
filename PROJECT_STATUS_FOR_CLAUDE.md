# Project Status & Architectural Overview for Claude

**Project**: Enterprise IT Asset & SaaS License Management System  
**Framework**: Next.js 14.2.35 (App Router, Server Actions) + TypeScript + Tailwind CSS + shadcn/ui  
**Database**: PostgreSQL (Supabase Connection Pooler) + Prisma ORM v5.22.0  
**Authentication**: NextAuth.js v4 (JWT session strategy, bcryptjs password hashing)  
**Charts & Visuals**: Recharts v3 + Lucide React + TanStack Table v8  
**Verification Date**: November 2026  

---

## 1. Executive Summary

This repository contains a full-stack, enterprise-grade IT Asset Management (ITAM) and SaaS Management Platform (SMP). It handles hardware lifecycles, SaaS seat governance, maintenance ticketing, vendor & department directories, immutable audit logging, and automated 1-click employee offboarding with atomic transactions.

### Key Architectural Truths:
- **8 Prisma Models**: Exactly 8 models exist in `prisma/schema.prisma` (`User`, `Department`, `Vendor`, `HardwareAsset`, `SaaSLicense`, `LicenseSeat`, `MaintenanceLog`, `AuditLog`).
- **Offboarding Location**: Offboarding logic lives in `src/actions/users.ts` (`deactivateAndOffboardEmployee`). There is no separate `offboarding.ts`.
- **Seat Handling on Offboarding**: When an employee is offboarded, their assigned SaaS seats are **deleted** (`prisma.licenseSeat.deleteMany({ where: { userId } })`) in the transaction, instantly freeing up organization seat capacity.
- **Strict USD Storage**: All monetary fields (`purchaseCost`, `cost`, `monthlyBudget`) are stored strictly in base USD. Multi-currency conversions (USD / INR) happen dynamically at render time without database drift.
- **Serializable Seat Assignment**: Seat allocations run inside a Prisma transaction with `isolationLevel: Prisma.TransactionIsolationLevel.Serializable` to eliminate concurrency race conditions.
- **Server Action Contract**: Every server action returns `{ success: boolean, data?: any, error?: string }` and never throws uncaught exceptions to the UI.
- **Shared Role Authorization**: All server actions utilize the shared helper `requireRole()` and `getSessionUser()` from `src/lib/authz.ts`.
- **Accurate File Structure**: Every referenced file in this document and `README.md` actually exists in the repository.

---

## 2. Implemented Modules & Technical Verification

### A. Authentication, Roles & Security
- **NextAuth.js (`src/lib/auth.ts`)**: Credentials provider with bcryptjs password comparison. Transmits user `role`, `id`, `name`, `email`, and `mustChangePassword` into the JWT token and session.
- **Shared Authorization (`src/lib/authz.ts`)**:
  - `getSessionUser()`: Validates current session and returns the active user.
  - `requireRole(allowedRoles: UserRole[])`: Reusable guard enforcing role access (`ADMIN`, `IT_MANAGER`, `EMPLOYEE`).
- **Temporary Password Flow**: Admins generate temporary passwords during user creation (`createUser` in `src/actions/users.ts`). The system flags `mustChangePassword: true` and displays the plaintext password once in the modal. On first login, users update their credentials via `/account/password` (`changePassword` in `src/actions/account.ts`), which clears the flag and creates an audit entry.
- **Deactivation Enforcement**: Users with `isActive = false` cannot sign in.
- **Edge Route Protection (`src/middleware.ts`)**: Edge middleware intercepts unauthenticated or unauthorized access to `/assets`, `/licenses`, `/maintenance`, `/departments`, `/vendors`, `/users`, and `/audit`, redirecting non-admin/manager roles to `/dashboard`.

### B. Multi-Currency Engine (USD & INR)
- **Zero-Drift Implementation**: Base currency is always USD in PostgreSQL.
- **Formatting & Conversion (`src/lib/currency.ts`)**: Formats numbers via `Intl.NumberFormat` (`en-US` for USD, `en-IN` for INR, e.g. `₹8,26,075`).
- **React Context (`src/providers/currency-provider.tsx`)**: `CurrencyProvider` wraps the root layout and exposes the `useCurrency()` hook across client components and charts.
- **Persistence**: Persisted via the `currency` HTTP cookie for 1 year.
- **Segmented Toggle**: Present in the navbar for `ADMIN` and `IT_MANAGER`; hidden for `EMPLOYEE`.

### C. Hardware Asset Management (`/assets`, `/assets/[assetTag]`)
- **TanStack Table v8**: Fuzzy search, filters for Status (`IN_STORAGE`, `ASSIGNED`, `IN_MAINTENANCE`, `RETIRED`, `DISPOSED`, `MISSING`), Type (`LAPTOP`, `DESKTOP`, `SERVER`, `MONITOR`, etc.), and Department.
- **Lifecycle Mutations (`src/actions/assets.ts`)**:
  - `createAsset`: Creates hardware with Zod validation and audit log.
  - `updateAsset`: Edits specifications and vendor/department links.
  - `assignAsset`: Allocates device to active employee, records assignment date, and sets status `ASSIGNED`.
  - `returnAsset`: Returns device to `IN_STORAGE`, clearing employee custody.
  - `changeAssetStatus`: Transitions status; retiring or disposing requires explicit confirmation checkbox.
  - `deleteAsset`: Deletes asset only if not currently assigned to an employee.
- **Warranty Badges & Alerts**: Dynamic calculation of warranty expiration (`Active`, `Expiring Soon` within 60 days, `Expired`, `None`) computed on-the-fly without database flags.
- **Asset Detail View (`/assets/[assetTag]`)**: Complete hardware specifications, custodian info, total lifetime maintenance costs, and recent audit activity timeline.
- **QR Code Physical Label Tracking**: Modal dialog with dynamic QR code generated via `qrcode.react` encoding deep-link `/assets/[assetTag]`.
- **In-Browser CSV Import**: Client-side parsing using `papaparse`, row-level Zod validation, duplicate detection by `assetTag` or `serialNumber`, and atomic batch creation.

### D. SaaS Licenses & Subscriptions (`/licenses`, `/licenses/[id]`)
- **Amortization**: Normalizes monthly costs across `MONTHLY`, `QUARTERLY`, and `ANNUAL` billing cycles.
- **Renewal Alert Engine**: Computes renewal status (`OK`, `Due soon` within 30 days, `Overdue`) dynamically from `renewalDate`.
- **Serializable Seat Allocation Guard (`src/actions/licenses.ts`)**:
  - `assignSeat`: Runs inside a transaction with `isolationLevel: Prisma.TransactionIsolationLevel.Serializable`. Rejects assignments if `activeSeats >= seatsTotal` or user is already assigned.
  - `revokeSeat`: Marks seat `REVOKED` or removes it, freeing capacity.
  - `markSeatUsedToday`: Sets `lastUsedAt` to current timestamp.
  - `importSeatUsage`: Bulk updates `lastUsedAt` from a CSV with `userEmail` and `lastUsedDate`.
- **Wasted Spend Calculation**: Quantifies dollar waste on seats where `lastUsedAt > 30 days` or `lastUsedAt == null`.

### E. Maintenance & Repair Hub (`/maintenance`)
- **Ticket Table (`MaintenanceTable`)**: Displays tickets with search, filters (Status, Type), sortable columns, pagination, and linked asset tags.
- **Ticket Lifecycle (`src/actions/maintenance.ts`)**:
  - `createMaintenanceLog`: Creates ticket with cost in USD, assigns technician, sets asset to `IN_MAINTENANCE` (preserving assignee), and writes an audit log.
  - `updateMaintenanceStatus`: Manages flow (`SCHEDULED` &rarr; `IN_PROGRESS` &rarr; `COMPLETED` / `CANCELLED`). Completing a ticket sets `completionDate` and atomically restores the asset to `ASSIGNED` if an assignee exists or `IN_STORAGE` if unassigned (only if no other open tickets exist for that asset). Cancelling requires confirmation.
  - `reportMaintenanceIssue`: Employees report issues on their own assigned devices (`SCHEDULED`, `reportedBy`).

### F. Departments & Vendors Management (`/departments`, `/vendors`)
- **Departments (`src/actions/departments.ts`)**: Admin-only CRUD for name, code, cost center, and monthly budget in USD. Safely prevents deletion if active employees, assets, or licenses reference the department.
- **Vendors (`src/actions/vendors.ts`)**: Admin & IT Manager CRUD for company name, contact rep, email, phone, website, and address. Safely prevents deletion if referenced by assets or licenses.
- **Dropdown Integration**: Asset and license forms read dynamically from these tables.

### G. Users Management & 1-Click Atomic Offboarding (`/users`, `/users/[id]`)
- **User Directory**: Search and filter company employees by role, department, and active status.
- **User Creation & Editing (`src/actions/users.ts`)**:
  - `createUser`: Admin creates user with name, email, role, department, job title, and hashed temporary password (`mustChangePassword: true`).
  - `updateUser`: Updates role, department, and job title. Safeguarded so Admins cannot change their own role or demote the last active Admin.
  - `reactivateUser`: Reactivates an offboarded employee.
- **1-Click Atomic Offboarding (`deactivateAndOffboardEmployee` in `src/actions/users.ts`)**:
  - Executed inside a single atomic database transaction:
    1. Returns all assigned hardware assets to `IN_STORAGE`.
    2. **Deletes all active license seats** (`prisma.licenseSeat.deleteMany`) to immediately reclaim capacity.
    3. Deactivates user account (`isActive = false`).
    4. Writes an immutable `EMPLOYEE_OFFBOARDING_COMPLETED` audit log entry with notes.
  - Confirmation modal lists exact hardware serial numbers and SaaS subscriptions to be reclaimed prior to execution.

### H. Compliance & Audit Trail (`/audit`)
- **Server-Side Pagination & Filtering (`src/actions/audit.ts`)**: 25 records per page with filters for Action (`CREATE`, `UPDATE`, `DELETE`, `ASSIGN`, `RETURN`, `STATUS_CHANGE`), Entity Type, Actor, and Date Range.
- **Human-Readable Summaries**: Details JSON is transformed into concise, plain-English change descriptions.
- **Entity Deep-Linking**: Active links to referenced assets, licenses, or users where records still exist.
- **CSV Export**: Filtered audit records can be exported directly to a compliance CSV file.

### I. Alerts & Notification Center
- **Navbar Notification Bell**: Notification count and interactive dropdown for Admins and IT Managers:
  - SaaS licenses renewing within 30 days or overdue
  - Hardware asset warranties expiring within 60 days
  - Open maintenance tickets requiring attention
- **Dashboard Alert Panels**: Dedicated chronological panels for "Warranty Expiring in 60 Days" and "Warranty Expired" (excluding retired and disposed equipment).

### J. UI Polish & Usability
- **Responsive Navbar (375px–1440px)**: Collapsible mobile drawer on small screens, truncated user name/email to prevent layout shift, and active link highlighting.
- **Small-Screen Table Usability**: Internal horizontal scrolling with minimum widths and multi-line wrapping for model names at tablet breakpoints (1024px).
- **Route Boundaries**: Complete suite of `loading.tsx`, `error.tsx`, and `not-found.tsx` for all 12 core application routes.
- **Field-Level Zod Validation & Toasts**: Instant inline error feedback beneath inputs and automated success/error toast notifications across all operations.
- **Contextual Empty States**: Friendly empty states with reset actions across all tables and charts.

---

## 3. Verified File Map

```
.
├── prisma/
│   ├── schema.prisma                  # Exactly 8 models & 7 enums
│   └── seed.ts                        # Realistic seed generator
├── screenshots/                       # High-res verification screenshots at 1440px
├── src/
│   ├── actions/
│   │   ├── account.ts                 # Password update & security
│   │   ├── assets.ts                  # Hardware asset mutations & CSV import
│   │   ├── audit.ts                   # Audit log CSV export
│   │   ├── departments.ts             # Department CRUD & reference guards
│   │   ├── licenses.ts                # SaaS CRUD, Serializable seat assign, usage CSV
│   │   ├── maintenance.ts             # Maintenance ticket CRUD & lifecycle transitions
│   │   ├── users.ts                   # User CRUD, reactivation, and atomic offboard transaction
│   │   └── vendors.ts                 # Vendor CRUD & reference guards
│   ├── app/
│   │   ├── account/password/          # Password change page (client component & layout)
│   │   ├── api/auth/[...nextauth]/    # NextAuth API route
│   │   ├── assets/                    # Hardware asset catalog & [assetTag] detail page
│   │   ├── audit/                     # Audit trail page
│   │   ├── dashboard/                 # Dashboard view
│   │   ├── departments/               # Department management page
│   │   ├── licenses/                  # SaaS licenses list & [id] detail page
│   │   ├── login/                     # Login page with demo buttons
│   │   ├── maintenance/               # Maintenance tickets page
│   │   ├── users/                     # Users directory & [id] profile page
│   │   ├── vendors/                   # Vendors directory page
│   │   ├── error.tsx                  # Global error boundary
│   │   ├── layout.tsx                 # Root layout with providers
│   │   ├── loading.tsx                # Global loading skeleton
│   │   ├── not-found.tsx              # Global 404 page
│   │   └── page.tsx                   # Root redirect
│   ├── components/
│   │   ├── assets/                    # Asset tables, detail view, modals, QR, CSV import
│   │   ├── audit/                     # Audit table & filters
│   │   ├── dashboard/                 # Analytics charts, KPI summary cards, renewal/warranty panels
│   │   ├── departments/               # Department table & creation/edit modals
│   │   ├── layout/                    # Responsive navbar, notification bell, mobile menu
│   │   ├── licenses/                  # License tables, detail view, seat assigner, usage import modal
│   │   ├── maintenance/               # Maintenance ticket table & logging/update modals
│   │   ├── providers/                 # Session auth provider
│   │   ├── ui/                        # Modal, badge, data-table, empty-state, toast
│   │   ├── users/                     # User directory, employee profile, user forms, offboard modal
│   │   └── vendors/                   # Vendor table & creation/edit modals
│   ├── lib/
│   │   ├── audit-format.ts            # Audit summary formatter
│   │   ├── auth.ts                    # NextAuth configuration & credentials provider
│   │   ├── authz.ts                   # Shared role helper (requireRole, getSessionUser)
│   │   ├── csv-export.ts              # CSV export with currency support
│   │   ├── currency.ts                # Currency conversion helpers
│   │   ├── prisma.ts                  # PrismaClient singleton
│   │   ├── utils.ts                   # Tailwind class merge utility
│   │   └── validations/               # Zod validation schemas
│   ├── middleware.ts                  # Edge route protection
│   └── providers/
│       └── currency-provider.tsx      # Multi-currency provider
├── package.json
└── tsconfig.json
```

---

## 4. Verification Checkpoints

1. **TypeScript**: `npx tsc --noEmit` &rarr; **0 errors**.
2. **ESLint**: `npm run lint` &rarr; **0 errors**.
3. **Next.js Production Build**: `npm run build` &rarr; **Clean build, all 15 routes compiled & optimized**.
4. **Prisma Integrity**: 8 models in `prisma/schema.prisma` mapping 1:1 with live PostgreSQL schema.
5. **No Ghost References**: Zero imports or documentation references to deleted/non-existent files.
