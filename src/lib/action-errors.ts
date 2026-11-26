import { Prisma } from "@prisma/client";
import { ZodError } from "zod";

export type ActionError = {
  success: false;
  error: string;
};

/**
 * Maps database and validation errors to user-friendly messages:
 * - Prisma P2002: "That value already exists"
 * - Prisma P2003: "The related record does not exist or is currently in use."
 * - Prisma P2025: "The requested record was not found or no longer exists."
 * - ZodError: readable list of field validation errors
 * - Business logic Errors: clean message without database internals
 * - Other unhandled database errors: safe generic fallback message
 */
export function handleActionError(
  error: unknown,
  fallbackMessage = "An unexpected error occurred. Please try again."
): ActionError {
  // 1. Zod validation errors
  if (error instanceof ZodError) {
    const message = error.issues.map((i) => i.message).join(", ");
    return { success: false, error: message || "Validation failed" };
  }

  // 2. Prisma known request errors
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002":
        return { success: false, error: "That value already exists" };
      case "P2003":
        return {
          success: false,
          error: "The related record does not exist or is currently in use.",
        };
      case "P2025":
        return {
          success: false,
          error: "The requested record was not found or no longer exists.",
        };
      default:
        return { success: false, error: fallbackMessage };
    }
  }

  // 3. Other Prisma database errors (e.g. ValidationError, RustPanic, InitializationError, UnknownRequestError)
  if (
    error instanceof Prisma.PrismaClientValidationError ||
    error instanceof Prisma.PrismaClientUnknownRequestError ||
    error instanceof Prisma.PrismaClientRustPanicError ||
    error instanceof Prisma.PrismaClientInitializationError
  ) {
    return { success: false, error: fallbackMessage };
  }

  // 4. Standard business logic errors thrown intentionally in actions (e.g. throw new Error("..."))
  if (error instanceof Error) {
    const msg = error.message;
    // Check if the message contains Prisma / SQL / database internals
    const isDatabaseInternal =
      /prisma/i.test(msg) ||
      /select\s+/i.test(msg) ||
      /insert\s+into/i.test(msg) ||
      /update\s+/i.test(msg) ||
      /delete\s+from/i.test(msg) ||
      /foreign\s+key/i.test(msg) ||
      /unique\s+constraint/i.test(msg) ||
      /sqlite/i.test(msg) ||
      /table\s+`/i.test(msg) ||
      /column\s+`/i.test(msg);

    if (isDatabaseInternal) {
      return { success: false, error: fallbackMessage };
    }

    return { success: false, error: msg || fallbackMessage };
  }

  if (typeof error === "string") {
    return { success: false, error };
  }

  return { success: false, error: fallbackMessage };
}
