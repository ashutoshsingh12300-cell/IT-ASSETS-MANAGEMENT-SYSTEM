import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/providers/auth-provider";
import { CurrencyProvider } from "@/providers/currency-provider";
import { ToastProvider } from "@/components/ui/toast";
import { getCurrency, getRate } from "@/lib/currency";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: {
    default: "IT Asset & SaaS Management System",
    template: "%s | IT Asset & SaaS Hub",
  },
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
            <ToastProvider>
              {children}
            </ToastProvider>
          </CurrencyProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
