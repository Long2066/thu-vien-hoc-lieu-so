"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
} from "firebase/auth";
import { Loader2, Lock, Mail, ShieldCheck, User } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { createGoogleAuthProvider, getFirebaseAuth } from "@/lib/firebase";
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

function mapFirebaseError(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: string }).code || "")
      : "";
  if (
    code === "auth/popup-closed-by-user" ||
    code === "auth/cancelled-popup-request"
  ) {
    return "";
  }
  if (code === "auth/network-request-failed") {
    return "Không thể kết nối máy chủ Google. Vui lòng kiểm tra mạng và thử lại.";
  }
  if (code === "auth/unauthorized-domain") {
    return "Tên miền hiện tại chưa được cấp phép trên Firebase Auth.";
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return "Đăng nhập Google thất bại. Vui lòng thử lại.";
}

interface AuthFormPanelProps {
  initialTab?: "login" | "register";
  initialGooglePicker?: boolean;
  nextPath?: string;
  onSuccess?: () => void;
}

export function AuthFormPanel({
  initialTab = "login",
  onSuccess,
}: AuthFormPanelProps) {
  const { refreshSession, pushToast } = useLibrary();

  const [tab, setTab] = useState<"login" | "register">(initialTab);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const exchangeFirebaseToken = useCallback(
    async (idToken: string) => {
      const res = await fetch("/api/auth/firebase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Xác thực tài khoản Google thất bại.");
      }
      await refreshSession();
      pushToast({
        title: `Xin chào, ${data.user.name}!`,
        description: `Đã đăng nhập bằng Google (${data.user.email})`,
        variant: "success",
      });
      onSuccess?.();
    },
    [refreshSession, pushToast, onSuccess]
  );

  // Handle redirect-based Google login fallback (for mobile/in-app browsers blocking popups)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const auth = getFirebaseAuth();
        const result = await getRedirectResult(auth);
        if (!active || !result?.user) return;
        setGoogleBusy(true);
        const idToken = await result.user.getIdToken();
        await exchangeFirebaseToken(idToken);
      } catch (err) {
        if (!active) return;
        const msg = mapFirebaseError(err);
        if (msg) setErrorMsg(msg);
      } finally {
        if (active) setGoogleBusy(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [exchangeFirebaseToken]);

  const handleGoogleClick = async () => {
    setErrorMsg("");
    setGoogleBusy(true);
    try {
      const auth = getFirebaseAuth();
      const provider = createGoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      const idToken = await cred.user.getIdToken();
      await exchangeFirebaseToken(idToken);
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: string }).code || "")
          : "";
      if (code === "auth/popup-blocked") {
        // Automatic redirect fallback if browser blocks popups
        try {
          await signInWithRedirect(
            getFirebaseAuth(),
            createGoogleAuthProvider()
          );
          return;
        } catch (redirectErr) {
          const msg = mapFirebaseError(redirectErr);
          if (msg) setErrorMsg(msg);
        }
      } else {
        const msg = mapFirebaseError(err);
        if (msg) setErrorMsg(msg);
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setErrorMsg("Địa chỉ email chưa đúng định dạng (VD: tenban@gmail.com).");
      return;
    }
    if (tab === "register" && name.trim().length < 2) {
      setErrorMsg("Vui lòng nhập họ tên tối thiểu 2 ký tự.");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Mật khẩu cần tối thiểu 6 ký tự.");
      return;
    }

    setSubmitting(true);
    try {
      const endpoint =
        tab === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        tab === "register"
          ? { name: name.trim(), email: trimmedEmail, password }
          : { email: trimmedEmail, password };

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

  const busy = submitting || googleBusy;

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

      {/* Primary Real Google Sign-In Button */}
      <button
        type="button"
        onClick={handleGoogleClick}
        disabled={busy}
        className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-xs ring-1 ring-slate-200 transition hover:bg-slate-50 hover:ring-blue-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {googleBusy ? (
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
        ) : (
          <GoogleIcon />
        )}
        <span>
          {googleBusy
            ? "Đang kết nối Google..."
            : tab === "register"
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
      <form onSubmit={handleEmailSubmit} className="space-y-3.5" noValidate>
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
                autoComplete="name"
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
              autoComplete="email"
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
              autoComplete={
                tab === "register" ? "new-password" : "current-password"
              }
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
          disabled={busy}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/25 transition hover:from-blue-500 hover:to-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {tab === "register" ? "Tạo tài khoản ngay" : "Đăng nhập"}
        </button>
      </form>

      <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-blue-500" />
        <span>
          {tab === "register"
            ? "Không bắt buộc xác minh email · Dùng ngay sau khi đăng ký"
            : "Đồng bộ học liệu đã mua trên mọi thiết bị"}
        </span>
      </div>
    </div>
  );
}
