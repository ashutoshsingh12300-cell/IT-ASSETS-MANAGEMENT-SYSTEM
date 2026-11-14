# IT Asset & SaaS License Management System

An enterprise-grade IT Asset Management (ITAM) and SaaS Management Platform (SMP) built with **Next.js 14 (App Router)**, **TypeScript**, **Prisma ORM**, **Supabase PostgreSQL**, **NextAuth.js**, **Tailwind CSS**, and **shadcn/ui**.

Designed specifically for IT administrators, operations managers, and enterprise employees to track hardware lifecycles, monitor SaaS license utilization, eliminate wasted subscription spend, generate QR code asset labels, export filtered inventories to CSV, and automate employee offboarding in one atomic transaction.

---

## 🌟 Key Features & Implemented Capabilities

### 1. Enterprise Role-Based Access Control (RBAC)
- **Role Hierarchy**: `ADMIN`, `IT_MANAGER`, and `EMPLOYEE`.
- **Server-Side Enforcement**: Dual-layer security utilizing Next.js edge `middleware.ts` combined with server-action authorization checks (`requireAuthorizedUser()`).
- **Employee Portal**: Employees logging in see their assigned hardware devices and SaaS licenses with administrative controls hidden.
- **URL Tampering Protection**: Direct attempts by non-privileged roles to navigate to `/assets`, `/licenses`, or `/users` are intercepted and redirected to `/dashboard`.
- **Account Deactivation Lockout**: Inactive users (`isActive = false`) are rejected at the authentication layer (`src/lib/auth.ts`) with a clear deactivation alert.

### 2. Hardware Assets Lifecycle Management (`/assets`)
- **Advanced TanStack Table v8**: Reusable, highly performant table with global fuzzy search, status filters (`IN_STORAGE`, `ASSIGNED`, `IN_MAINTENANCE`, `RETIRED`, `DISPOSED`, `MISSING`), asset type filters (`LAPTOP`, `DESKTOP`, `SERVER`, `MONITOR`, etc.), department filters, sortable column headers, and pagination.
- **Zod Schema Validation**: Form inputs validated via strict Zod schemas with formatted error feedback.
- **Assign & Return Actions**:
  - **Assign**: Binds asset to employee ID, sets assignment timestamp, changes status to `ASSIGNED`, and writes an `AuditLog` row.
  - **Return**: Unassigns user, marks status `IN_STORAGE`, and writes an `AuditLog` row.
- **Asset Status Transitions**: Direct manual status transitions for `IN_MAINTENANCE` and `RETIRED`.
- **QR Code Tracking System**:
  - Modal with dynamic QR code generated via `qrcode.react` encoding deep-link `/assets/[assetTag]`.
  - Printable asset tag label with barcode-style asset tag, serial number, and specifications.
  - Authenticated detail page at `/assets/[assetTag]` enabling instant lookups when scanned with a mobile device or barcode scanner (requires sign-in, with employee view scoped to their own devices).
- **CSV Export**: Instant CSV export capturing the currently filtered, searched, and sorted hardware inventory.

### 3. SaaS Licenses & Subscription Optimization (`/licenses`)
- **Seat Utilization Metrics**: Visual progress bar indicating active seats vs. total seats and real-time utilization percentages.
- **Normalized Monthly Cost Calculations**: Automatically normalizes monthly equivalent costs:
  $$\text{Monthly} = \text{cost}, \quad \text{Quarterly} = \frac{\text{cost}}{3}, \quad \text{Annual} = \frac{\text{cost}}{12}$$
- **Dynamic Renewal Proximity**: Computes "Expiring Soon" status dynamically based on renewal dates falling within 30 days without stale static flags.
- **Seat Assignment Guard**:
  - Seat allocations execute inside a **Prisma `$transaction`**.
  - Strict guard rejects assignments if $\text{activeSeats} \ge \text{totalSeats}$.
  - Handles previously revoked junction records gracefully, preventing PostgreSQL `P2002` unique constraint violations on `[licenseId, userId]`.
- **Audit Logging**: Every seat assignment and revocation writes an immutable `AuditLog` row.
- **CSV Export**: Instant export of all filtered SaaS license records and calculated monthly spend.

### 4. Real-Time Executive & Operations Dashboard (`/dashboard`)
- **KPI Summary Cards**: Total Hardware Assets, % Assigned Utilization, Total Monthly SaaS Spend, and Cumulative Hardware Purchase Cost.
- **Recharts Analytics**:
  1. **Department Spend vs. Budget**: Compares monthly SaaS expenditure per department against monthly budgets, highlighting departments at or over budget.
  2. **Seat Utilization**: Visualizes used vs. unused capacity per software application.
  3. **Wasted Spend Optimization**: Calculates monthly dollar loss from inactive/stale seats (assigned seats where `lastUsedAt > 30 days` or `lastUsedAt == null`) valued at cost per seat.
- **Renewals Due in 30 Days Panel**: Sorted chronological panel showing approaching renewals, remaining days, and monthly spend.
- **Database-Driven**: All figures derived from live relational queries via Prisma.

