"use client";

import { useState, useEffect } from "react";
import { signOut, useSession } from "next-auth/react";
import {
  Laptop,
  LogOut,
  KeyRound,
  Menu,
  X,
  LayoutDashboard,
  HardDrive,
  Wrench,
  Layers,
  Users,
  Store,
  Building2,
  FileText,
} from "lucide-react";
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
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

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

  const navLinks = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: "/assets", label: "Hardware Assets", icon: HardDrive, exact: false },
    { href: "/maintenance", label: "Maintenance", icon: Wrench, exact: false },
    { href: "/licenses", label: "SaaS Licenses", icon: Layers, exact: false },
    { href: "/users", label: "Employees & Offboarding", icon: Users, exact: false },
    { href: "/vendors", label: "Vendors", icon: Store, exact: false },
    ...(role === "ADMIN"
      ? [{ href: "/departments", label: "Departments", icon: Building2, exact: false }]
      : []),
    { href: "/audit", label: "Audit Logs", icon: FileText, exact: false },
  ];

  const isLinkActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Left Side: Brand & Desktop Nav Links */}
        <div className="flex items-center gap-4 lg:gap-6 min-w-0">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 font-bold text-slate-900 dark:text-white shrink-0"
          >
            <div className="h-9 w-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Laptop className="h-5 w-5" />
            </div>
            <span className="hidden sm:inline-block tracking-tight text-sm lg:text-base font-bold whitespace-nowrap">
              IT Asset &amp; License Hub
            </span>
          </Link>

          {/* Desktop Navigation Links for Admin / IT Manager */}
          {isAdminOrManager && (
            <nav className="hidden xl:flex items-center gap-1 text-xs lg:text-sm font-medium">
              {navLinks.map((link) => {
                const active = isLinkActive(link.href, link.exact);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                      active
                        ? "bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400 font-semibold shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          )}

          {/* Medium screen Nav Links (condensed labels) */}
          {isAdminOrManager && (
            <nav className="hidden md:flex xl:hidden items-center gap-0.5 text-xs font-medium">
              <Link
                href="/dashboard"
                className={`px-2 py-1 rounded-md transition-colors ${
                  pathname === "/dashboard"
                    ? "bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400 font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
              >
                Dashboard
              </Link>
              <Link
                href="/assets"
                className={`px-2 py-1 rounded-md transition-colors ${
                  pathname.startsWith("/assets")
                    ? "bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400 font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
              >
                Assets
              </Link>
              <Link
                href="/maintenance"
                className={`px-2 py-1 rounded-md transition-colors ${
                  pathname.startsWith("/maintenance")
                    ? "bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400 font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
              >
                Service
              </Link>
              <Link
                href="/licenses"
                className={`px-2 py-1 rounded-md transition-colors ${
                  pathname.startsWith("/licenses")
                    ? "bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400 font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
              >
                Licenses
              </Link>
              <Link
                href="/users"
                className={`px-2 py-1 rounded-md transition-colors ${
                  pathname.startsWith("/users")
                    ? "bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400 font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
              >
                Users
              </Link>
              <Link
                href="/vendors"
                className={`px-2 py-1 rounded-md transition-colors ${
                  pathname.startsWith("/vendors")
                    ? "bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400 font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
              >
                Vendors
              </Link>
              {role === "ADMIN" && (
                <Link
                  href="/departments"
                  className={`px-2 py-1 rounded-md transition-colors ${
                    pathname.startsWith("/departments")
                      ? "bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400 font-semibold"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                  }`}
                >
                  Depts
                </Link>
              )}
              <Link
                href="/audit"
                className={`px-2 py-1 rounded-md transition-colors ${
                  pathname.startsWith("/audit")
                    ? "bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400 font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
              >
                Audit
              </Link>
            </nav>
          )}
        </div>

        {/* Right Side: Currency Switcher, Notification Bell, User Details & Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Segmented Currency Toggle (Admin and IT Manager only) */}
          {isAdminOrManager && (
            <div
              className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold shrink-0"
              title={`Configured Exchange Rate: 1 USD = ${rate.toFixed(2)} INR`}
            >
              <button
                type="button"
                onClick={() => handleCurrencyChange("USD")}
                className={`px-2 py-1 rounded-md transition-all ${
                  currency === "USD"
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-bold"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                USD
              </button>
              <button
                type="button"
                onClick={() => handleCurrencyChange("INR")}
                className={`px-2 py-1 rounded-md transition-all ${
                  currency === "INR"
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-bold"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                INR
              </button>
            </div>
          )}

          {/* Notification Bell (Admin and IT Manager only) */}
          {isAdminOrManager && <NotificationBell />}

          {/* User Name & Email: Guaranteed No Wrapping or Overflow */}
          <div className="hidden lg:flex flex-col items-end text-right min-w-0 max-w-[150px] xl:max-w-[190px]">
            <div className="flex items-center gap-1.5 w-full justify-end">
              <span className="text-xs xl:text-sm font-semibold text-slate-900 dark:text-white truncate whitespace-nowrap">
                {session.user.name}
              </span>
              <span
                className={`text-[9px] xl:text-[10px] font-bold px-1.5 py-0.2 rounded-full border uppercase tracking-wider shrink-0 ${roleBadgeColors}`}
              >
                {role.replace("_", " ")}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate whitespace-nowrap w-full">
              {session.user.email}
            </span>
          </div>

          {/* Account Settings Link */}
          <Link
            href="/account/password"
            title="Account Settings & Password"
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold hidden sm:flex items-center gap-1.5 transition-colors shrink-0 ${
              pathname.startsWith("/account")
                ? "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800"
                : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Account</span>
          </Link>

          {/* Sign Out Button */}
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            title="Sign out"
            className="p-2 rounded-lg text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <LogOut className="h-4 w-4" />
          </button>

          {/* Mobile Menu Toggle Button (Visible on screens < md) */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle navigation menu"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 md:hidden transition-colors shrink-0"
          >
            {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Collapsible Navigation Menu (< md screens) */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 pt-3 pb-5 space-y-3 shadow-xl animate-in slide-in-from-top-2">
          {/* Mobile User Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="min-w-0 pr-2">
              <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {session.user.name}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {session.user.email}
              </p>
            </div>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider shrink-0 ${roleBadgeColors}`}
            >
              {role.replace("_", " ")}
            </span>
          </div>

          {/* Mobile Links */}
          {isAdminOrManager && (
            <div className="grid grid-cols-1 gap-1">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const active = isLinkActive(link.href, link.exact);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 font-semibold"
                        : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </div>
          )}

          {/* Account Settings Link in Mobile Menu */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <Link
              href="/account/password"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                pathname.startsWith("/account")
                  ? "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 font-semibold"
                  : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <KeyRound className="h-4 w-4 shrink-0" />
              <span>Account Security &amp; Password</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
