"use client";

import * as React from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export type ToastVariant = "default" | "success" | "destructive" | "info";

export interface ToastItem {
  id: string;
  title?: string;
  description?: string;
  variant?: ToastVariant;
}

interface ToastContextValue {
  toast: (options: {
    title?: string;
    description?: string;
    variant?: ToastVariant;
  }) => void;
  dismiss: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  const dismiss = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = React.useCallback(
    ({
      title,
      description,
      variant = "default",
    }: {
      title?: string;
      description?: string;
      variant?: ToastVariant;
    }) => {
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      setToasts((prev) => [...prev, { id, title, description, variant }]);

      // Auto-dismiss after 4.5 seconds
      setTimeout(() => {
        dismiss(id);
      }, 4500);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}

      {/* Floating Toasts Viewport */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((t) => {
          const variantClasses = {
            default:
              "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white shadow-lg",
            success:
              "bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100 shadow-lg shadow-emerald-500/10",
            destructive:
              "bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800 text-red-950 dark:text-red-100 shadow-lg shadow-red-500/10",
            info:
              "bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800 text-blue-950 dark:text-blue-100 shadow-lg shadow-blue-500/10",
          }[t.variant || "default"];

          const icon = {
            default: null,
            success: <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />,
            destructive: <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />,
            info: <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />,
          }[t.variant || "default"];

          return (
            <div
              key={t.id}
              role="alert"
              className={`pointer-events-auto rounded-xl border p-3.5 flex items-start gap-3 transition-all animate-in fade-in slide-in-from-bottom-2 ${variantClasses}`}
            >
              {icon}
              <div className="flex-1 min-w-0">
                {t.title && (
                  <h5 className="text-xs font-bold leading-tight">
                    {t.title}
                  </h5>
                )}
                {t.description && (
                  <p className="text-xs mt-0.5 opacity-90 break-words leading-relaxed">
                    {t.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="opacity-70 hover:opacity-100 p-0.5 rounded transition-opacity shrink-0"
                aria-label="Close notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = React.useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
