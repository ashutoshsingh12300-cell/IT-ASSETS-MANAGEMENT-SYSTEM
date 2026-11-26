# Project Status & Architectural Overview for Claude

**Project**: Enterprise IT Asset & SaaS License Management System  
**Framework**: Next.js 14.2.35 (App Router, Server Actions) + TypeScript + Tailwind CSS + shadcn/ui  
**Database**: PostgreSQL (Supabase Connection Pooler) + Prisma ORM v5.22.0  
**Authentication**: NextAuth.js v4 (JWT session strategy, bcryptjs password hashing)  
**Charts & Visuals**: Recharts v3 + Lucide React + TanStack Table v8  
**Verification Date**: November 2026  

---

## 1. Executive Summary

This repository contains a full-stack, enterprise-grade IT Asset Management (ITAM) and SaaS Management Platform (SMP). It handles hardware lifecycles, SaaS seat governance, maintenance ticketing, vendor & department directories, append-only audit logging in application code (no update or delete paths exist), and automated 1-click employee offboarding with atomic transactions.

### Key Architectural Truths:
- **8 Prisma Models**: Exactly 8 models exist in `prisma/schema.prisma` (`User`, `Department`, `Vendor`, `HardwareAsset`, `SaaSLicense`, `LicenseSeat`, `MaintenanceLog`, `AuditLog`) and 7 enums.
- **Append-Only Audit Trail**: Audit logging is append-only in application code (no update or delete paths exist).
- **Offboarding Location**: Offboarding logic lives in `src/actions/users.ts` (`deactivateAndOffboardEmployee`). There is no separate `offboarding.ts`.
- **Seat Handling on Offboarding**: When an employee is offboarded, their assigned SaaS seats are **deleted** (`prisma.licenseSeat.deleteMany({ where: { userId } })`) in the transaction, instantly freeing up organization seat capacity.
- **Strict USD Storage**: All monetary fields (`purchaseCost`, `cost`, `monthlyBudget`) are stored strictly in base USD. Multi-currency conversions (USD / INR) happen dynamically at render time without database drift.
- **Serializable Seat Assignment**: Seat allocations run inside a Prisma transaction with `isolationLevel: Prisma.TransactionIsolationLevel.Serializable` to eliminate concurrency race conditions.
- **Server Action Contract & Shared Error Handling**: Every server action returns `{ success: boolean, data?: any, error?: string }` and never throws uncaught exceptions to the UI, utilizing the shared `handleActionError` in `src/lib/action-errors.ts`.
- **Shared Role Authorization**: All server actions utilize the shared helpers `requireRole()` and `getSessionUser()` from `src/lib/authz.ts`.
- **Accurate File Structure**: Every referenced file in this document and `README.md` actually exists in the repository.

---

## 2. Implemented Modules & Technical Verification

### A. Authentication, Roles & Security
- **NextAuth.js (`src/lib/auth.ts`)**: Credentials provider with bcryptjs password comparison. Transmits user `role`, `id`, `name`, `email`, and `mustChangePassword` into the JWT token and session.
- **In-Memory Login Rate Limiting**: Tracks failed authentication attempts per normalized email in an in-memory Map. Maximum 5 failed attempts within a 15-minute window (`WINDOW_MS = 15 * 60 * 1000`). Resets on successful authentication, on admin password reset via `clearLoginAttempts(email)`, or on server process restart.
- **60-Second Database Session Re-check**: The NextAuth JWT callback re-queries PostgreSQL at most once every 60 seconds (`now - lastChecked >= 60 * 1000`) for the active user's `isActive`, `role`, and `mustChangePassword`. If the user is deactivated (`isActive: false`) or deleted, the token is emptied, immediately forcing a redirect to `/login` without waiting for token expiry.
- **First-Login Password Flow & Admin Reset**:
  - `createUser` and `resetUserPassword(userId)` in `src/actions/users.ts` generate secure temporary passwords, hash them with `bcryptjs`, set `mustChangePassword: true`, and present the plaintext password once in the UI modal. Admin password reset also clears that email's rate-limiting counter and prevents self-resets.
  - Edge `middleware.ts` intercepts requests with `token.mustChangePassword === true` and redirects them to `/account/password` (exempting `/account/password`, `/api/auth/*`, and static assets).
  - Server actions guarded by `getSessionUser()` and `requireRole()` in `src/lib/authz.ts` reject operations with `"You must change your temporary password first"` unless `{ allowPasswordChange: true }` is explicitly passed.
  - `changePassword` in `src/actions/account.ts` validates the current password, updates the hash, sets `mustChangePassword: false`, writes an append-only audit log, signs out the session, and redirects to `/login?message=Password changed. Please sign in again.`.
