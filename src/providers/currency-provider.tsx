"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import {
  Currency,
  DEFAULT_CURRENCY,
  formatMoney,
  convertFromUSD,
} from "@/lib/currency";
import { setCurrency as setCurrencyAction } from "@/actions/currency";
import { useSession } from "next-auth/react";

interface CurrencyContextType {
  currency: Currency;
  rate: number;
  format: (amountInUSD: number, opts?: { decimals?: number }) => string;
  convert: (amountInUSD: number) => number;
  setCurrency: (newCurrency: Currency) => Promise<void>;
  isEmployee: boolean;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

interface CurrencyProviderProps {
  children: React.ReactNode;
  initialCurrency: Currency;
  initialRate: number;
}

export function CurrencyProvider({
  children,
  initialCurrency,
  initialRate,
}: CurrencyProviderProps) {
  const { data: session } = useSession();
  const isEmployee = session?.user?.role === "EMPLOYEE";

  // Employees always see USD regardless of cookie
  const activeCurrency: Currency = isEmployee ? DEFAULT_CURRENCY : initialCurrency;

  const [currency, setCurrencyState] = useState<Currency>(activeCurrency);
  const [rate] = useState<number>(initialRate);

  useEffect(() => {
    if (isEmployee) {
      setCurrencyState(DEFAULT_CURRENCY);
    } else {
      setCurrencyState(initialCurrency);
    }
  }, [initialCurrency, isEmployee]);

  const handleSetCurrency = async (newCurrency: Currency) => {
    if (isEmployee) return;
    setCurrencyState(newCurrency);
    await setCurrencyAction(newCurrency);
  };

  const format = (amountInUSD: number, opts?: { decimals?: number }) => {
    return formatMoney(amountInUSD, currency, { ...opts, rate });
  };

  const convert = (amountInUSD: number) => {
    return convertFromUSD(amountInUSD, currency, rate);
  };

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        rate,
        format,
        convert,
        setCurrency: handleSetCurrency,
        isEmployee,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error("useCurrency must be used within a CurrencyProvider");
  }
  return context;
}
