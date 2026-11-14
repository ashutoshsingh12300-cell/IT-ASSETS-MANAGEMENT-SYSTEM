import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/providers/auth-provider";
import { CurrencyProvider } from "@/providers/currency-provider";
import { getCurrency, getRate } from "@/lib/currency";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "IT Asset & SaaS Management System",
  description: "Enterprise IT Asset and SaaS License Management",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const currency = getCurrency();
  const rate = getRate();

  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        <AuthProvider>
          <CurrencyProvider initialCurrency={currency} initialRate={rate}>
            {children}
          </CurrencyProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
