import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UserRole } from "@prisma/client";

export type AuthUser = {
  id: string;
  role: UserRole;
  isActive: boolean;
  name?: string | null;
  email?: string | null;
  departmentId?: string | null;
  mustChangePassword?: boolean;
};

export type AuthOptions = {
  allowPasswordChange?: boolean;
};

export type AuthSuccess = {
  success: true;
  user: AuthUser;
  error?: never;
};

export type AuthError = {
  success: false;
  error: string;
  user?: never;
};

export type AuthResult = AuthSuccess | AuthError;

/**
 * Loads the current session user from the database on every call.
 * Returns an error result (not throw) if the user is missing or inactive.
 * If mustChangePassword is true, returns an error unless allowPasswordChange is enabled.
 */
export async function getSessionUser(options?: AuthOptions): Promise<AuthResult> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return { success: false, error: "Unauthorized: Please sign in" };
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        role: true,
        isActive: true,
        name: true,
        email: true,
        departmentId: true,
        mustChangePassword: true,
      },
    });

    if (!dbUser) {
      return { success: false, error: "Unauthorized: User account not found" };
    }

    if (!dbUser.isActive) {
      return {
        success: false,
        error: "Account is deactivated. Please contact your IT administrator.",
      };
    }

    if (dbUser.mustChangePassword && !options?.allowPasswordChange) {
      return {
        success: false,
        error: "You must change your temporary password first",
      };
    }

    return {
      success: true,
      user: dbUser,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || "Failed to authenticate session",
    };
  }
}

/**
 * Loads the current session user from the database and verifies that their role
 * is within the allowed roles array.
 * Returns an error result (not throw) if the user is missing, inactive, or lacks the role.
 */
export async function requireRole(
  roles: UserRole[],
  options?: AuthOptions
): Promise<AuthResult> {
  const auth = await getSessionUser(options);
  if (!auth.success) {
    return auth;
  }

  if (!roles.includes(auth.user.role)) {
    return {
      success: false,
      error: `Forbidden: Required role (${roles.join(" or ")})`,
    };
  }

  return auth;
}
