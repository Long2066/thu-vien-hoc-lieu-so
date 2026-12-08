"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
} from "firebase/auth";
import { createGoogleAuthProvider, getFirebaseAuth } from "@/lib/firebase";
import {
  ExternalLink,
  FolderTree,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquarePlus,
  Receipt,
  RefreshCw,
  Settings,
  Shield,
  Tag,
  Upload,
  Users,
} from "lucide-react";
import type {
  OrderRecord,
  ResourceItem,
  ResourceRequestRecord,
  SiteConfig,
  ThptSubject,
  UserRecord,
  VoucherRecord,
} from "@/types/library";
import { useLibrary } from "@/context/LibraryContext";
import { AdminResourcesPanel } from "@/components/admin/AdminResourcesPanel";
import {
  AdminCurriculumPanel,
  AdminOrdersPanel,
  AdminOverviewPanel,
  AdminRequestsPanel,
  AdminSettingsPanel,
  AdminUsersPanel,
  AdminVouchersPanel,
} from "@/components/admin/AdminModules";
import { cn } from "@/lib/utils";

type AdminSection =
  | "overview"
  | "resources"
  | "curriculum"
  | "orders"
  | "vouchers"
  | "users"
  | "requests"
  | "settings";

type SafeUser = Omit<UserRecord, "passwordHash">;

const STOREFRONT_URL =
  process.env.NEXT_PUBLIC_STOREFRONT_URL || "http://localhost:3000";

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

