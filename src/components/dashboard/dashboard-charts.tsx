"use client";

import { useState, useEffect } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  Cell,
} from "recharts";
import { useCurrency } from "@/providers/currency-provider";

// ----------------------------------------------------------------------------
// Custom Tooltip Helpers
// ----------------------------------------------------------------------------
function CurrencyTooltip({ active, payload, label, currency }: any) {
  if (active && payload && payload.length) {
    const symbol = currency === "INR" ? "₹" : "$";
    const locale = currency === "INR" ? "en-IN" : "en-US";

    return (
      <div className="bg-slate-900 text-white p-3 rounded-lg shadow-lg text-xs space-y-1 border border-slate-700">
        <p className="font-bold text-slate-200">{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} style={{ color: entry.color }} className="flex justify-between gap-4">
            <span>{entry.name}:</span>
            <span className="font-mono font-semibold">
              {symbol}
              {Number(entry.value).toLocaleString(locale, {
                minimumFractionDigits: 0,
                maximumFractionDigits: 2,
              })}
            </span>
          </p>
        ))}
      </div>
    );
  }
  return null;
}

function SeatsTooltip({ active, payload, label }: any) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900 text-white p-3 rounded-lg shadow-lg text-xs space-y-1 border border-slate-700">
        <p className="font-bold text-slate-200">{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} style={{ color: entry.color }} className="flex justify-between gap-4">
            <span>{entry.name}:</span>
            <span className="font-mono font-semibold">{entry.value} seats</span>
          </p>
        ))}
      </div>
    );
  }
  return null;
}

function WastedTooltip({ active, payload, label, currency }: any) {
  if (active && payload && payload.length) {
    const data = payload[0]?.payload;
    const symbol = currency === "INR" ? "₹" : "$";
    const locale = currency === "INR" ? "en-IN" : "en-US";

    return (
      <div className="bg-slate-900 text-white p-3 rounded-lg shadow-lg text-xs space-y-1 border border-slate-700">
        <p className="font-bold text-slate-200">{label}</p>
        <p className="text-amber-400 flex justify-between gap-4">
          <span>Wasted Spend:</span>
          <span className="font-mono font-semibold">
            {symbol}
            {Number(data.wastedSpend).toLocaleString(locale, {
              minimumFractionDigits: 0,
              maximumFractionDigits: 2,
            })}{" "}
            / mo
          </span>
        </p>
        <p className="text-slate-300 flex justify-between gap-4">
          <span>Stale / Inactive Seats:</span>
          <span className="font-mono font-semibold">{data.staleSeats} seats</span>
        </p>
        <p className="text-slate-400 text-[10px]">
          Cost per seat: {symbol}
          {Number(data.costPerSeat).toLocaleString(locale, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
          /mo
        </p>
      </div>
    );
  }
  return null;
}

// ----------------------------------------------------------------------------
// 1. Department Spend vs Monthly Budget Chart
// ----------------------------------------------------------------------------
interface DepartmentSpendChartProps {
  data: {
    department: string;
    code: string;
    saasSpend: number;
    monthlyBudget: number;
  }[];
}

export function DepartmentSpendChart({ data }: DepartmentSpendChartProps) {
  const [mounted, setMounted] = useState(false);
  const { currency, convert } = useCurrency();

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return <div className="h-[280px] w-full bg-slate-100 dark:bg-slate-800/40 rounded-xl animate-pulse" />;
  }

  // Convert values from stored USD into display currency
  const convertedData = data.map((d) => ({
    ...d,
    saasSpend: Math.round(convert(d.saasSpend) * 100) / 100,
    monthlyBudget: Math.round(convert(d.monthlyBudget) * 100) / 100,
  }));

  const symbol = currency === "INR" ? "₹" : "$";

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={convertedData} margin={{ top: 10, right: 10, left: 15, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.5} vertical={false} />
          <XAxis
            dataKey="code"
            tick={{ fontSize: 12, fill: "#64748b" }}
            tickLine={false}
            axisLine={{ stroke: "#cbd5e1" }}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#64748b" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(val) => `${symbol}${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
          />
          <Tooltip content={<CurrencyTooltip currency={currency} />} />
          <Legend
            verticalAlign="top"
            align="right"
            wrapperStyle={{ paddingBottom: 10, fontSize: 12 }}
          />
          <Bar
            dataKey="saasSpend"
            name={`Monthly SaaS Spend (${currency})`}
            fill="#3b82f6"
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="monthlyBudget"
            name={`Allocated Monthly Budget (${currency})`}
            fill="#10b981"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ----------------------------------------------------------------------------
// 2. License Seat Utilization Chart (Used vs Unused Seats per License)
// ----------------------------------------------------------------------------
interface SeatUtilizationChartProps {
  data: {
    name: string;
    usedSeats: number;
    unusedSeats: number;
    totalSeats: number;
  }[];
}

export function SeatUtilizationChart({ data }: SeatUtilizationChartProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return <div className="h-[280px] w-full bg-slate-100 dark:bg-slate-800/40 rounded-xl animate-pulse" />;
  }

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 40 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.5} vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: "#64748b" }}
            interval={0}
            angle={-25}
            textAnchor="end"
            tickLine={false}
            axisLine={{ stroke: "#cbd5e1" }}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#64748b" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip content={<SeatsTooltip />} />
          <Legend
            verticalAlign="top"
            align="right"
            wrapperStyle={{ paddingBottom: 10, fontSize: 12 }}
          />
          <Bar
            dataKey="usedSeats"
            name="Assigned / Active Seats"
            stackId="seats"
            fill="#3b82f6"
            radius={[0, 0, 0, 0]}
          />
          <Bar
            dataKey="unusedSeats"
            name="Unused / Free Seats"
            stackId="seats"
            fill="#cbd5e1"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ----------------------------------------------------------------------------
// 3. Wasted Spend Chart (Stale Seats > 30 Days Valued at Cost per Seat)
// ----------------------------------------------------------------------------
interface WastedSpendChartProps {
  data: {
    name: string;
    wastedSpend: number;
    staleSeats: number;
    costPerSeat: number;
  }[];
}

export function WastedSpendChart({ data }: WastedSpendChartProps) {
  const [mounted, setMounted] = useState(false);
  const { currency, convert } = useCurrency();

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return <div className="h-[280px] w-full bg-slate-100 dark:bg-slate-800/40 rounded-xl animate-pulse" />;
  }

  // Convert values from stored USD into display currency
  const convertedData = data.map((d) => ({
    ...d,
    wastedSpend: Math.round(convert(d.wastedSpend) * 100) / 100,
    costPerSeat: Math.round(convert(d.costPerSeat) * 100) / 100,
  }));

  const symbol = currency === "INR" ? "₹" : "$";

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={convertedData} margin={{ top: 10, right: 10, left: 15, bottom: 40 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.5} vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: "#64748b" }}
            interval={0}
            angle={-25}
            textAnchor="end"
            tickLine={false}
            axisLine={{ stroke: "#cbd5e1" }}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#64748b" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(val) => `${symbol}${val}`}
          />
          <Tooltip content={<WastedTooltip currency={currency} />} />
          <Bar
            dataKey="wastedSpend"
            name={`Monthly Wasted Spend (${currency})`}
            fill="#f59e0b"
            radius={[4, 4, 0, 0]}
          >
            {convertedData.map((_, index) => (
              <Cell key={`cell-${index}`} fill={index % 2 === 0 ? "#f59e0b" : "#fbbf24"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
