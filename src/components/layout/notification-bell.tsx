"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getNavbarAlerts, NavbarAlertsData } from "@/actions/alerts";
import { Badge } from "@/components/ui/badge";
import { formatEnumLabel } from "@/lib/utils";
import {
  Bell,
  Calendar,
  Laptop,
  Wrench,
  ExternalLink,
  CheckCircle2,
  X,
} from "lucide-react";

export function NotificationBell() {
  const pathname = usePathname();
  const [data, setData] = React.useState<NavbarAlertsData | null>(null);
  const [isOpen, setIsOpen] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<"ALL" | "LICENSES" | "WARRANTIES" | "MAINTENANCE">("ALL");
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  const fetchAlerts = React.useCallback(async () => {
    try {
      const res = await getNavbarAlerts();
      if (res.success && res.data) {
        setData(res.data);
      }
    } catch {
      // Ignore background errors
    }
  }, []);

  // Fetch on mount and when pathname changes (e.g. after performing actions)
  React.useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts, pathname]);

  // Click outside and Escape key listeners
  React.useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const totalCount = data?.totalCount || 0;
  const hasOverdue = data?.licenses.some((l) => l.isOverdue) || false;

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          if (!isOpen) fetchAlerts();
        }}
        title="Notifications & Alerts"
        aria-label="View notifications"
        className={`relative p-2 rounded-lg transition-colors ${
          isOpen
            ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white"
            : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
        }`}
      >
        <Bell className="h-4 w-4" />
        {totalCount > 0 && (
          <span
            className={`absolute top-1 right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full text-[10px] font-extrabold text-white shadow-sm ring-2 ring-white dark:ring-slate-900 ${
              hasOverdue ? "bg-red-600 animate-pulse" : "bg-amber-500"
            }`}
          >
            {totalCount > 99 ? "99+" : totalCount}
          </span>
        )}
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl z-50 overflow-hidden animate-in fade-in-0 zoom-in-95">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900 dark:text-white">Alerts &amp; Notifications</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                {totalCount}
              </span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-md"
              aria-label="Close notifications"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 px-3 py-2 border-b border-slate-100 dark:border-slate-800 text-xs font-medium overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab("ALL")}
              className={`px-2.5 py-1 rounded-md transition-colors shrink-0 ${
                activeTab === "ALL"
                  ? "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 font-bold"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              All ({totalCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("LICENSES")}
              className={`px-2.5 py-1 rounded-md transition-colors shrink-0 ${
                activeTab === "LICENSES"
                  ? "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 font-bold"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Renewals ({data?.licenses.length || 0})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("WARRANTIES")}
              className={`px-2.5 py-1 rounded-md transition-colors shrink-0 ${
                activeTab === "WARRANTIES"
                  ? "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 font-bold"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Warranties ({data?.warranties.length || 0})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("MAINTENANCE")}
              className={`px-2.5 py-1 rounded-md transition-colors shrink-0 ${
                activeTab === "MAINTENANCE"
                  ? "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 font-bold"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Tickets ({data?.maintenance.length || 0})
            </button>
          </div>

          {/* Alert Items List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {totalCount === 0 ? (
              <div className="p-8 text-center space-y-2">
                <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto" />
                <p className="font-semibold text-slate-800 dark:text-slate-200">All Clear!</p>
                <p className="text-slate-400 text-[11px]">
                  No licenses renewing in 30 days, no warranties expiring in 60 days, and no open maintenance tickets.
                </p>
              </div>
            ) : (
              <>
                {/* 1. SaaS License Renewals */}
                {(activeTab === "ALL" || activeTab === "LICENSES") &&
                  data?.licenses.map((lic) => (
                    <Link
                      key={lic.id}
                      href={`/licenses/${lic.id}`}
                      onClick={() => setIsOpen(false)}
                      className="p-3 flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors block group"
                    >
                      <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                        <Calendar className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-0.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-slate-900 dark:text-white truncate group-hover:text-blue-600 transition-colors">
                            {lic.name}
                          </span>
                          {lic.isOverdue ? (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900 whitespace-nowrap shrink-0">
                              Overdue
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-600 border border-amber-200 dark:border-amber-900 whitespace-nowrap shrink-0">
                              Due in {lic.daysUntil}d
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Renewal: {new Date(lic.renewalDate).toLocaleDateString()}
                        </div>
                      </div>
                    </Link>
                  ))}

                {/* 2. Hardware Asset Warranties */}
                {(activeTab === "ALL" || activeTab === "WARRANTIES") &&
                  data?.warranties.map((w) => (
                    <Link
                      key={w.id}
                      href={`/assets/${w.assetTag}`}
                      onClick={() => setIsOpen(false)}
                      className="p-3 flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors block group"
                    >
                      <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5">
                        <Laptop className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-0.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-slate-900 dark:text-white truncate group-hover:text-blue-600 transition-colors">
                            {w.assetTag}
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-600 border border-amber-200 dark:border-amber-900 whitespace-nowrap shrink-0">
                            Expires in {w.daysUntil}d
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {w.model} • Expires {new Date(w.warrantyExpires).toLocaleDateString()}
                        </div>
                      </div>
                    </Link>
                  ))}

                {/* 3. Open Maintenance Tickets */}
                {(activeTab === "ALL" || activeTab === "MAINTENANCE") &&
                  data?.maintenance.map((m) => (
                    <Link
                      key={m.id}
                      href="/maintenance"
                      onClick={() => setIsOpen(false)}
                      className="p-3 flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors block group"
                    >
                      <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5">
                        <Wrench className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-0.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-slate-900 dark:text-white truncate group-hover:text-blue-600 transition-colors">
                            {m.title}
                          </span>
                          <Badge
                            variant={m.status === "IN_PROGRESS" ? "warning" : "info"}
                            className="text-[9px] px-1.5 py-0"
                          >
                            {formatEnumLabel(m.status)}
                          </Badge>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Asset: <span className="font-mono text-slate-600 dark:text-slate-300">{m.assetTag}</span> • {m.type}
                        </div>
                      </div>
                    </Link>
                  ))}
              </>
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between text-[11px]">
            <Link
              href="/dashboard"
              onClick={() => setIsOpen(false)}
              className="text-blue-600 dark:text-blue-400 hover:underline font-semibold flex items-center gap-1"
            >
              <span>View Executive Dashboard</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
            <span className="text-slate-400">Live Alert System</span>
          </div>
        </div>
      )}
    </div>
  );
}
