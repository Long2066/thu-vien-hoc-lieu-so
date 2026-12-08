"use client";

import React, { useState } from "react";
import { Loader2, Lock, Mail, ShieldCheck, User } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { cn } from "@/lib/utils";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

interface AuthFormPanelProps {
  initialTab?: "login" | "register";
  initialGooglePicker?: boolean;
  nextPath?: string;
  onSuccess?: () => void;
}

export function AuthFormPanel({
  initialTab = "login",
  initialGooglePicker = false,
  nextPath = "/",
  onSuccess,
}: AuthFormPanelProps) {
  const { googleOAuthConfigured, refreshSession, pushToast } = useLibrary();

  const [tab, setTab] = useState<"login" | "register">(initialTab);
  const [showGoogleDemoPicker, setShowGooglePicker] = useState(
    initialGooglePicker && !googleOAuthConfigured
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [customGoogleEmail, setCustomGoogleEmail] = useState("");
  const [customGoogleName, setCustomGoogleName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleGoogleClick = () => {
    setErrorMsg("");
    if (googleOAuthConfigured) {
      window.location.href = `/api/auth/google?next=${encodeURIComponent(nextPath)}`;
      return;
    }
    setShowGooglePicker(true);
  };

  const handleGoogleDemoSelect = async (gEmail: string, gName: string) => {
    setErrorMsg("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/google-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: gEmail, name: gName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Đăng nhập Google thất bại.");
      await refreshSession();
      pushToast({
        title: `Xin chào, ${data.user.name}!`,
        description: `Đã đăng nhập bằng Google (${data.user.email})`,
        variant: "success",
      });
      onSuccess?.();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Lỗi đăng nhập Google.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);
    try {
      const endpoint =
        tab === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        tab === "register"
          ? { name, email, password }
          : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Xác thực thất bại.");
      await refreshSession();
      pushToast({
        title:
          tab === "register"
            ? `Chào mừng ${data.user.name}!`
            : `Đăng nhập thành công`,
        description: data.user.email,
        variant: "success",
      });
      onSuccess?.();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    } finally {
      setSubmitting(false);
    }
  };

  if (showGoogleDemoPicker) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GoogleIcon />
            <h3 className="font-display text-base font-bold text-slate-900">
              Chọn tài khoản Google
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setShowGooglePicker(false)}
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            Quay lại
          </button>
        </div>

        <div className="space-y-2">
          {[
            {
              name: "Nguyễn Minh Anh",
              email: "minhanh.gv@gmail.com",
              badge: "Giáo viên",
            },
            {
              name: "Trần Hoàng Nam",
              email: "hoangnam.sv@gmail.com",
              badge: "Sinh viên",
            },
          ].map((acc) => (
            <button
              key={acc.email}
              type="button"
              disabled={submitting}
              onClick={() => handleGoogleDemoSelect(acc.email, acc.name)}
              className="flex w-full items-center justify-between gap-3 rounded-2xl bg-slate-50 p-3.5 text-left ring-1 ring-slate-200/80 transition hover:bg-blue-50 hover:ring-blue-300"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-sky-500 text-xs font-bold text-white">
                  {acc.name.charAt(0)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {acc.name}
                  </p>
                  <p className="truncate font-mono text-xs text-slate-500">
                    {acc.email}
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  "shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-bold uppercase",
                  acc.badge === "Admin"
                    ? "bg-blue-600 text-white"
                    : "bg-white text-slate-600 ring-1 ring-slate-200"
                )}
              >
                {acc.badge}
              </span>
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (customGoogleEmail.trim()) {
              handleGoogleDemoSelect(
                customGoogleEmail.trim(),
                customGoogleName.trim() || customGoogleEmail.split("@")[0]
              );
            }
          }}
          className="space-y-2.5 border-t border-slate-100 pt-4"
        >
          <p className="text-xs font-semibold text-slate-600">
            Hoặc dùng Gmail bất kỳ của bạn:
          </p>
          <input
            type="text"
            value={customGoogleName}
            onChange={(e) => setCustomGoogleName(e.target.value)}
            placeholder="Tên hiển thị (VD: Trần Bảo Ngọc)"
            className="min-h-[42px] w-full rounded-xl bg-slate-50 px-3.5 text-sm ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <div className="flex gap-2">
            <input
              type="email"
              required
              value={customGoogleEmail}
              onChange={(e) => setCustomGoogleEmail(e.target.value)}
              placeholder="tenban@gmail.com"
              className="min-h-[42px] flex-1 rounded-xl bg-slate-50 px-3.5 text-sm ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] shrink-0 rounded-xl bg-blue-600 px-4 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              Tiếp tục
            </button>
          </div>
        </form>

        {errorMsg && (
          <p className="rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
            {errorMsg}
          </p>
        )}

        <p className="text-[11px] text-slate-400">
          Chế độ Google Demo (chưa dán <code className="font-mono">GOOGLE_CLIENT_ID</code> vào <code className="font-mono">.env.local</code>).
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Segmented Login / Register Switch */}
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-blue-50/80 p-1 ring-1 ring-blue-500/10">
        <button
          type="button"
          onClick={() => {
            setTab("login");
            setErrorMsg("");
          }}
          className={cn(
            "min-h-[40px] rounded-lg text-xs font-bold transition-all",
            tab === "login"
              ? "bg-white text-blue-600 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          )}
        >
          Đăng nhập
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("register");
            setErrorMsg("");
          }}
          className={cn(
            "min-h-[40px] rounded-lg text-xs font-bold transition-all",
            tab === "register"
              ? "bg-white text-blue-600 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          )}
        >
          Đăng ký
        </button>
      </div>

      {/* Primary Google OAuth Button */}
      <button
        type="button"
        onClick={handleGoogleClick}
        disabled={submitting}
        className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-xs ring-1 ring-slate-200 transition hover:bg-slate-50 hover:ring-blue-300 active:scale-[0.98]"
      >
        <GoogleIcon />
        <span>
          {tab === "register"
            ? "Đăng ký nhanh với Google"
            : "Tiếp tục với Google"}
        </span>
      </button>

      {/* Divider */}
      <div className="relative flex items-center justify-center">
        <div className="h-px w-full bg-slate-200/80" />
        <span className="absolute bg-white px-3 text-[11px] font-medium text-slate-400">
          hoặc bằng Email
        </span>
      </div>

      {/* Email Form */}
      <form onSubmit={handleEmailSubmit} className="space-y-3.5">
        {tab === "register" && (
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Họ và tên
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nguyễn Văn A"
                className="min-h-[44px] w-full rounded-xl bg-slate-50 pl-10 pr-3.5 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@gmail.com"
              className="min-h-[44px] w-full rounded-xl bg-slate-50 pl-10 pr-3.5 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Mật khẩu
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
              className="min-h-[44px] w-full rounded-xl bg-slate-50 pl-10 pr-3.5 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        {errorMsg && (
          <p className="rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 ring-1 ring-rose-200">
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/25 transition hover:from-blue-500 hover:to-blue-600 active:scale-[0.98] disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {tab === "register" ? "Tạo tài khoản" : "Đăng nhập"}
        </button>
      </form>

      <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
        <ShieldCheck className="h-3.5 w-3.5 text-blue-500" />
        <span>Đồng bộ học liệu đã mua trên mọi thiết bị</span>
      </div>
    </div>
  );
}
