"use client";

import React, { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthFormPanel } from "@/components/AuthFormPanel";

function LoginContent() {
  const router = useRouter();
  const params = useSearchParams();
  const nextPath = params.get("next") || "/";
  const googleDemo = params.get("googleDemo") === "1";
  const initialTab = params.get("tab") === "register" ? "register" : "login";

  return (
    <div className="relative min-h-[78vh] flex items-center justify-center overflow-hidden bg-blue-aurora px-4 py-12">
      <div className="pointer-events-none absolute inset-0 bg-modern-blue-grid" />
      <div className="relative w-full max-w-md rounded-3xl bg-white/95 p-7 sm:p-8 shadow-[0_24px_60px_-15px_rgba(37,99,235,0.2)] ring-1 ring-blue-500/20 backdrop-blur-xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <img
            src="/brand/logo-full.png"
            alt="Thư viện học liệu số"
            className="h-24 w-auto object-contain"
          />
          <p className="mt-2.5 text-xs text-slate-500">
            Đăng nhập bằng Google hoặc Email để tải và lưu học liệu đã mua
          </p>
        </div>

        <AuthFormPanel
          initialTab={initialTab}
          initialGooglePicker={googleDemo}
          nextPath={nextPath}
          onSuccess={() => router.push(nextPath)}
        />
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-slate-500">
          Đang tải...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
