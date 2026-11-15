/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
  RotateCcw,
  ExternalLink,
} from 'lucide-react';

export interface ActionToastItem {
  id: string;
  variant: 'success' | 'info' | 'warning' | 'error';
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionIcon?: 'open' | 'undo';
}

interface ActionToastStackProps {
  toasts: ActionToastItem[];
  onDismiss: (id: string) => void;
}

export const ActionToastStack: React.FC<ActionToastStackProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      data-testid="action-toast-stack"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[70] flex flex-col gap-2 w-80 sm:w-96 pointer-events-none"
    >
      {toasts.map((toast) => {
        const tone =
          toast.variant === 'success'
            ? 'border-emerald-300 dark:border-emerald-500/40 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
            : toast.variant === 'warning'
            ? 'border-amber-300 dark:border-amber-500/40 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
            : toast.variant === 'error'
            ? 'border-rose-300 dark:border-rose-500/40 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
            : 'border-blue-300 dark:border-blue-500/40 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100';

        const Icon =
          toast.variant === 'success'
            ? CheckCircle2
            : toast.variant === 'warning'
            ? AlertTriangle
            : toast.variant === 'error'
            ? AlertCircle
            : Info;

        const iconColor =
          toast.variant === 'success'
            ? 'text-emerald-600 dark:text-emerald-400'
            : toast.variant === 'warning'
            ? 'text-amber-600 dark:text-amber-400'
            : toast.variant === 'error'
            ? 'text-rose-600 dark:text-rose-400'
            : 'text-blue-600 dark:text-blue-400';

        return (
          <div
            key={toast.id}
            data-testid={`action-toast-${toast.variant}`}
            className={`pointer-events-auto rounded-xl border p-3 shadow-xl flex items-start gap-2.5 transition-all ${tone}`}
          >
            <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold leading-snug truncate">{toast.title}</div>
              {toast.message && (
                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug break-words">
                  {toast.message}
                </div>
              )}
              {toast.actionLabel && toast.onAction && (
                <button
                  type="button"
                  data-testid="action-toast-trigger"
                  onClick={() => {
                    toast.onAction?.();
                    onDismiss(toast.id);
                  }}
                  className="mt-2 inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md bg-blue-50 hover:bg-blue-100 dark:bg-blue-600/20 dark:hover:bg-blue-600/35 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30 transition"
                >
                  {toast.actionIcon === 'undo' ? (
                    <RotateCcw className="w-3 h-3" />
                  ) : (
                    <ExternalLink className="w-3 h-3" />
                  )}
                  <span>{toast.actionLabel}</span>
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              title="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
