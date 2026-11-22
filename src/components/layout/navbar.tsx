"use client";

import { signOut, useSession } from "next-auth/react";
import { Laptop, LogOut, KeyRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCurrency } from "@/providers/currency-provider";
import { Currency } from "@/lib/currency";
import { NotificationBell } from "@/components/layout/notification-bell";

export function Navbar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const { currency, setCurrency, rate } = useCurrency();

  if (!session?.user) return null;

  const role = session.user.role;
  const isAdminOrManager = role === "ADMIN" || role === "IT_MANAGER";

  const handleCurrencyChange = async (newCurr: Currency) => {
    if (newCurr === currency) return;
    await setCurrency(newCurr);
    router.refresh();
  };

  const roleBadgeColors = {
    ADMIN: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800",
    IT_MANAGER: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800",
    EMPLOYEE: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800",
  }[role] || "bg-slate-500/10 text-slate-700 border-slate-200";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-8">
          <Link href="/dashboard" className="flex items-center gap-2.5 font-bold text-slate-900 dark:text-white">
            <div className="h-9 w-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <Laptop className="h-5 w-5" />
            </div>
            <span className="hidden sm:inline-block tracking-tight text-base font-bold">
              IT Asset &amp; License Hub
            </span>
          </Link>

          {/* Navigation Links for Admin / IT Manager */}
          {isAdminOrManager && (
            <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
              <Link
                href="/dashboard"
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  pathname === "/dashboard"
                    ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Dashboard
              </Link>
              <Link
                href="/assets"
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  pathname.startsWith("/assets")
                    ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Hardware Assets
              </Link>
              <Link
                href="/maintenance"
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  pathname.startsWith("/maintenance")
                    ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Maintenance
              </Link>
              <Link
                href="/licenses"
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  pathname.startsWith("/licenses")
                    ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                SaaS Licenses
              </Link>
              <Link
                href="/users"
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  pathname.startsWith("/users")
                    ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Employees &amp; Offboarding
              </Link>
              <Link
                href="/vendors"
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  pathname.startsWith("/vendors")
                    ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Vendors
              </Link>
              {role === "ADMIN" && (
                <Link
                  href="/departments"
                  className={`px-3 py-1.5 rounded-lg transition-colors ${
                    pathname.startsWith("/departments")
                      ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Departments
                </Link>
              )}
              <Link
                href="/audit"
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  pathname.startsWith("/audit")
                    ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Audit Logs
              </Link>
            </nav>
          )}
        </div>

        {/* Currency Switcher & User Actions */}
        <div className="flex items-center gap-4">
          {/* Segmented Currency Toggle (Admin and IT Manager only) */}
          {isAdminOrManager && (
            <div
              className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              title={`Configured Exchange Rate: 1 USD = ${rate.toFixed(2)} INR`}
            >
              <button
                type="button"
                onClick={() => handleCurrencyChange("USD")}
                className={`px-2.5 py-1 rounded-md transition-all ${
                  currency === "USD"
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm font-bold"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                USD
              </button>
              <button
                type="button"
                onClick={() => handleCurrencyChange("INR")}
                className={`px-2.5 py-1 rounded-md transition-all ${
                  currency === "INR"
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm font-bold"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                INR
              </button>
            </div>
          )}

          {/* Notification Bell (Admin and IT Manager only) */}
          {isAdminOrManager && <NotificationBell />}

          <div className="hidden sm:flex flex-col items-end text-right">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                {session.user.name}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider ${roleBadgeColors}`}
              >
                {role.replace("_", " ")}
              </span>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {session.user.email}
            </span>
          </div>

          <Link
            href="/account/password"
            title="Account Settings & Password"
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              pathname.startsWith("/account")
                ? "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800"
                : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Account</span>
          </Link>

          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            title="Sign out"
            className="p-2 rounded-lg text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