- **Deactivation Enforcement**: Users with `isActive = false` cannot sign in, and `deactivateAndOffboardEmployee` rejects already deactivated users.
- **Edge Route Protection (`src/middleware.ts`)**: Edge middleware intercepts unauthenticated or unauthorized access to `/assets`, `/licenses`, `/maintenance`, `/departments`, `/vendors`, `/users`, and `/audit`, redirecting unauthorized roles to `/dashboard`.

### B. Multi-Currency Engine (USD & INR)
- **Zero-Drift Implementation**: Base currency is strictly USD in PostgreSQL.
- **Formatting & Conversion (`src/lib/currency.ts`)**: Formats numbers via `Intl.NumberFormat` (`en-US` for USD, `en-IN` for INR, e.g. `₹8,26,075`).
- **React Context (`src/providers/currency-provider.tsx`)**: `CurrencyProvider` wraps the root layout and exposes the `useCurrency()` hook across client components and charts.
- **Persistence**: Persisted via the `currency` HTTP cookie for 1 year via `src/actions/currency.ts`.
- **Segmented Toggle**: Present in the navbar for `ADMIN` and `IT_MANAGER`; hidden for `EMPLOYEE`.

### C. Hardware Asset Management (`/assets`, `/assets/[assetTag]`)
- **TanStack Table v8**: Fuzzy search, filters for Status (`IN_STORAGE`, `ASSIGNED`, `IN_MAINTENANCE`, `RETIRED`, `DISPOSED`, `MISSING`), Type (`LAPTOP`, `DESKTOP`, `SERVER`, `MONITOR`, etc.), and Department.
- **Lifecycle Mutations (`src/actions/assets.ts`)**:
  - `createAsset`: Creates hardware with Zod validation and audit log.
  - `updateAsset`: Edits specifications and vendor/department links. When changing status to `RETIRED`, `DISPOSED`, or `MISSING`, cancels all open maintenance tickets in the same transaction.
  - `assignAsset`: Allocates device to active employee, records assignment date, and sets status `ASSIGNED`.
  - `returnAsset`: Returns device to `IN_STORAGE`, clearing employee custody.
  - `changeAssetStatus`: Transitions status. Retiring or disposing requires explicit confirmation. Moving to `RETIRED`, `DISPOSED`, or `MISSING` automatically cancels open tickets and appends `"Cancelled: asset marked <status>"` to the ticket descriptions.
  - `deleteAsset`: Deletes asset only if not currently assigned to an employee.
- **Warranty Badges & Alerts**: Dynamic calculation of warranty expiration (`Active`, `Expiring Soon` within 60 days, `Expired`, `None`) computed on-the-fly without database flags.
- **Asset Detail View (`/assets/[assetTag]`)**: Complete hardware specifications, custodian info, total lifetime maintenance costs, printable QR code modal, and recent audit activity timeline.
- **In-Browser CSV Import**: Client-side parsing via `papaparse`, row-level Zod validation (rejects files > 500 rows), duplicate detection by `assetTag` or `serialNumber`, and atomic batch creation. Returns `{ imported, skippedDuplicates, invalid: [{ row, errors }] }`.

### D. SaaS Licenses & Subscriptions (`/licenses`, `/licenses/[id]`)
- **Amortization**: Normalizes monthly costs across `MONTHLY`, `QUARTERLY`, and `ANNUAL` billing cycles.
- **Renewal Alert Engine**: Computes renewal status (`OK`, `Due soon` within 30 days, `Overdue`) dynamically from `renewalDate`. Cancelled licenses are strictly excluded from notification counts, dashboard renewal panels, and the table badge column; expired licenses are marked `Overdue`.
- **Serializable Seat Allocation Guard (`src/actions/licenses.ts`)**:
  - `assignSeat`: Runs inside a transaction with `isolationLevel: Prisma.TransactionIsolationLevel.Serializable`. Rejects assignments if `activeSeats >= seatsTotal` or user is already assigned.
  - `revokeSeat`: Marks seat `REVOKED` or removes it, freeing capacity.
  - `markSeatUsedToday`: Sets `lastUsedAt` to current timestamp.
  - `importSeatUsage`: Bulk updates `lastUsedAt` from a CSV with `userEmail` and `lastUsedDate` (rejects files > 1000 rows and future dates), returning counts for updated seats, unmatched emails, and invalid rows.
- **Wasted Spend Calculation**: Quantifies dollar waste on seats where `lastUsedAt > 30 days` or `lastUsedAt == null`.

### E. Maintenance & Repair Hub (`/maintenance`)
- **Ticket Table (`MaintenanceTable`)**: Displays tickets with search, filters (Status, Type), sortable columns, pagination, and linked asset tags.
- **Strict Ticket Lifecycle State Machine (`src/actions/maintenance.ts`)**:
  - Valid transitions: `SCHEDULED` &rarr; `IN_PROGRESS` or `CANCELLED`; `IN_PROGRESS` &rarr; `COMPLETED` or `CANCELLED`.
  - `COMPLETED` and `CANCELLED` are terminal states. Any other transition is rejected.