export default function StandaloneAdminPortalPage() {
  const {
    user,
    authLoading,
    refreshSession,
    logout,
    pushToast,
  } = useLibrary();

  const [email, setEmail] = useState("admin@hoclieuso.vn");
  const [password, setPassword] = useState("");
  const [passcode, setPasscode] = useState("");
  const [passcodeUnlocked, setPasscodeUnlocked] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [section, setSection] = useState<AdminSection>("overview");
  const [loading, setLoading] = useState(false);

  const [siteConfig, setSiteConfig] = useState<SiteConfig>({
    brandName: "Học Liệu Số",
    tagline: "",
    supportEmail: "hotro@hoclieuso.vn",
    supportZalo: "0901.234.567",
    hotline: "0901 234 567",
  });
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [subjects, setSubjects] = useState<ThptSubject[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [vouchers, setVouchers] = useState<VoucherRecord[]>([]);
  const [users, setUsers] = useState<SafeUser[]>([]);
  const [requests, setRequests] = useState<ResourceRequestRecord[]>([]);
  const [payosConfigured, setPayosConfigured] = useState(false);
  const [googleConfigured, setGoogleConfigured] = useState(false);

  const isAdminSession = Boolean(user && user.role === "ADMIN");
  const hasAccess = isAdminSession || passcodeUnlocked;

  const adminHeaders: Record<string, string> = passcode
    ? { "x-admin-passcode": passcode }
    : {};

  useEffect(() => {
    const saved = sessionStorage.getItem("hls_admin_pass");
    if (saved) {
      setPasscode(saved);
      setPasscodeUnlocked(true);
    }
  }, []);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const headers: Record<string, string> = passcode
        ? { "x-admin-passcode": passcode }
        : {};
      const res = await fetch("/api/admin/overview", {
        headers,
        cache: "no-store",
      });
      if (!res.ok) {
        if (passcodeUnlocked && !isAdminSession) {
          setPasscodeUnlocked(false);
          sessionStorage.removeItem("hls_admin_pass");
          pushToast({ title: "Mã quản trị không chính xác", variant: "error" });
        }
        return;
      }
      const data = await res.json();
      setSiteConfig(data.siteConfig);
      setResources(data.resources || []);
      setSubjects(data.subjects || []);
      setOrders(data.orders || []);
      setVouchers(data.vouchers || []);
      setUsers(data.users || []);
      setRequests(data.requests || []);
      setPayosConfigured(Boolean(data.payosConfigured));
      setGoogleConfigured(Boolean(data.googleOAuthConfigured));
    } finally {
      setLoading(false);
    }
  }, [passcode, passcodeUnlocked, isAdminSession, pushToast]);

  useEffect(() => {
    if (hasAccess) {
      loadAdminData();
    }
  }, [hasAccess, loadAdminData]);

  const exchangeAdminFirebaseToken = useCallback(
    async (idToken: string) => {
      const res = await fetch("/api/auth/firebase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Đăng nhập thất bại.");
      await refreshSession();
      pushToast({
        title: "Đăng nhập Admin Google thành công",
        description: data.user.email,
        variant: "success",
      });
    },
    [refreshSession, pushToast]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const result = await getRedirectResult(getFirebaseAuth());
        if (!active || !result?.user) return;
        setLoginBusy(true);
        const idToken = await result.user.getIdToken();
        await exchangeAdminFirebaseToken(idToken);
      } catch (err) {
        if (!active) return;
        setLoginError(
          err instanceof Error ? err.message : "Lỗi đăng nhập Google."
        );
      } finally {
        if (active) setLoginBusy(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [exchangeAdminFirebaseToken]);

  const handleAdminGoogleLogin = async () => {
    setLoginError("");
    setLoginBusy(true);
    try {
      const auth = getFirebaseAuth();
      const provider = createGoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      const idToken = await cred.user.getIdToken();
      await exchangeAdminFirebaseToken(idToken);
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: string }).code || "")
          : "";
      if (
        code === "auth/popup-closed-by-user" ||
        code === "auth/cancelled-popup-request"
      ) {
        // User dismissed popup cleanly
      } else if (code === "auth/popup-blocked") {
        await signInWithRedirect(getFirebaseAuth(), createGoogleAuthProvider());
        return;
      } else {
        setLoginError(err instanceof Error ? err.message : "Lỗi đăng nhập Google.");
      }
    } finally {
      setLoginBusy(false);
    }
  };

  const handleAdminEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoginBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sai thông tin đăng nhập.");
      if (data.user.role !== "ADMIN") {
        throw new Error("Tài khoản này không có quyền Quản trị viên.");
      }
      await refreshSession();
      pushToast({ title: "Chào mừng Quản trị viên!", variant: "success" });
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Lỗi đăng nhập.");
    } finally {
      setLoginBusy(false);
    }
  };

  const handlePasscodeUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) return;
    sessionStorage.setItem("hls_admin_pass", passcode.trim());
    setPasscodeUnlocked(true);
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Đang khởi động Admin Portal...
      </div>
    );
  }

  // STANDALONE ADMIN LOGIN GATE
  if (!hasAccess) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-blue-aurora px-4 py-12">
        <div className="pointer-events-none absolute inset-0 bg-modern-blue-grid" />
        <div className="relative w-full max-w-md rounded-3xl bg-white/95 p-7 sm:p-8 shadow-[0_24px_60px_-15px_rgba(37,99,235,0.22)] ring-1 ring-blue-500/20 backdrop-blur-xl space-y-5">
          <div className="flex flex-col items-center text-center">
            <img
              src="/brand/logo-full.png"
              alt="Thư viện học liệu số"
              className="h-24 w-auto object-contain"
            />
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-blue-700 ring-1 ring-blue-200">
              <Shield className="h-3 w-3" />
              Admin Portal
            </span>
          </div>

          <button
            type="button"
            disabled={loginBusy}
            onClick={handleAdminGoogleLogin}
            className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-xs ring-1 ring-slate-200 transition hover:bg-blue-50 hover:ring-blue-300"
          >
            <GoogleIcon />
            <span>Đăng nhập Quản trị bằng Google</span>
          </button>

          <div className="relative flex items-center justify-center">
            <div className="h-px w-full bg-slate-200/80" />
            <span className="absolute bg-white px-3 text-[11px] text-slate-400">
              hoặc Email Admin
            </span>
          </div>

          <form onSubmit={handleAdminEmailLogin} className="space-y-3">
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@hoclieuso.vn"
                className="min-h-[44px] w-full rounded-xl bg-slate-50 pl-10 pr-3.5 text-sm ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mật khẩu (mặc định: admin123)"
                className="min-h-[44px] w-full rounded-xl bg-slate-50 pl-10 pr-3.5 text-sm ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {loginError && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 ring-1 ring-rose-200">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loginBusy}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/25 hover:from-blue-500 hover:to-blue-600 disabled:opacity-60"
            >
              {loginBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              Đăng nhập Admin
            </button>
          </form>

          <form
            onSubmit={handlePasscodeUnlock}
            className="border-t border-slate-100 pt-4 space-y-2"
          >
            <span className="block text-[11px] font-semibold text-slate-400">
              Mã quản trị dự phòng (<code className="font-mono text-blue-600">admin123</code>)
            </span>
            <div className="flex gap-2">
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Nhập mã..."
                className="min-h-[40px] flex-1 rounded-xl bg-slate-50 px-3 text-xs ring-1 ring-slate-200"
              />
              <button
                type="submit"
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white hover:bg-slate-800"
              >
                <KeyRound className="h-3.5 w-3.5" />
                Mở
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const NAV_ITEMS: {
    id: AdminSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: "overview", label: "Tổng quan", icon: LayoutDashboard },
    { id: "resources", label: "Học liệu", icon: Upload, badge: resources.length },
    { id: "curriculum", label: "Cây THPT (KNTT)", icon: FolderTree, badge: subjects.length },
    { id: "orders", label: "Đơn hàng PayOS", icon: Receipt, badge: orders.length },
    { id: "vouchers", label: "Mã giảm giá", icon: Tag, badge: vouchers.length },
    { id: "users", label: "Người dùng", icon: Users, badge: users.length },
    { id: "requests", label: "Yêu cầu đặt bài", icon: MessageSquarePlus, badge: requests.length },
    { id: "settings", label: "Cài đặt & Kết nối", icon: Settings },
  ];

  const activeNav = NAV_ITEMS.find((n) => n.id === section);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F6F9FF]">
      {/* Dedicated Full-Height Admin Left Sidebar */}
      <aside className="w-full lg:w-64 lg:shrink-0 border-b lg:border-b-0 lg:border-r border-blue-100 bg-white">
        <div className="flex h-16 items-center justify-between px-5 border-b border-blue-50">
          <div className="flex items-center gap-2.5">
            <img
              src="/brand/logo-mark.png"
              alt="Thư viện học liệu số"
              className="h-9 w-9 object-contain"
            />
            <div className="leading-tight">
              <span className="block font-display text-sm font-extrabold text-[#0A3D8F]">
                Admin <span className="text-blue-600">Portal</span>
              </span>
              <span className="block font-mono text-[10px] text-slate-400">
                Thư viện học liệu số
              </span>
            </div>
          </div>
        </div>

        <nav className="flex gap-1 overflow-x-auto no-scrollbar p-3 lg:flex-col">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={cn(
                  "flex min-h-[42px] shrink-0 whitespace-nowrap items-center justify-between gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all lg:w-full",
                  active
                    ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md shadow-blue-600/20"
                    : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                )}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === "number" && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 font-mono text-[10px] font-bold",
                      active
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-500"
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Dedicated Admin Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-blue-100/80 bg-white/85 px-5 sm:px-8 backdrop-blur-xl">
          <h1 className="font-display text-lg font-extrabold text-slate-900 truncate">
            {activeNav?.label}
          </h1>

          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href={STOREFRONT_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-500/15 transition hover:bg-blue-100"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Mở Web chính</span>
            </a>

            <button
              type="button"
              onClick={loadAdminData}
              className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition hover:bg-blue-50 hover:text-blue-600"
              title="Làm mới dữ liệu"
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </button>

            <button
              type="button"
              onClick={async () => {
                sessionStorage.removeItem("hls_admin_pass");
                setPasscodeUnlocked(false);
                setPasscode("");
                if (user) await logout();
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </header>

        {/* Active Module Content */}
        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto">
          {section === "overview" && (
            <AdminOverviewPanel
              resources={resources}
              subjects={subjects}
              orders={orders}
              users={users}
              requests={requests}
              payosConfigured={payosConfigured}
              googleOAuthConfigured={googleConfigured}
            />
          )}

          {section === "resources" && (
            <AdminResourcesPanel
              resources={resources}
              subjects={subjects}
              adminHeaders={adminHeaders}
              onRefresh={loadAdminData}
            />
          )}

          {section === "curriculum" && (
            <AdminCurriculumPanel
              subjects={subjects}
              adminHeaders={adminHeaders}
              onRefresh={loadAdminData}
            />
          )}

          {section === "orders" && (
            <AdminOrdersPanel
              orders={orders}
              adminHeaders={adminHeaders}
              onRefresh={loadAdminData}
            />
          )}

          {section === "vouchers" && (
            <AdminVouchersPanel
              vouchers={vouchers}
              adminHeaders={adminHeaders}
              onRefresh={loadAdminData}
            />
          )}

          {section === "users" && (
            <AdminUsersPanel
              users={users}
              orders={orders}
              adminHeaders={adminHeaders}
              onRefresh={loadAdminData}
            />
          )}

          {section === "requests" && (
            <AdminRequestsPanel
              requests={requests}
              adminHeaders={adminHeaders}
              onRefresh={loadAdminData}
            />
          )}

          {section === "settings" && (
            <AdminSettingsPanel
              siteConfig={siteConfig}
              payosConfigured={payosConfigured}
              googleOAuthConfigured={googleConfigured}
              adminHeaders={adminHeaders}
              onRefresh={loadAdminData}
            />
          )}
        </main>
      </div>
    </div>
  );
}
