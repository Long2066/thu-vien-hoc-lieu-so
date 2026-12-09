"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  Eye,
  EyeOff,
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
} from "@/types/library";
import { useLibrary } from "@/context/LibraryContext";
import { AdminResourcesPanel } from "@/components/admin/AdminResourcesPanel";
import {
  AdminOrdersPanel,
  AdminOverviewPanel,
  AdminRequestsPanel,
  AdminSettingsPanel,
  AdminUsersPanel,
} from "@/components/admin/AdminModules";
import { cn } from "@/lib/utils";
import {
  SECTION_TO_PATH,
  type AdminSection,
} from "@/lib/admin-sections";

type SafeUser = Omit<UserRecord, "passwordHash">;

const STOREFRONT_URL =
  process.env.NEXT_PUBLIC_STOREFRONT_URL || "http://localhost:3000";

export function AdminPortalClient({
  initialSection = "overview",
}: {
  initialSection?: AdminSection;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, authLoading, refreshSession, logout, pushToast } = useLibrary();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState("");

  const section = initialSection;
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
  const [users, setUsers] = useState<SafeUser[]>([]);
  const [requests, setRequests] = useState<ResourceRequestRecord[]>([]);
  const [payosConfigured, setPayosConfigured] = useState(false);
  const [googleConfigured, setGoogleConfigured] = useState(false);

  const hasAccess = Boolean(user && user.role === "ADMIN");
  const adminHeaders: Record<string, string> = {};

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview", {
        cache: "no-store",
      });
      if (!res.ok) {
        return;
      }
      const data = await res.json();
      setSiteConfig(data.siteConfig);
      setResources(data.resources || []);
      setSubjects(data.subjects || []);
      setOrders(data.orders || []);
      setUsers(data.users || []);
      setRequests(data.requests || []);
      setPayosConfigured(Boolean(data.payosConfigured));
      setGoogleConfigured(Boolean(data.googleOAuthConfigured));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (hasAccess) {
      loadAdminData();
    }
  }, [hasAccess, loadAdminData]);

  // Đã đăng nhập mà đang ở "/" thì chuyển về đường dẫn của tab Tổng quan
  useEffect(() => {
    if (hasAccess && pathname === "/") {
      router.replace(SECTION_TO_PATH.overview);
    }
  }, [hasAccess, pathname, router]);

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(SECTION_TO_PATH.overview);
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
      setPassword("");
      await refreshSession();
      pushToast({ title: "Chào mừng Quản trị viên!", variant: "success" });
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Lỗi đăng nhập.");
    } finally {
      setLoginBusy(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Đang khởi động Admin Portal...
      </div>
    );
  }

  // STANDALONE ADMIN LOGIN GATE (STRICTLY EMAIL & PASSWORD ONLY)
  if (!hasAccess) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-blue-aurora px-4 py-12">
        <div className="pointer-events-none absolute inset-0 bg-modern-blue-grid" />
        <div className="relative w-full max-w-md rounded-3xl bg-white/95 p-7 sm:p-8 shadow-[0_24px_60px_-15px_rgba(37,99,235,0.22)] ring-1 ring-blue-500/20 backdrop-blur-xl space-y-6">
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

          <form onSubmit={handleAdminEmailLogin} className="space-y-3.5">
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email quản trị"
                className="min-h-[46px] w-full rounded-xl bg-slate-50 pl-10 pr-3.5 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mật khẩu quản trị"
                className="min-h-[46px] w-full rounded-xl bg-slate-50 pl-10 pr-11 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            {loginError && (
              <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 ring-1 ring-rose-200">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loginBusy}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/25 transition hover:from-blue-500 hover:to-blue-600 active:scale-[0.98] disabled:opacity-60"
            >
              {loginBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              Đăng nhập Quản trị
            </button>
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
    { id: "orders", label: "Đơn hàng PayOS", icon: Receipt, badge: orders.length },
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
              <Link
                key={item.id}
                href={SECTION_TO_PATH[item.id]}
                aria-current={active ? "page" : undefined}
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
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Dedicated Admin Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-blue-100/80 bg-white/85 px-5 sm:px-8 backdrop-blur-xl">
          <div className="flex min-w-0 items-center gap-3">
            {section !== "overview" && (
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 active:scale-[0.98]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Quay lại
              </button>
            )}
            <h1 className="font-display text-lg font-extrabold text-slate-900 truncate">
              {activeNav?.label}
            </h1>
          </div>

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

          {section === "orders" && (
            <AdminOrdersPanel
              orders={orders}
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