### 5. Automated 1-Click Employee Offboarding (`/users/[id]`)
- Comprehensive user profile showing employee details, assigned hardware devices, and active software seats.
- **Atomic Deactivation Transaction**:
  - Returns all hardware assets to `IN_STORAGE`.
  - Revokes all assigned SaaS license seats.
  - Sets user account `isActive: false`.
  - Logs high-level `EMPLOYEE_OFFBOARDING_COMPLETED` audit record.
  - Prevents the offboarded user from authenticating into the platform.

---

## 🛠 Tech Stack

- **Framework**: [Next.js 14 (App Router)](https://nextjs.org/)
- **Language**: [TypeScript](https://www.typescriptlang.org/) (Strict mode, zero `tsc` errors)
- **Database**: [PostgreSQL on Supabase](https://supabase.com/)
- **ORM**: [Prisma v5.22](https://www.prisma.io/)
- **Authentication**: [NextAuth.js v4](https://next-auth.js.org/) (JWT session strategy)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) & [shadcn/ui](https://ui.shadcn.com/)
- **Data Table**: [@tanstack/react-table v8](https://tanstack.com/table)
- **Data Visualization**: [Recharts v3](https://recharts.org/)
- **Validation**: [Zod v4](https://zod.dev/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **QR Codes**: [qrcode.react](https://github.com/zpao/qrcode.react)

---

## 📁 Project Structure

```
├── prisma/
│   ├── schema.prisma        # Prisma schema with 9 models, 7 enums, and relations
│   └── seed.ts              # Seed script (5 departments, 16 vendors, 28 users, 50 assets, 10 licenses)
├── src/
│   ├── actions/             # Server Actions (Mutations & Business Logic)
│   │   ├── assets.ts        # Create, update, delete, assign, return, status change
│   │   ├── licenses.ts      # Create, update, delete, assignSeat (Tx), revokeSeat (Tx)
│   │   └── users.ts         # Offboarding atomic transaction
│   ├── app/                 # Next.js App Router Pages
│   │   ├── api/auth/        # NextAuth API endpoints
│   │   ├── assets/          # Hardware assets table & QR scanner landing page
│   │   ├── dashboard/       # Executive & Employee dashboard views
│   │   ├── licenses/        # SaaS licenses table & seat allocation detail view
│   │   ├── login/           # Authentication portal with suspense boundary
│   │   └── users/           # User management & employee profile views
│   ├── components/          # React & shadcn/ui components
│   │   ├── assets/          # Asset tables, modals, forms, and QR modals
│   │   ├── dashboard/       # Recharts visualizers and KPI metrics
│   │   ├── layout/          # Responsive navigation bar and headers
│   │   ├── licenses/        # License tables, progress bars, and seat allocation forms
│   │   ├── ui/              # Reusable UI primitives (buttons, dialogs, badges, tanstack data-table)
│   │   └── users/           # User tables, offboarding confirmation dialogs
│   ├── lib/                 # Core Utilities
│   │   ├── auth.ts          # NextAuth configuration and credentials validation
│   │   ├── prisma.ts        # Global PrismaClient singleton
│   │   └── utils.ts         # Tailwind merger, CSV export helper, currency formatters
│   └── middleware.ts        # Edge route protection & RBAC redirector
├── .env.example             # Template environment configuration
├── package.json             # Dependencies and build scripts
└── tsconfig.json            # TypeScript configuration
```

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js 18.17+ or 20+
- Access to a PostgreSQL database (e.g. Supabase)

### 2. Installation
```bash
npm install
```

### 3. Environment Setup
Create a `.env` file in the root directory:
```env
DATABASE_URL="postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres?schema=public&connect_timeout=30&pool_timeout=30"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-32-character-secret-key-here"
```

### 4. Database Setup & Seeding
Push the schema to your PostgreSQL database and run the comprehensive seed script:
```bash
npx prisma db push
npm run db:seed
```

### 5. Running the Application
```bash
# Development mode
npm run dev

# Production build & start
npm run build
npm run start
```
Visit `http://localhost:3000` in your browser.

---

## 🔑 Demo Credentials

| Role | Email | Password | Access Level |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@company.com` | `Admin123!` | Full System Access (Assets, Licenses, Users, Offboarding, All Analytics) |
| **IT Manager** | `itmanager@company.com` | `Manager123!` | Operations Management (Assets, Licenses, Allocations, Analytics) |
| **Employee** | `employee@company.com` | `Employee123!` | Self-Service Portal (Personal Assets & SaaS Seats) |

---

## 🛡 Security & Verification Highlights

- **TypeScript Compilation**: `npx tsc --noEmit` passes with 0 errors.
- **Production Build**: `npm run build` compiles all 10 routes cleanly with optimized client and server bundles.
- **Audit Logging**: Every critical mutation (`CREATE`, `UPDATE`, `DELETE`, `ASSIGN`, `RETURN`, `STATUS_CHANGE`) records actor identity, action type, entity ID, metadata JSON, and ISO timestamp.
- **Race Condition Prevention**: Prisma `$transaction` blocks double assignments and prevents seat capacity overflow.