- **Ticket Completion Safeguards**: Completing a ticket sets `completionDate` and atomically restores the asset status to `ASSIGNED` if an assignee exists, or `IN_STORAGE` if unassigned, **only** if the asset's current status is `IN_MAINTENANCE` and no other open tickets exist. Assets marked `RETIRED`, `DISPOSED`, or `MISSING` are never altered.
- **Employee Issue Reporting (`reportMaintenanceIssue`)**: Employees can report issues on their own assigned devices. Creates a `SCHEDULED` ticket of forced type `REPAIR` and does **not** change the asset status (remains `ASSIGNED`). Rejects if an open ticket already exists for that device. Asset transitions to `IN_MAINTENANCE` only when IT sets ticket to `IN_PROGRESS`.

### F. Departments & Vendors Management (`/departments`, `/vendors`)
- **Departments (`src/actions/departments.ts`)**: Admin-only CRUD for name, code, cost center, and monthly budget in USD. Safely prevents deletion if active employees, assets, or licenses reference the department.
- **Vendors (`src/actions/vendors.ts`)**: Admin & IT Manager CRUD for company name, contact rep, email, phone, website, and address. Safely prevents deletion if referenced by assets or licenses.
- **Dropdown Integration**: Asset and license forms read dynamically from these tables.

### G. Users Management & 1-Click Atomic Offboarding (`/users`, `/users/[id]`)
- **User Directory**: Search and filter company employees by role, department, and active status.
- **User Creation & Editing (`src/actions/users.ts`)**:
  - `createUser`: Admin creates user with name, email, role, department, job title, and hashed temporary password (`mustChangePassword: true`).
  - `updateUser`: Updates role, department, and job title. Safeguarded so Admins cannot change their own role or demote the last active Admin.
  - `resetUserPassword`: Admin generates new temporary password, sets `mustChangePassword: true`, clears failed-login attempts, and cannot target own account.
  - `reactivateUser`: Reactivates an offboarded employee.
- **1-Click Atomic Offboarding (`deactivateAndOffboardEmployee` in `src/actions/users.ts`)**:
  - Validates that target user is currently active (rejects already offboarded users).
  - Executed inside a single atomic database transaction:
    1. Returns all assigned hardware assets to `IN_STORAGE`.
    2. **Deletes all active license seats** (`prisma.licenseSeat.deleteMany`) to immediately reclaim capacity.
    3. Deactivates user account (`isActive = false`).
    4. Writes an append-only `EMPLOYEE_OFFBOARDING_COMPLETED` audit log entry with notes.
  - Confirmation modal lists exact hardware serial numbers and SaaS subscriptions to be reclaimed prior to execution.

### H. Compliance & Audit Trail (`/audit`)
- **Append-Only in Application Code**: Audit records are strictly append-only; no update or delete paths exist in application code.
- **Server-Side Pagination & Filtering (`src/actions/audit.ts`)**: 25 records per page with filters for Action (`CREATE`, `UPDATE`, `DELETE`, `ASSIGN`, `RETURN`, `STATUS_CHANGE`), Entity Type, Actor, and Date Range.
- **Human-Readable Summaries**: Details JSON is transformed into concise, plain-English change descriptions via `src/lib/audit-format.ts`.
- **Entity Deep-Linking**: Active links to referenced assets, licenses, or users where records still exist.
- **CSV Export**: Filtered audit records can be exported directly to a compliance CSV file.

### I. Alerts & Notification Center
- **Navbar Notification Bell (`src/actions/alerts.ts`)**: Notification count and interactive dropdown for Admins and IT Managers:
  - SaaS licenses renewing within 30 days or overdue (excluding cancelled)
  - Hardware asset warranties expiring within 60 days
  - Open maintenance tickets requiring attention
- **Dashboard Alert Panels**: Dedicated chronological panels for "Warranty Expiring in 60 Days" and "Warranty Expired" (excluding retired and disposed equipment).

### J. UI Polish, Usability & Responsive Navigation
- **Responsive Navbar (375px–1440px)**:
  - Desktop (`>= 1280px`): Primary links (`Dashboard`, `Assets`, `Maintenance`, `Licenses`, `Users`) + `More ▾` dropdown (`Vendors`, `Departments` [Admin], `Audit Logs`).
  - Mobile & Tablet (`< 1280px`): Collapsible drawer menu triggered by a hamburger button with touch targets `>= 40px`.
  - Truncated user name/email preventing layout shift.
  - Active route highlighting across all links.
