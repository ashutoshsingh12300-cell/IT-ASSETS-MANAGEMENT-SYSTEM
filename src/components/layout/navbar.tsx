"use client";

import { useState, useEffect, useRef } from "react";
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
  ChevronDown,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCurrency } from "@/providers/currency-provider";
import { Currency } from "@/lib/currency";
import { formatEnumLabel } from "@/lib/utils";
import { NotificationBell } from "@/components/layout/notification-bell";

export function Navbar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const { currency, setCurrency, rate } = useCurrency();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  // Close menus on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsMoreOpen(false);
  }, [pathname]);

  // Click outside and escape key handling for More dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target as Node)) {
        setIsMoreOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsMoreOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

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

  // Primary desktop navigation links (>= 1280px)
  const primaryLinks = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: "/assets", label: "Assets", icon: HardDrive, exact: false },
    { href: "/maintenance", label: "Maintenance", icon: Wrench, exact: false },
    { href: "/licenses", label: "Licenses", icon: Layers, exact: false },
    { href: "/users", label: "Users", icon: Users, exact: false },
  ];

  // Secondary desktop navigation links placed under the "More" dropdown
  const moreLinks = [
    { href: "/vendors", label: "Vendors", icon: Store, exact: false },
    ...(role === "ADMIN"
      ? [{ href: "/departments", label: "Departments", icon: Building2, exact: false }]
      : []),
    { href: "/audit", label: "Audit Logs", icon: FileText, exact: false },
  ];

  // Full links list for the collapsible drawer (< 1280px)
  const allDrawerLinks = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
    ...(isAdminOrManager
      ? [
          { href: "/assets", label: "Hardware Assets", icon: HardDrive, exact: false },
          { href: "/maintenance", label: "Maintenance", icon: Wrench, exact: false },
          { href: "/licenses", label: "SaaS Licenses", icon: Layers, exact: false },
          { href: "/users", label: "Users & Offboarding", icon: Users, exact: false },
          { href: "/vendors", label: "Vendors", icon: Store, exact: false },
          ...(role === "ADMIN"
            ? [{ href: "/departments", label: "Departments", icon: Building2, exact: false }]
            : []),
          { href: "/audit", label: "Audit Logs", icon: FileText, exact: false },
        ]
      : []),
  ];

  const isLinkActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  };

  const isMoreActive = moreLinks.some((l) => isLinkActive(l.href, l.exact));

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
      <div className="w-full max-w-7xl 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 lg:gap-4">
        {/* Left Side: Brand & Desktop Nav Links */}
        <div className="flex items-center gap-3 lg:gap-5 min-w-0">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 font-bold text-slate-900 dark:text-white shrink-0 hover:opacity-90 transition-opacity"
          >
            <div className="h-9 w-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Laptop className="h-5 w-5" />
            </div>
            <span className="hidden sm:inline-block tracking-tight text-sm lg:text-base font-bold whitespace-nowrap">
              IT Asset &amp; License Hub
            </span>
          </Link>

          {/* Desktop Navigation Links for Admin / IT Manager (>= 1280px) */}
          {isAdminOrManager && (
            <nav className="hidden xl:flex items-center gap-1 text-xs lg:text-sm font-medium">
              {primaryLinks.map((link) => {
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

              {/* Desktop "More" Dropdown for Vendors, Departments & Audit Logs */}
              <div className="relative" ref={moreMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsMoreOpen(!isMoreOpen)}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap font-medium ${
                    isMoreActive
                      ? "bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400 font-semibold shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  }`}
                  aria-expanded={isMoreOpen}
                  aria-haspopup="true"
                >
                  <span>More</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      isMoreOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isMoreOpen && (
                  <div className="absolute left-0 mt-2 w-52 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl py-1.5 z-50 animate-in fade-in-0 zoom-in-95">
                    {moreLinks.map((link) => {
                      const Icon = link.icon;
                      const active = isLinkActive(link.href, link.exact);
                      return (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={() => setIsMoreOpen(false)}
                          className={`flex items-center gap-2.5 px-3 py-2 text-xs lg:text-sm font-medium transition-colors ${
                            active
                              ? "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 font-semibold"
                              : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                          <span>{link.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </nav>
          )}

          {/* Desktop Navigation Link for Employee role (>= 1280px) */}
          {!isAdminOrManager && (
            <nav className="hidden xl:flex items-center gap-1 text-xs lg:text-sm font-medium">
              <Link
                href="/dashboard"
                className={`px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                  pathname === "/dashboard"
                    ? "bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400 font-semibold shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/50"
                }`}
              >
                Dashboard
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

          {/* User Name & Email: Guaranteed No Wrapping or Overflow (>= 1024px) */}
          <div className="hidden lg:flex flex-col items-end text-right min-w-0 max-w-[150px] xl:max-w-[190px]">
            <div className="flex items-center gap-1.5 w-full justify-end">
              <span className="text-xs xl:text-sm font-semibold text-slate-900 dark:text-white truncate whitespace-nowrap">
                {session.user.name}
              </span>
              <span
                className={`text-[9px] xl:text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider whitespace-nowrap shrink-0 leading-5 ${roleBadgeColors}`}
              >
                {formatEnumLabel(role)}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate whitespace-nowrap w-full">
              {session.user.email}
            </span>
          </div>

          {/* Account Settings Link (>= 1280px) */}
          <Link
            href="/account/password"
            title="Account Settings & Password"
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold hidden xl:flex items-center gap-1.5 transition-colors shrink-0 ${
              pathname.startsWith("/account")
                ? "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800"
                : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Account</span>
          </Link>

          {/* Sign Out Button */}
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            title="Sign out"
            className="p-2 rounded-lg text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <LogOut className="h-4 w-4" />
          </button>

          {/* Collapsible Drawer Toggle Button (Visible on screens < 1280px) */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle navigation menu"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 xl:hidden transition-colors shrink-0"
          >
            {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Collapsible Drawer Menu (< 1280px screens) */}
      {isMobileMenuOpen && (
        <div className="xl:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 pt-3 pb-5 space-y-3 shadow-xl animate-in slide-in-from-top-2 max-h-[calc(100vh-4rem)] overflow-y-auto">
          {/* User Header in Drawer */}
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
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider whitespace-nowrap shrink-0 leading-5 ${roleBadgeColors}`}
            >
              {formatEnumLabel(role)}
            </span>
          </div>

          {/* Drawer Links */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
            {allDrawerLinks.map((link) => {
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
                  <Icon className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Account Settings Link in Drawer Menu */}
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
              <KeyRound className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
              <span>Account Security &amp; Password</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
