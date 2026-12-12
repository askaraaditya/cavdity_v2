"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastTone = "success" | "error" | "info";

interface ToastInput {
  title: string;
  description?: string;
  tone?: ToastTone;
}

interface ToastItem extends ToastInput {
  id: number;
  tone: ToastTone;
}

type ShowToast = (toast: ToastInput) => void;

/** Outside a provider (a component used on a page without one) showing a toast does nothing, safely. */
const ToastContext = React.createContext<ShowToast>(() => undefined);

/** `const toast = useToast(); toast({ title: "Saved", tone: "success" })` */
export function useToast(): ShowToast {
  return React.useContext(ToastContext);
}

const AUTO_DISMISS_MS = 5000;
const MAX_VISIBLE = 4;

const TONE_ICON: Record<ToastTone, React.ElementType> = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

const TONE_ICON_CLASS: Record<ToastTone, string> = {
  success: "text-success",
  error: "text-danger",
  info: "text-link",
};

/**
 * Transient feedback for actions whose result would otherwise be easy to
 * miss (an item deleted, a row that simply disappears). Errors are announced
 * assertively, everything else politely. Each toast closes itself after a
 * few seconds and can be dismissed by hand.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);
  const nextId = React.useRef(0);

  const dismiss = React.useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const show = React.useCallback<ShowToast>(
    (input) => {
      const id = nextId.current++;
      setToasts((current) => [...current.slice(-(MAX_VISIBLE - 1)), { ...input, id, tone: input.tone ?? "info" }]);
      window.setTimeout(() => dismiss(id), AUTO_DISMISS_MS);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        role="region"
        aria-label="Notifications"
        className="pointer-events-none fixed inset-x-3 bottom-3 z-[90] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:items-end"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast) => {
            const Icon = TONE_ICON[toast.tone];
            return (
              <motion.div
                key={toast.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.2 }}
                role={toast.tone === "error" ? "alert" : "status"}
                className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border-strong)]/30 bg-[var(--color-bg-elevated)] p-4 text-sm shadow-[var(--shadow-glass)]"
              >
                <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", TONE_ICON_CLASS[toast.tone])} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-[var(--color-text)] [overflow-wrap:anywhere]">{toast.title}</p>
                  {toast.description && (
                    <p className="mt-0.5 text-[var(--color-text-muted)] [overflow-wrap:anywhere]">{toast.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  aria-label="Dismiss notification"
                  className="-m-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-subtle)] hover:bg-[var(--color-border)] hover:text-[var(--color-text)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