- **Small-Screen Table Usability**: Internal horizontal scrolling with minimum widths and multi-line wrapping for model names at tablet breakpoints (1024px).
- **Route Boundaries**: Complete suite of `loading.tsx`, `error.tsx`, and `not-found.tsx` for all core application routes.
- **Field-Level Zod Validation & Toasts**: Instant inline error feedback beneath inputs and automated success/error toast notifications across all operations.
- **Contextual Empty States**: Friendly empty states with reset actions across all tables and charts.

### K. Centralized Action Error Handling
- **Shared Helper (`src/lib/action-errors.ts`)**:
  - `handleActionError` maps Prisma codes (`P2002`, `P2003`, `P2025`) and Zod validation errors to human-friendly strings without leaking database internals.
  - Used consistently across all server actions in `src/actions/*.ts`.

---

## 3. Known Limitations

1. **Fixed Exchange Rate**: Multi-currency conversion uses a static exchange rate (`NEXT_PUBLIC_USD_TO_INR`, default `86.50`) configured at deployment/runtime rather than querying live financial FX market APIs.
2. **In-Memory Rate Limiting**: Authentication rate limiting (5 failed attempts per 15 minutes) is stored in local Node.js process memory. It resets when the server process restarts and does not synchronize across distributed, multi-instance, or serverless deployments (would require Redis/Upstash in clustered environments).
3. **No Email Notifications**: System alerts (warranty expirations, license renewals, maintenance tickets) are surfaced entirely in-app via the navbar notification bell, dashboard widgets, and contextual status badges; no external SMTP provider or email notification worker is configured.
4. **No Live FX**: There is no background worker or external API integration to fetch fluctuating exchange rates in real-time.

---

## 4. Verified File Map

```
.
├── prisma/
│   ├── schema.prisma                  # Exactly 8 models & 7 enums
│   └── seed.ts                        # Realistic seed generator
├── screenshots/                       # 22 full-page verification screenshots at 1440px
├── src/
│   ├── actions/
│   │   ├── account.ts                 # Password update & security
│   │   ├── alerts.ts                  # Notification bell counts & queries
│   │   ├── assets.ts                  # Hardware asset mutations & CSV import
│   │   ├── audit.ts                   # Audit log CSV export
│   │   ├── currency.ts                # Server action to set currency cookie
│   │   ├── departments.ts             # Department CRUD & reference guards
│   │   ├── licenses.ts                # SaaS CRUD, Serializable seat assign, usage CSV
│   │   ├── maintenance.ts             # Maintenance ticket CRUD & lifecycle transitions
│   │   ├── users.ts                   # User CRUD, admin reset, and atomic offboard transaction
│   │   └── vendors.ts                 # Vendor CRUD & reference guards
│   ├── app/
│   │   ├── account/password/          # Password change page (client component & layout)
│   │   ├── api/auth/[...nextauth]/    # NextAuth API route
│   │   ├── assets/                    # Hardware asset catalog & [assetTag] detail page
│   │   ├── audit/                     # Audit trail page
│   │   ├── dashboard/                 # Executive & Employee dashboard view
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
│   │   ├── layout/                    # Responsive navbar, notification bell, mobile drawer
│   │   ├── licenses/                  # License tables, detail view, seat assigner, usage import modal
│   │   ├── maintenance/               # Maintenance ticket table & logging/update modals
│   │   ├── providers/                 # Session auth provider
│   │   ├── ui/                        # Modal, badge, data-table, empty-state, toast
│   │   ├── users/                     # User directory, employee profile, user forms, offboard modal
│   │   └── vendors/                   # Vendor table & creation/edit modals
│   ├── lib/
│   │   ├── action-errors.ts           # Centralized action error handler
│   │   ├── audit-format.ts            # Audit summary formatter
│   │   ├── auth.ts                    # NextAuth configuration & rate limiting
│   │   ├── authz.ts                   # Shared role helper (requireRole, getSessionUser)
│   │   ├── csv-export.ts              # CSV export with currency support
│   │   ├── currency.ts                # Currency conversion helpers
│   │   ├── prisma.ts                  # PrismaClient singleton
│   │   ├── utils.ts                   # Tailwind class merge utility
│   │   └── validations/               # Zod validation schemas
│   ├── middleware.ts                  # Edge route protection & mustChangePassword redirect
│   ├── providers/
│   │   └── currency-provider.tsx      # Multi-currency provider
│   └── types/
│       └── next-auth.d.ts             # NextAuth type extensions
├── package.json
└── tsconfig.json
```

---

## 5. Verification Checkpoints

1. **TypeScript**: `npx tsc --noEmit` &rarr; **0 errors**.
2. **ESLint**: `npm run lint` &rarr; **0 errors**.
3. **Next.js Production Build**: `npm run build` &rarr; **Clean build, all 15 routes compiled & optimized**.
4. **Prisma Integrity**: 8 models in `prisma/schema.prisma` mapping 1:1 with live PostgreSQL schema.
5. **No Ghost References**: Zero imports or documentation references to deleted/non-existent files.
