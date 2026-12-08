"use client";

import React from "react";
import { CheckCircle2, Info, AlertCircle, X } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { cn } from "@/lib/utils";

export function ToastContainer() {
  const { toasts, dismissToast } = useLibrary();

  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "pointer-events-auto flex items-start gap-3 rounded-2xl bg-white p-4 shadow-xl ring-1 animate-fade-slide",
            t.variant === "error"
              ? "ring-rose-200"
              : t.variant === "info"
              ? "ring-blue-200"
              : "ring-emerald-200"
          )}
        >
          {t.variant === "error" ? (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          ) : t.variant === "info" ? (
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#245CBA]" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900">{t.title}</p>
            {t.description && (
              <p className="mt-0.5 text-xs text-slate-500 line-clamp-2">
                {t.description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Đóng thông báo"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
