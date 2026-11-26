"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { UserRole } from "@prisma/client";
import { createUser, updateUser, reactivateUser, resetUserPassword } from "@/actions/users";
import { createUserSchema, updateUserSchema } from "@/lib/validations/user";
import { useToast } from "@/components/ui/toast";
import {
  Loader2,
  AlertCircle,
  CheckCircle2,
  Copy,
  Check,
  UserPlus,
  Edit2,
  RotateCcw,
  KeyRound,
} from "lucide-react";

interface DepartmentOption {
  id: string;
  name: string;
}

// ============================================================================
// 1. CREATE USER MODAL
// ============================================================================
interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  departments: DepartmentOption[];
  onCreated?: () => void;
}

export function CreateUserModal({
  isOpen,
  onClose,
  departments,
  onCreated,
}: CreateUserModalProps) {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>(UserRole.EMPLOYEE);
  const [departmentId, setDepartmentId] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Success state: show temporary password once
  const [createdInfo, setCreatedInfo] = useState<{
    name: string;
    email: string;
    temporaryPassword: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const resetForm = () => {
    setName("");
    setEmail("");
    setRole(UserRole.EMPLOYEE);
    setDepartmentId("");
    setJobTitle("");
    setError(null);
    setFieldErrors({});
    setCreatedInfo(null);
    setCopied(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setLoading(true);

    const validation = createUserSchema.safeParse({
      name,
      email,
      role,
      departmentId: departmentId || null,
      jobTitle: jobTitle || null,
    });

    if (!validation.success) {
      const errs: Record<string, string> = {};
      for (const issue of validation.error.issues) {
        const fieldName = String(issue.path[0]);
        if (!errs[fieldName]) errs[fieldName] = issue.message;
      }
      setFieldErrors(errs);
      setError("Please fix the highlighted field errors below.");
      toast({
        title: "Validation Error",
        description: "Please check your user registration form.",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    try {
      const res = await createUser(validation.data);

      if (!res.success || !res.data) {
        setError(res.error || "Failed to create user.");
        toast({
          title: "Error Creating User",
          description: res.error || "Failed to create user.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "User Created",
        description: `Account created for ${res.data.name} with role ${role}.`,
        variant: "success",
      });

      setCreatedInfo({
        name: res.data.name,
        email: res.data.email,
        temporaryPassword: res.data.temporaryPassword,
      });

      if (onCreated) {
        onCreated();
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

  const handleCopy = () => {
    if (!createdInfo?.temporaryPassword) return;
    navigator.clipboard.writeText(createdInfo.temporaryPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={createdInfo ? "User Created Successfully" : "Add New Employee / User"}
    >
      {createdInfo ? (
        <div className="space-y-4 pt-1">
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm">Account created for {createdInfo.name}</p>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">
                {createdInfo.email} can now sign in using this one-time temporary password.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Temporary Password (Shown Once)
            </label>
            <div className="flex items-center justify-between gap-3 bg-white dark:bg-slate-900 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
              <span className="font-mono text-base font-bold text-slate-900 dark:text-white select-all">
                {createdInfo.temporaryPassword}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center gap-1.5 transition-colors shadow-sm"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Password</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium pt-1">
              * The user will be required to change this password immediately upon their first login.
            </p>
          </div>

          <div className="pt-3 flex justify-end">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Jane Doe"
              className={`w-full px-3 py-2 rounded-lg text-sm border ${
                fieldErrors.name
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-700 focus:ring-blue-500"
              } bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2`}
            />
            {fieldErrors.name && (
              <p className="text-xs text-red-500 mt-1">{fieldErrors.name}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. jane.doe@company.com"
              className={`w-full px-3 py-2 rounded-lg text-sm border ${
                fieldErrors.email
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-700 focus:ring-blue-500"
              } bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2`}
            />
            {fieldErrors.email && (
              <p className="text-xs text-red-500 mt-1">{fieldErrors.email}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                System Role *
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value={UserRole.EMPLOYEE}>Employee</option>
                <option value={UserRole.IT_MANAGER}>IT Manager</option>
                <option value={UserRole.ADMIN}>Administrator</option>
              </select>
              {fieldErrors.role && (
                <p className="text-xs text-red-500 mt-1">{fieldErrors.role}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Department
              </label>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">No Department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              {fieldErrors.departmentId && (
                <p className="text-xs text-red-500 mt-1">{fieldErrors.departmentId}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Job Title
            </label>
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. Senior Software Engineer"
              className={`w-full px-3 py-2 rounded-lg text-sm border ${
                fieldErrors.jobTitle
                  ? "border-red-500 focus:ring-red-500"
                  : "border-slate-200 dark:border-slate-700 focus:ring-blue-500"
              } bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2`}
            />
            {fieldErrors.jobTitle && (
              <p className="text-xs text-red-500 mt-1">{fieldErrors.jobTitle}</p>
            )}
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors flex items-center gap-1.5 shadow-sm"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <UserPlus className="h-3.5 w-3.5" />
              <span>Create User</span>
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

// ============================================================================
// 2. EDIT USER MODAL
// ============================================================================
interface EditUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole | string;
    jobTitle?: string | null;
    departmentId?: string | null;
  } | null;
  departments: DepartmentOption[];
  onUpdated?: () => void;
}

export function EditUserModal({
  isOpen,
  onClose,
  user,
  departments,
  onUpdated,
}: EditUserModalProps) {
  const { toast } = useToast();
  const [role, setRole] = useState<UserRole>(
    (user?.role as UserRole) || UserRole.EMPLOYEE
  );
  const [departmentId, setDepartmentId] = useState(user?.departmentId || "");
  const [jobTitle, setJobTitle] = useState(user?.jobTitle || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setFieldErrors({});
    setLoading(true);

    const validation = updateUserSchema.safeParse({
      role,
      departmentId: departmentId || null,
      jobTitle: jobTitle || null,
    });

    if (!validation.success) {
      const errs: Record<string, string> = {};
      for (const issue of validation.error.issues) {
        const fieldName = String(issue.path[0]);
        if (!errs[fieldName]) errs[fieldName] = issue.message;
      }
      setFieldErrors(errs);
      setError("Please fix the highlighted field errors below.");
      toast({
        title: "Validation Error",
        description: "Please check your user update form.",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    try {
      const res = await updateUser(user.id, validation.data);

      if (!res.success) {
        setError(res.error || "Failed to update user.");
        toast({
          title: "Error Updating User",
          description: res.error || "Failed to update user.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "User Updated",
        description: `Changes to ${user.name}'s profile have been saved.`,
        variant: "success",
      });

      if (onUpdated) {
        onUpdated();
      }
      onClose();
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

  if (!user) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Edit User: ${user.name}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-1">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs text-slate-500">
          <div>
            <span className="font-semibold text-slate-700 dark:text-slate-300">Email:</span>{" "}
            {user.email}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            System Role *
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className={`w-full px-3 py-2 rounded-lg text-sm border ${
              fieldErrors.role
                ? "border-red-500 focus:ring-red-500"
                : "border-slate-200 dark:border-slate-700 focus:ring-blue-500"
            } bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2`}
          >
            <option value={UserRole.EMPLOYEE}>Employee</option>
            <option value={UserRole.IT_MANAGER}>IT Manager</option>
            <option value={UserRole.ADMIN}>Administrator</option>
          </select>
          {fieldErrors.role && (
            <p className="text-xs text-red-500 mt-1">{fieldErrors.role}</p>
          )}
          <p className="text-[11px] text-slate-400 mt-1">
            * Administrators cannot change their own role or demote the last active Admin.
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Department
          </label>
          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className={`w-full px-3 py-2 rounded-lg text-sm border ${
              fieldErrors.departmentId
                ? "border-red-500 focus:ring-red-500"
                : "border-slate-200 dark:border-slate-700 focus:ring-blue-500"
            } bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2`}
          >
            <option value="">No Department</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          {fieldErrors.departmentId && (
            <p className="text-xs text-red-500 mt-1">{fieldErrors.departmentId}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Job Title
          </label>
          <input
            type="text"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="e.g. Lead DevOps Engineer"
            className={`w-full px-3 py-2 rounded-lg text-sm border ${
              fieldErrors.jobTitle
                ? "border-red-500 focus:ring-red-500"
                : "border-slate-200 dark:border-slate-700 focus:ring-blue-500"
            } bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2`}
          />
          {fieldErrors.jobTitle && (
            <p className="text-xs text-red-500 mt-1">{fieldErrors.jobTitle}</p>
          )}
        </div>

        <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors flex items-center gap-1.5 shadow-sm"
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <Edit2 className="h-3.5 w-3.5" />
            <span>Save Changes</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ============================================================================
// 3. REACTIVATE USER MODAL
// ============================================================================
interface ReactivateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: {
    id: string;
    name: string;
    email: string;
  } | null;
  onReactivated?: () => void;
}

export function ReactivateUserModal({
  isOpen,
  onClose,
  user,
  onReactivated,
}: ReactivateUserModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  if (!user) return null;

  const handleReactivate = async () => {
    setError(null);
    setLoading(true);

    try {
      const res = await reactivateUser(user.id);
      if (!res.success) {
        setError(res.error || "Failed to reactivate user.");
        toast({
          title: "Error Reactivating User",
          description: res.error || "Failed to reactivate user.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Account Reactivated",
        description: `${user.name} can now sign in and receive asset assignments.`,
        variant: "success",
      });

      if (onReactivated) {
        onReactivated();
      }
      onClose();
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
    <Modal isOpen={isOpen} onClose={onClose} title={`Reactivate ${user.name}`}>
      <div className="space-y-4 pt-1">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <p className="text-sm text-slate-600 dark:text-slate-300">
          Are you sure you want to reactivate the account for{" "}
          <span className="font-semibold text-slate-900 dark:text-white">{user.name}</span> (
          <span className="font-mono text-xs">{user.email}</span>)?
        </p>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Once reactivated, this employee will be able to log in again and be assigned hardware assets and SaaS license seats.
        </p>

        <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleReactivate}
            disabled={loading}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors flex items-center gap-1.5 shadow-sm"
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Confirm Reactivation</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ============================================================================
// 4. RESET USER PASSWORD MODAL
// ============================================================================
interface ResetPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: {
    id: string;
    name: string;
    email: string;
  } | null;
  onResetSuccess?: () => void;
}

export function ResetPasswordModal({
  isOpen,
  onClose,
  user,
  onResetSuccess,
}: ResetPasswordModalProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetInfo, setResetInfo] = useState<{
    name: string;
    email: string;
    temporaryPassword: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  if (!user) return null;

  const handleClose = () => {
    setError(null);
    setResetInfo(null);
    setCopied(false);
    onClose();
  };

  const handleConfirmReset = async () => {
    setError(null);
    setLoading(true);

    try {
      const res = await resetUserPassword(user.id);
      if (!res.success || !res.data) {
        setError(res.error || "Failed to reset password.");
        toast({
          title: "Password Reset Failed",
          description: res.error || "Failed to reset password.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Password Reset Successful",
        description: `New temporary credentials generated for ${user.name}.`,
        variant: "success",
      });

      setResetInfo({
        name: res.data.name,
        email: res.data.email,
        temporaryPassword: res.data.temporaryPassword,
      });

      if (onResetSuccess) {
        onResetSuccess();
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

  const handleCopy = () => {
    if (!resetInfo?.temporaryPassword) return;
    navigator.clipboard.writeText(resetInfo.temporaryPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={resetInfo ? "Temporary Password Generated" : `Reset Password: ${user.name}`}
    >
      {resetInfo ? (
        <div className="space-y-4 pt-1">
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm">Password Reset Complete for {resetInfo.name}</p>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">
                The user can now sign in using this one-time temporary password. Any previous failed attempt lockouts have been cleared.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Temporary Password (Shown Once)
            </label>
            <div className="flex items-center justify-between gap-3 bg-white dark:bg-slate-900 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
              <span className="font-mono text-base font-bold text-slate-900 dark:text-white select-all">
                {resetInfo.temporaryPassword}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center gap-1.5 transition-colors shadow-sm"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Password</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium pt-1">
              * The user will be required to change this password immediately upon their next login before accessing any other page.
            </p>
          </div>

          <div className="pt-3 flex justify-end">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4 pt-1">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs space-y-2 text-amber-900 dark:text-amber-200">
            <p className="font-semibold text-sm flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-amber-600 shrink-0" />
              <span>Administrative Password Reset</span>
            </p>
            <p className="leading-relaxed">
              Are you sure you want to reset the password for{" "}
              <span className="font-bold">{user.name}</span> (
              <span className="font-mono text-[11px]">{user.email}</span>)?
            </p>
            <ul className="list-disc list-inside space-y-1 text-[11px] text-amber-800 dark:text-amber-300 pt-1">
              <li>Their current password will be immediately invalidated.</li>
              <li>A one-time temporary password will be generated for you to provide to the user.</li>
              <li>The user will be required to choose a new password upon logging in.</li>
              <li>Any active login attempt rate limits for this user will be cleared.</li>
            </ul>
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmReset}
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-700 text-white transition-colors flex items-center gap-1.5 shadow-sm"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <KeyRound className="h-3.5 w-3.5" />
              <span>Confirm &amp; Reset Password</span>
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
