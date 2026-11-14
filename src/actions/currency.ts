"use server";

import { cookies } from "next/headers";
import { Currency } from "@/lib/currency";

export async function setCurrency(currency: string) {
  const validCurrency: Currency = currency === "INR" ? "INR" : "USD";
  const cookieStore = cookies();
  cookieStore.set("currency", validCurrency, {
    path: "/",
    maxAge: 365 * 24 * 60 * 60, // 1 year
    sameSite: "lax",
    httpOnly: false, // Accessible to client if needed
  });

  return { success: true, currency: validCurrency };
}
