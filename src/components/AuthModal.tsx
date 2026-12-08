"use client";

import React from "react";
import { X } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { AuthFormPanel } from "./AuthFormPanel";

export function AuthModal() {
  const {
    authModalOpen,
    authModalTab,
    authReason,
    closeAuthModal,
    runPendingAction,
  } = useLibrary();

  if (!authModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm animate-fade-slide">
      <div
        className="fixed inset-0"
        onClick={closeAuthModal}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Đăng nhập tài khoản Học Liệu Số"
        className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl bg-white p-6 sm:p-7 shadow-2xl ring-1 ring-blue-900/10"
      >
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/brand/logo-mark.png"
              alt="Thư viện học liệu số"
              className="h-10 w-10 object-contain"
            />
            <div>
              <h2 className="font-display text-base font-bold text-[#0A3D8F]">
                Thư viện học liệu số
              </h2>
              <p className="text-[11px] text-slate-500">
                Đăng nhập Google hoặc Email
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Đóng"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {authReason && (
          <div className="mb-4 rounded-xl bg-blue-50/80 px-3.5 py-2.5 text-xs font-medium text-blue-800 ring-1 ring-blue-200/80">
            {authReason}
          </div>
        )}

        <AuthFormPanel
          initialTab={authModalTab}
          onSuccess={() => {
            runPendingAction();
            closeAuthModal();
          }}
        />
      </div>
    </div>
  );
}
