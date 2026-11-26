"use client";

import { useState } from "react";
import { KeyRound, ShieldCheck, AlertCircle, CheckCircle2, Loader2, Lock } from "lucide-react";
import { changePassword } from "@/actions/account";
import { changePasswordSchema } from "@/lib/validations/account";
import { useToast } from "@/components/ui/toast";
import { signOut, useSession } from "next-auth/react";
import { Navbar } from "@/components/layout/navbar";

export default function AccountPasswordPage() {
  const { data: session } = useSession();
  const { toast } = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const mustChange = session?.user?.mustChangePassword;

  const hasMinLength = newPassword.length >= 8;
  const hasUpperCase = /[A-Z]/.test(newPassword);
  const hasLowerCase = /[a-z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setFieldErrors({});

    const validation = changePasswordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });

    if (!validation.success) {
      const errs: Record<string, string> = {};
      for (const issue of validation.error.issues) {
        const fieldName = String(issue.path[0]);
        if (!errs[fieldName]) errs[fieldName] = issue.message;
      }
      setFieldErrors(errs);
      setError("Please ensure your new password satisfies all security requirements.");
      toast({
        title: "Validation Error",
        description: "Please check your password fields.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const res = await changePassword(validation.data);

      if (!res.success) {
        setError(res.error || "Failed to update password.");
        toast({
          title: "Password Update Failed",
          description: res.error || "Failed to update password.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Password Changed",
          description: "Password changed. Please sign in again.",
          variant: "success",
        });
        await signOut({
          callbackUrl: "/login?message=Password changed. Please sign in again.",
        });
      }
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred.");
      toast({
        title: "Error",
        description: err?.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navbar />
      <main className="max-w-2xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
        <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="h-12 w-12 rounded-xl bg-blue-600/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <Lock className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Account Security
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Update your corporate account password and manage your authentication credentials
            </p>
          </div>
        </div>

        {/* Mandatory Password Change Banner */}
        {mustChange && (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 shadow-xs">
            <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" />
            <div>
              <p className="font-semibold text-sm">
                You must set a new password to continue
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                Your account was issued a temporary password. Please establish your personal permanent password to access the platform.
              </p>
            </div>
          </div>
        )}

        {/* Password Form Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="flex items-start gap-2.5 p-3.5 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="flex items-start gap-2.5 p-3.5 text-sm text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl">
                <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
                <span>{success}</span>
              </div>
            )}

            {/* Current Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Current Password
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className={`w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border ${
                    fieldErrors.currentPassword
                      ? "border-red-500 focus:ring-red-500"
                      : "border-slate-200 dark:border-slate-800 focus:ring-blue-600"
                  } bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:border-transparent transition-all`}
                />
              </div>
              {fieldErrors.currentPassword && (
                <p className="text-xs text-red-500">{fieldErrors.currentPassword}</p>
              )}
            </div>

            {/* New Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                New Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new strong password"
                  className={`w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border ${
                    fieldErrors.newPassword
                      ? "border-red-500 focus:ring-red-500"
                      : "border-slate-200 dark:border-slate-800 focus:ring-blue-600"
                  } bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:border-transparent transition-all`}
                />
              </div>
              {fieldErrors.newPassword && (
                <p className="text-xs text-red-500">{fieldErrors.newPassword}</p>
              )}

              {/* Password Requirements Checklist */}
              <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
                <div
                  className={`flex items-center gap-1.5 ${
                    hasMinLength ? "text-emerald-600 dark:text-emerald-400 font-medium" : "text-slate-400"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${hasMinLength ? "bg-emerald-500" : "bg-slate-300"}`} />
                  8+ characters
                </div>
                <div
                  className={`flex items-center gap-1.5 ${
                    hasUpperCase ? "text-emerald-600 dark:text-emerald-400 font-medium" : "text-slate-400"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${hasUpperCase ? "bg-emerald-500" : "bg-slate-300"}`} />
                  At least 1 uppercase letter
                </div>
                <div
                  className={`flex items-center gap-1.5 ${
                    hasLowerCase ? "text-emerald-600 dark:text-emerald-400 font-medium" : "text-slate-400"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${hasLowerCase ? "bg-emerald-500" : "bg-slate-300"}`} />
                  At least 1 lowercase letter
                </div>
                <div
                  className={`flex items-center gap-1.5 ${
                    hasNumber ? "text-emerald-600 dark:text-emerald-400 font-medium" : "text-slate-400"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${hasNumber ? "bg-emerald-500" : "bg-slate-300"}`} />
                  At least 1 number
                </div>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Confirm New Password
              </label>
              <div className="relative">
                <ShieldCheck className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className={`w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border ${
                    fieldErrors.confirmPassword || (confirmPassword.length > 0 && !passwordsMatch)
                      ? "border-red-500 focus:ring-red-500"
                      : "border-slate-200 dark:border-slate-800 focus:ring-blue-600"
                  } bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:border-transparent transition-all`}
                />
              </div>
              {(fieldErrors.confirmPassword || (confirmPassword.length > 0 && !passwordsMatch)) && (
                <p className="text-xs text-red-500">
                  {fieldErrors.confirmPassword || "Passwords do not match."}
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="pt-3">
              <button
                type="submit"
                disabled={loading || !hasMinLength || !hasUpperCase || !hasLowerCase || !hasNumber || !passwordsMatch}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 shadow-sm"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <span>Change Password</span>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
      </main>
    </div>
  );
}
