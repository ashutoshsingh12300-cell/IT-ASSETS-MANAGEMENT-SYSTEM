import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formats an uppercase/underscore enum string into human-readable Title Case
 * e.g. "IN_PROGRESS" -> "In Progress", "IN_STORAGE" -> "In Storage", "IT_MANAGER" -> "IT Manager"
 */
export function formatEnumLabel(value?: string | null): string {
  if (!value) return "";
  return value
    .split(/[_\s]+/)
    .map((word) => {
      const lower = word.toLowerCase();
      if (lower === "it") return "IT";
      if (lower === "hr") return "HR";
      if (lower === "qr") return "QR";
      if (lower === "usd") return "USD";
      if (lower === "inr") return "INR";
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}
