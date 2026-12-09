"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Heart,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  QrCode,
  Receipt,
  Save,
  ShieldCheck,
  Sparkles,
  UserCircle2,
  Wallet,
} from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { AuthFormPanel } from "@/components/AuthFormPanel";
import type {
  OrderRecord,
  ResourceItem,
  UserOccupation,
  WalletTransaction,
} from "@/types/library";
import { cn, formatRevenueVND, formatVND } from "@/lib/utils";

type AccountTab = "wallet" | "profile" | "library" | "orders" | "security";

const TAB_TO_PATH: Record<AccountTab, string> = {
  wallet: "/tai-khoan/vi",
  profile: "/tai-khoan/ho-so",
  library: "/tai-khoan/da-luu",
  orders: "/tai-khoan/lich-su-tai",
  security: "/tai-khoan/bao-mat",
};

const QUICK_AMOUNTS = [50_000, 100_000, 200_000, 500_000, 1_000_000];

const OCCUPATIONS: { value: UserOccupation; label: string }[] = [
  { value: "teacher", label: "Giáo viên THPT" },
  { value: "student", label: "Sinh viên Đại học" },
  { value: "other", label: "Khác" },
];

function formatDateTime(iso?: string): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function BackToHomeLink() {
  return (
    <Link
      href="/"
      className="mb-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-xs ring-1 ring-slate-900/10 transition hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 active:scale-[0.98]"
    >
      <ArrowLeft className="h-3.5 w-3.5" />
      Quay lại trang chủ
    </Link>
  );
}

export function AccountDashboardClient({
  allResources,
  initialTab,
}: {
  allResources: ResourceItem[];
  initialTab?: AccountTab;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlTab = searchParams.get("tab") as AccountTab | null;
  const urlAmount = Number(searchParams.get("amount") || 0);
  const urlTopupCode = searchParams.get("topupCode");

  const {
    user,
    authLoading,
    refreshSession,
    logout,
    orders: localOrders,
    allOrders: serverOrders,
    walletTransactions: contextWalletTxs,
    savedIds,
    toggleSaved,
    requestDownload,
    pushToast,
  } = useLibrary();

  const [activeTab, setActiveTab] = useState<AccountTab>(
    initialTab ??
      (urlTab &&
      ["wallet", "profile", "library", "orders", "security"].includes(urlTab)
        ? urlTab
        : "wallet")
  );

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    } else if (
      urlTab &&
      ["wallet", "profile", "library", "orders", "security"].includes(urlTab)
    ) {
      setActiveTab(urlTab);
    }
  }, [initialTab, urlTab]);

  // ========== WALLET STATE ==========
  const [payosConfigured, setPayosConfigured] = useState(false);
  const [walletTxs, setWalletTxs] = useState<WalletTransaction[]>([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [topupAmount, setTopupAmount] = useState<string>(
    urlAmount >= 10_000 ? String(urlAmount) : "100000"
  );
  const [creatingTopup, setCreatingTopup] = useState(false);
  const [pendingTx, setPendingTx] = useState<WalletTransaction | null>(null);
  const [topupQrDataUrl, setTopupQrDataUrl] = useState<string | null>(null);
  const [confirmingDemo, setConfirmingDemo] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (urlAmount >= 10_000) {
      setTopupAmount(String(urlAmount));
    }
  }, [urlAmount]);

  useEffect(() => {
    setWalletBalance(user?.walletBalance || 0);
  }, [user?.walletBalance]);

  useEffect(() => {
    setWalletTxs(contextWalletTxs);
  }, [contextWalletTxs]);

  const loadWallet = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch("/api/wallet", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setWalletBalance(Number(data.balance || 0));
      setWalletTxs(Array.isArray(data.transactions) ? data.transactions : []);
      setPayosConfigured(Boolean(data.payosConfigured));
    } catch {
      // ignore transient error
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadWallet();
    }
  }, [user, loadWallet]);

  // Resume top-up if redirected back from PayOS
  useEffect(() => {
    if (!urlTopupCode || !user) return;
    fetch(`/api/wallet/topup/${urlTopupCode}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.transaction) {
          if (d.transaction.status === "COMPLETED") {
            setPendingTx(null);
            setTopupQrDataUrl(null);
            refreshSession();
            loadWallet();
            pushToast({
              title: "Nạp số dư thành công!",
              description: `+${formatRevenueVND(d.transaction.amount)} đã được cộng vào ví.`,
              variant: "success",
            });
          } else if (d.transaction.status === "PENDING") {
            setPendingTx(d.transaction);
            setTopupQrDataUrl(d.qrDataUrl || null);
          }
        }
      })
      .catch(() => {});
  }, [urlTopupCode, user, refreshSession, loadWallet, pushToast]);

  // Auto-poll pending PayOS top-up every 3s
  useEffect(() => {
    if (!pendingTx || pendingTx.status !== "PENDING" || !pendingTx.orderCode) {
      return;
    }
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/wallet/topup/${pendingTx.orderCode}`);
        const data = await res.json();
        if (data.transaction && data.transaction.status === "COMPLETED") {
          setPendingTx(null);
          setTopupQrDataUrl(null);
          await refreshSession();
          await loadWallet();
          pushToast({
            title: "Nạp số dư thành công!",
            description: `Đã cộng +${formatRevenueVND(data.transaction.amount)} vào ví của bạn.`,
            variant: "success",
          });
        }
      } catch {
        // ignore transient poll error
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [pendingTx, refreshSession, loadWallet, pushToast]);

  const handleCreateTopup = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Math.round(Number(topupAmount.replace(/[^0-9]/g, "")));
    if (!Number.isFinite(numeric) || numeric < 10_000) {
      pushToast({
        title: "Số tiền nạp chưa hợp lệ",
        description: "Số tiền nạp tối thiểu là 10.000đ.",
        variant: "error",
      });
      return;
    }

    setCreatingTopup(true);
    try {
      const res = await fetch("/api/wallet/topup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: numeric }),
      });
      const data = await res.json();
      if (!res.ok || !data.transaction) {
        throw new Error(data.error || "Không thể tạo mã QR nạp ví.");
      }
      setPendingTx(data.transaction);
      setTopupQrDataUrl(data.qrDataUrl || null);
      await loadWallet();
      pushToast({
        title: "Đã tạo mã VietQR nạp ví",
        description: `Quét mã để nạp ${formatRevenueVND(numeric)}.`,
        variant: "info",
      });
    } catch (err) {
      pushToast({
        title: "Lỗi tạo giao dịch nạp ví",
        description: err instanceof Error ? err.message : "Vui lòng thử lại.",
        variant: "error",
      });
    } finally {
      setCreatingTopup(false);
    }
  };

  const handleConfirmDemoTopup = async () => {
    if (!pendingTx?.orderCode) return;
    setConfirmingDemo(true);
    try {
      const res = await fetch(`/api/wallet/topup/${pendingTx.orderCode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm_paid" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Xác nhận thất bại.");
      setPendingTx(null);
      setTopupQrDataUrl(null);
      await refreshSession();
      await loadWallet();
      pushToast({
        title: "Nạp ví thành công!",
        description: `Số dư hiện tại: ${formatRevenueVND(data.balance || 0)}`,
        variant: "success",
      });
    } catch (err) {
      pushToast({
        title: "Không thể xác nhận giao dịch",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    } finally {
      setConfirmingDemo(false);
    }
  };

  const copyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  // ========== PROFILE STATE ==========
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileOccupation, setProfileOccupation] =
    useState<UserOccupation>("teacher");
  const [profileOrg, setProfileOrg] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    setProfileName(user.name || "");
    setProfilePhone(user.phone || "");
    setProfileOccupation(user.occupation || "teacher");
    setProfileOrg(user.organization || "");
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profileName,
          phone: profilePhone,
          occupation: profileOccupation,
          organization: profileOrg,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể lưu hồ sơ.");
      await refreshSession();
      pushToast({
        title: "Đã lưu hồ sơ cá nhân",
        variant: "success",
      });
    } catch (err) {
      pushToast({
        title: "Lỗi cập nhật hồ sơ",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/account/avatar", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Tải ảnh thất bại.");
      await refreshSession();
      pushToast({
        title: "Đã cập nhật ảnh đại diện",
        variant: "success",
      });
    } catch (err) {
      pushToast({
        title: "Lỗi tải ảnh đại diện",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  // ========== SAVED FAVORITES ==========
  const savedResources = useMemo(
    () => allResources.filter((r) => savedIds.includes(r.id)),
    [allResources, savedIds]
  );

  // ========== ORDERS MERGED ==========
  const mergedOrders = useMemo(() => {
    const map = new Map<number, OrderRecord>();
    for (const o of serverOrders) map.set(o.orderCode, o);
    for (const o of localOrders) {
      if (!map.has(o.orderCode)) map.set(o.orderCode, o);
    }
    return Array.from(map.values()).sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [serverOrders, localOrders]);

  // ========== SECURITY / PASSWORD STATE ==========
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      pushToast({
        title: "Mật khẩu mới cần tối thiểu 6 ký tự",
        variant: "error",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      pushToast({
        title: "Mật khẩu xác nhận không khớp",
        variant: "error",
      });
      return;
    }
    setSavingPassword(true);
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể đổi mật khẩu.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      await refreshSession();
      pushToast({
        title: "Cập nhật mật khẩu thành công",
        description: data.message,
        variant: "success",
      });
    } catch (err) {
      pushToast({
        title: "Lỗi bảo mật",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  // Totals for Wallet Summary
  const totalToppedUp = useMemo(
    () =>
      walletTxs
        .filter(
          (tx) =>
            tx.status === "COMPLETED" &&
            (tx.type === "TOPUP" || (tx.type === "ADMIN_ADJUST" && tx.amount > 0))
        )
        .reduce((sum, tx) => sum + tx.amount, 0),
    [walletTxs]
  );

  const totalSpent = useMemo(
    () =>
      walletTxs
        .filter((tx) => tx.status === "COMPLETED" && tx.type === "PURCHASE")
        .reduce((sum, tx) => sum + Math.abs(tx.amount), 0),
    [walletTxs]
  );

  const switchTab = (next: AccountTab) => {
    setActiveTab(next);
    router.push(TAB_TO_PATH[next], { scroll: false });
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-72 rounded-3xl bg-white/80 animate-pulse ring-1 ring-slate-900/5 lg:col-span-3" />
          <div className="h-96 rounded-3xl bg-white/80 animate-pulse ring-1 ring-slate-900/5 lg:col-span-9" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-10 sm:px-6">
        <BackToHomeLink />
        <div className="rounded-3xl bg-white p-7 shadow-lg ring-1 ring-blue-500/20 space-y-5">
          <div className="text-center">
            <h1 className="font-display text-xl font-extrabold text-slate-900">
              Đăng nhập tài khoản cá nhân
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Quản lý ví số dư, hồ sơ cá nhân, kho học liệu và lịch sử đơn hàng.
            </p>
          </div>
          <AuthFormPanel initialTab="login" nextPath={TAB_TO_PATH[activeTab]} />
        </div>
      </div>
    );
  }

  const NAV_ITEMS: {
    key: AccountTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
  }[] = [
    {
      key: "wallet",
      label: "Ví & Nạp số dư",
      icon: Wallet,
      badge: formatRevenueVND(walletBalance),
    },
    { key: "profile", label: "Hồ sơ cá nhân", icon: UserCircle2 },
    {
      key: "library",
      label: "Đã lưu",
      icon: Heart,
      badge: savedResources.length || undefined,
    },
    {
      key: "orders",
      label: "Lịch sử tải",
      icon: Receipt,
      badge: mergedOrders.length || undefined,
    },
    { key: "security", label: "Bảo mật", icon: ShieldCheck },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <BackToHomeLink />
      {/* Compact Page Title */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
            Trung tâm tài khoản
          </span>
          <h1 className="mt-0.5 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Xin chào, {user.name}
          </h1>
        </div>
      </div>

      {/* Mobile Horizontal Tabs */}
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1 lg:hidden">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => switchTab(item.key)}
              className={cn(
                "inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-2xl px-4 py-2 text-xs font-bold transition",
                active
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                  : "bg-white text-slate-600 ring-1 ring-slate-900/5 hover:bg-blue-50"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Desktop Sticky Account Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-24 space-y-4">
            {/* Identity Summary Card */}
            <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-blue-900/[0.07]">
              <div className="flex items-center gap-3">
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="h-12 w-12 rounded-2xl object-cover ring-2 ring-blue-100"
                  />
                ) : (
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-sky-500 font-display text-lg font-extrabold text-white">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold text-slate-900">
                    {user.name}
                  </p>
                  <p className="truncate font-mono text-[11px] text-slate-500">
                    {user.email}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-2xl bg-gradient-to-br from-blue-50 to-sky-50/70 p-3.5 ring-1 ring-blue-500/15">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-700/80">
                  Số dư khả dụng
                </span>
                <p className="mt-0.5 font-mono text-xl font-extrabold text-[#0A3D8F] tabular-nums">
                  {formatRevenueVND(walletBalance)}
                </p>
              </div>
            </div>

            {/* Sidebar Navigation */}
            <nav className="rounded-3xl bg-white p-2 shadow-sm ring-1 ring-blue-900/[0.07] space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => switchTab(item.key)}
                    className={cn(
                      "flex min-h-[44px] w-full items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-left text-xs font-bold transition",
                      active
                        ? "bg-blue-600 text-white shadow-sm shadow-blue-600/20"
                        : "text-slate-600 hover:bg-blue-50/70 hover:text-blue-700"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={cn(
                          "rounded-lg px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums",
                          active
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 text-slate-600"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}

              <div className="my-1.5 border-t border-slate-100" />

              <button
                type="button"
                onClick={() => logout()}
                className="flex min-h-[44px] w-full items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-left text-xs font-bold text-rose-600 transition hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                Đăng xuất
              </button>
            </nav>
          </div>
        </aside>

        {/* Right Main Content Stage */}
        <div className="lg:col-span-9 space-y-6">
          {/* ================= TAB 1: WALLET & TOP-UP ================= */}
          {activeTab === "wallet" && (
            <>
              {/* Hero Wallet Balance Card */}
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0A3D8F] via-blue-600 to-sky-500 p-6 sm:p-8 text-white shadow-lg shadow-blue-600/20">
                <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
                <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-50 backdrop-blur-sm">
                      <Wallet className="h-3.5 w-3.5" />
                      Ví Học Liệu Số
                    </span>
                    <p className="mt-4 text-xs font-medium text-blue-100">
                      Số dư khả dụng
                    </p>
                    <p className="mt-1 font-mono text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums">
                      {formatRevenueVND(walletBalance)}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:min-w-[260px]">
                    <div className="rounded-2xl bg-white/12 px-4 py-3 backdrop-blur-md ring-1 ring-white/15">
                      <span className="text-[11px] text-blue-100">Tổng đã nạp</span>
                      <p className="mt-0.5 font-mono text-sm font-bold tabular-nums">
                        {formatRevenueVND(totalToppedUp)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white/12 px-4 py-3 backdrop-blur-md ring-1 ring-white/15">
                      <span className="text-[11px] text-blue-100">Đã thanh toán</span>
                      <p className="mt-0.5 font-mono text-sm font-bold tabular-nums">
                        {formatRevenueVND(totalSpent)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Top-up Card OR Pending VietQR Card */}
              {pendingTx && pendingTx.status === "PENDING" ? (
                <div className="rounded-3xl bg-white p-6 sm:p-7 shadow-sm ring-1 ring-blue-500/20 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-700">
                        <QrCode className="h-3.5 w-3.5" />
                        {pendingTx.paymentMode === "PAYOS_LIVE"
                          ? "Nạp ví VietQR · PayOS Live"
                          : "Nạp ví VietQR · Chế độ Demo PayOS"}
                      </span>
                      <h2 className="mt-2 font-display text-lg font-bold text-slate-900">
                        Quét mã QR nạp {formatRevenueVND(pendingTx.amount)}
                      </h2>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Đang chờ nhận tiền...
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setPendingTx(null);
                          setTopupQrDataUrl(null);
                        }}
                        className="min-h-[38px] rounded-xl bg-slate-100 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-200"
                      >
                        Đổi số tiền
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
                    <div className="md:col-span-5 flex flex-col items-center justify-center rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-900/5">
                      {topupQrDataUrl ? (
                        <div className="rounded-2xl bg-white p-3 shadow-xs ring-1 ring-slate-900/10">
                          <img
                            src={topupQrDataUrl}
                            alt="Mã VietQR nạp ví"
                            className="h-52 w-52 object-contain"
                          />
                        </div>
                      ) : (
                        <div className="flex h-52 w-52 items-center justify-center rounded-2xl bg-slate-200 text-xs text-slate-500">
                          Đang tạo mã QR...
                        </div>
                      )}
                      <p className="mt-3 text-center text-xs text-slate-500">
                        Mở App Ngân hàng bất kỳ quét mã VietQR ngay tại đây
                      </p>
                    </div>

                    <div className="md:col-span-7 flex flex-col justify-between space-y-4">
                      <div className="space-y-2.5">
                        {[
                          {
                            key: "acc",
                            label: "Số tài khoản",
                            value: pendingTx.payosAccountNumber || "1903 8868 6868",
                          },
                          {
                            key: "holder",
                            label: "Chủ tài khoản",
                            value: pendingTx.payosAccountName || "THU VIEN HOC LIEU SO",
                          },
                          {
                            key: "amt",
                            label: "Số tiền nạp",
                            value: formatRevenueVND(pendingTx.amount),
                            copyVal: String(pendingTx.amount),
                            highlight: true,
                          },
                          {
                            key: "desc",
                            label: "Nội dung chuyển khoản",
                            value: pendingTx.description,
                            highlight: true,
                          },
                        ].map((row) => (
                          <div
                            key={row.key}
                            className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-2.5 ring-1 ring-slate-900/5"
                          >
                            <div className="min-w-0">
                              <span className="block text-[11px] text-slate-500">
                                {row.label}
                              </span>
                              <span
                                className={cn(
                                  "font-mono text-sm font-bold tabular-nums",
                                  row.highlight ? "text-blue-700" : "text-slate-900"
                                )}
                              >
                                {row.value}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => copyText(row.key, row.copyVal || row.value)}
                              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                            >
                              {copiedKey === row.key ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                                  Đã chép
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  Chép
                                </>
                              )}
                            </button>
                          </div>
                        ))}
                      </div>

                      {pendingTx.paymentMode === "PAYOS_DEMO" && (
                        <button
                          type="button"
                          disabled={confirmingDemo}
                          onClick={handleConfirmDemoTopup}
                          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-60"
                        >
                          {confirmingDemo ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Sparkles className="h-4 w-4" />
                          )}
                          {confirmingDemo
                            ? "Đang cộng số dư..."
                            : "Mô phỏng chuyển khoản thành công (+Số dư ngay)"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleCreateTopup}
                  className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-blue-900/[0.07] space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-base font-bold text-slate-900">
                        Nạp số dư qua VietQR (PayOS)
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {payosConfigured
                          ? "Tự động cộng tiền sau 3–5 giây, dùng để mua học liệu 1 chạm."
                          : "Sẵn sàng kiểm thử Demo PayOS — cấu hình khóa PayOS tại Cổng Admin để chạy chuyển khoản thật."}
                      </p>
                    </div>
                    <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
                      Tối thiểu 10.000đ
                    </span>
                  </div>

                  {/* Quick Amount Pills */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                    {QUICK_AMOUNTS.map((amt) => {
                      const active = Number(topupAmount) === amt;
                      return (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setTopupAmount(String(amt))}
                          className={cn(
                            "min-h-[46px] rounded-2xl px-3 py-2 font-mono text-xs font-bold tabular-nums transition active:scale-[0.97]",
                            active
                              ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                              : "bg-slate-50 text-slate-700 ring-1 ring-slate-200 hover:bg-blue-50 hover:text-blue-700 hover:ring-blue-200"
                          )}
                        >
                          {formatRevenueVND(amt)}
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Amount Input + CTA */}
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                      <input
                        type="number"
                        min={10000}
                        step={1000}
                        required
                        value={topupAmount}
                        onChange={(e) => setTopupAmount(e.target.value)}
                        placeholder="Nhập số tiền muốn nạp (VNĐ)..."
                        className="min-h-[48px] w-full rounded-xl bg-slate-50 px-4 pr-14 font-mono text-sm font-bold text-slate-900 tabular-nums ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-mono text-xs font-bold text-slate-400">
                        VNĐ
                      </span>
                    </div>
                    <button
                      type="submit"
                      disabled={creatingTopup}
                      className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/25 transition hover:from-blue-500 hover:to-blue-600 active:scale-[0.98] disabled:opacity-60"
                    >
                      {creatingTopup ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <QrCode className="h-4 w-4" />
                      )}
                      Tạo mã VietQR nạp ví
                    </button>
                  </div>
                </form>
              )}

              {/* Wallet Transactions Ledger */}
              <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-blue-900/[0.07]">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Biến động số dư
                  </h2>
                  <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                    {walletTxs.length} giao dịch
                  </span>
                </div>

                {walletTxs.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-10 text-center">
                    <Wallet className="mx-auto h-9 w-9 text-slate-300" />
                    <p className="mt-3 text-sm font-semibold text-slate-700">
                      Chưa có giao dịch ví nào
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Nạp số dư qua VietQR để thanh toán học liệu nhanh trong 1 chạm.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {walletTxs.map((tx) => {
                      const isCredit = tx.amount >= 0;
                      return (
                        <div
                          key={tx.id}
                          className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex items-start gap-3">
                            <span
                              className={cn(
                                "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                                isCredit
                                  ? "bg-emerald-50 text-emerald-600"
                                  : "bg-blue-50 text-blue-600"
                              )}
                            >
                              {isCredit ? (
                                <ArrowDownLeft className="h-4 w-4" />
                              ) : (
                                <ArrowUpRight className="h-4 w-4" />
                              )}
                            </span>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-semibold text-slate-900">
                                  {tx.description}
                                </span>
                                <span
                                  className={cn(
                                    "rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                                    tx.status === "COMPLETED"
                                      ? "bg-emerald-50 text-emerald-700"
                                      : tx.status === "PENDING"
                                        ? "bg-amber-50 text-amber-700"
                                        : "bg-slate-100 text-slate-500"
                                  )}
                                >
                                  {tx.status === "COMPLETED"
                                    ? "Hoàn tất"
                                    : tx.status === "PENDING"
                                      ? "Chờ chuyển khoản"
                                      : "Đã hủy"}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-slate-400">
                                {formatDateTime(tx.completedAt || tx.createdAt)}
                                {tx.orderCode ? ` · Mã #${tx.orderCode}` : ""}
                              </p>
                            </div>
                          </div>

                          <div className="pl-12 text-left sm:pl-0 sm:text-right">
                            <p
                              className={cn(
                                "font-mono text-sm font-bold tabular-nums",
                                isCredit ? "text-emerald-600" : "text-slate-900"
                              )}
                            >
                              {isCredit ? "+" : "-"}
                              {formatRevenueVND(Math.abs(tx.amount))}
                            </p>
                            {typeof tx.balanceAfter === "number" && (
                              <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                                Số dư: {formatRevenueVND(tx.balanceAfter)}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ================= TAB 2: PROFILE ================= */}
          {activeTab === "profile" && (
            <div className="rounded-3xl bg-white p-6 sm:p-8 shadow-sm ring-1 ring-blue-900/[0.07] space-y-6">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Hồ sơ cá nhân
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Thông tin này được tự động điền khi đặt mua học liệu hoặc yêu cầu thiết kế bài giảng.
                </p>
              </div>

              {/* Avatar Row */}
              <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-slate-50/80 p-4 ring-1 ring-slate-900/5">
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="h-16 w-16 rounded-2xl object-cover ring-2 ring-white shadow-sm"
                  />
                ) : (
                  <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-sky-500 font-display text-2xl font-extrabold text-white shadow-sm">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                )}

                <div className="flex-1 min-w-[200px]">
                  <p className="text-sm font-bold text-slate-900">Ảnh đại diện</p>
                  <p className="text-xs text-slate-500">
                    Định dạng PNG, JPG hoặc WebP (tối đa 3 MB).
                  </p>
                </div>

                <div>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={() => avatarInputRef.current?.click()}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-2xs ring-1 ring-slate-200 transition hover:bg-blue-50 hover:text-blue-700 hover:ring-blue-200 disabled:opacity-60"
                  >
                    {uploadingAvatar ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Camera className="h-4 w-4 text-blue-600" />
                    )}
                    {uploadingAvatar ? "Đang tải..." : "Đổi ảnh đại diện"}
                  </button>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Họ và tên hiển thị *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="min-h-[46px] w-full rounded-xl bg-slate-50 px-3.5 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Email tài khoản
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        readOnly
                        value={user.email}
                        className="min-h-[46px] w-full cursor-not-allowed rounded-xl bg-slate-100/80 px-3.5 pr-20 font-mono text-xs text-slate-600 ring-1 ring-slate-200"
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-700">
                        {user.provider === "google" ? "Google" : "Email"}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Số điện thoại / Zalo
                    </label>
                    <input
                      type="tel"
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      placeholder="0901 234 567"
                      className="min-h-[46px] w-full rounded-xl bg-slate-50 px-3.5 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Trường học / Đơn vị (tùy chọn)
                    </label>
                    <input
                      type="text"
                      value={profileOrg}
                      onChange={(e) => setProfileOrg(e.target.value)}
                      placeholder="VD: THPT Chu Văn An / ĐH Quốc gia..."
                      className="min-h-[46px] w-full rounded-xl bg-slate-50 px-3.5 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-700">
                    Đối tượng sử dụng
                  </label>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {OCCUPATIONS.map((occ) => {
                      const active = profileOccupation === occ.value;
                      return (
                        <button
                          key={occ.value}
                          type="button"
                          onClick={() => setProfileOccupation(occ.value)}
                          className={cn(
                            "min-h-[44px] rounded-xl px-4 py-2 text-xs font-bold transition",
                            active
                              ? "bg-blue-600 text-white shadow-sm shadow-blue-600/20"
                              : "bg-slate-50 text-slate-700 ring-1 ring-slate-200 hover:bg-blue-50 hover:text-blue-700"
                          )}
                        >
                          {occ.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end border-t border-slate-100 pt-4">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.98] disabled:opacity-60"
                  >
                    {savingProfile ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    Lưu thay đổi
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ================= TAB 3: SAVED FAVORITES ================= */}
          {activeTab === "library" && (
            <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-blue-900/[0.07] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Học liệu đã lưu
                </h2>
                <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                  {savedResources.length} học liệu
                </span>
              </div>

              {savedResources.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-12 text-center">
                  <Heart className="mx-auto h-10 w-10 text-slate-300" />
                  <p className="mt-3 text-sm font-bold text-slate-800">
                    Danh sách đã lưu đang trống
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Bấm biểu tượng trái tim trên bất kỳ bộ Slide nào để đánh dấu xem lại sau.
                  </p>
                  <Link
                    href="/"
                    className="mt-5 inline-flex min-h-[42px] items-center rounded-xl bg-blue-600 px-4 text-xs font-bold text-white hover:bg-blue-700"
                  >
                    Khám phá học liệu
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {savedResources.map((res) => (
                    <div
                      key={res.id}
                      className="flex flex-col gap-3 rounded-2xl bg-slate-50/80 p-4 ring-1 ring-slate-900/5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/hoc-lieu/${res.slug}`}
                          className="font-display text-sm font-bold text-slate-900 hover:text-blue-600"
                        >
                          {res.title}
                        </Link>
                        <p className="mt-1 font-mono text-xs font-bold text-blue-600 tabular-nums">
                          {formatVND(res.price)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => requestDownload(res)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 text-xs font-bold text-white hover:bg-blue-700"
                        >
                          <Download className="h-3.5 w-3.5" />
                          {res.price === 0 ? "Tải miễn phí" : "Tải ngay"}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleSaved(res.id, res.title)}
                          className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-white px-3 text-xs font-semibold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50"
                        >
                          <Heart className="h-3.5 w-3.5 fill-current" />
                          Bỏ lưu
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 4: DOWNLOAD HISTORY ================= */}
          {activeTab === "orders" && (
            <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-blue-900/[0.07] space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Lịch sử tải & Giao dịch
                </h2>
                <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                  {mergedOrders.length} lượt
                </span>
              </div>

              {mergedOrders.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-12 text-center">
                  <Receipt className="mx-auto h-10 w-10 text-slate-300" />
                  <p className="mt-3 text-sm font-bold text-slate-800">
                    Chưa có lượt tải nào
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Mỗi lượt tải học liệu trừ từ số dư ví sẽ được lưu lịch sử chi tiết tại đây.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {mergedOrders.map((ord) => (
                    <div
                      key={ord.orderCode}
                      className="rounded-2xl bg-slate-50/80 p-4 ring-1 ring-slate-900/5 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/60 pb-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-extrabold text-slate-900">
                            Mã #{ord.orderCode}
                          </span>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                              ord.status === "PAID"
                                ? "bg-emerald-100 text-emerald-800"
                                : ord.status === "PENDING"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-slate-200 text-slate-600"
                            )}
                          >
                            {ord.status === "PAID" ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" />
                                Đã thanh toán
                              </>
                            ) : ord.status === "PENDING" ? (
                              <>
                                <Clock className="h-3 w-3" />
                                Chờ thanh toán
                              </>
                            ) : (
                              "Đã hủy"
                            )}
                          </span>
                          <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                            {ord.paymentMode === "WALLET"
                              ? "Ví số dư"
                              : ord.paymentMode === "FREE"
                                ? "Miễn phí"
                                : "VietQR PayOS"}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-[11px] text-slate-400">
                            {formatDateTime(ord.paidAt || ord.createdAt)}
                          </span>
                          <span className="font-mono text-sm font-extrabold text-blue-700 tabular-nums">
                            {formatVND(ord.totalAmount)}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {ord.items.map((item) => {
                          const maxDl = item.maxDownloads ?? 1;
                          const usedDl = item.downloadsUsed ?? 0;
                          const hasRemaining =
                            ord.status === "PAID" &&
                            (item.price === 0 || usedDl < maxDl);
                          return (
                            <div
                              key={item.resourceId}
                              className="flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <Link
                                href={`/hoc-lieu/${item.slug}`}
                                className="font-semibold text-slate-800 hover:text-blue-600"
                              >
                                {item.title}
                              </Link>
                              {hasRemaining ? (
                                <a
                                  href={`/api/download/${item.resourceId}?orderCode=${ord.orderCode}`}
                                  onClick={() =>
                                    setTimeout(() => void refreshSession(), 800)
                                  }
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  {item.price === 0
                                    ? "Tải miễn phí"
                                    : `Tải (${maxDl - usedDl} lượt còn)`}
                                </a>
                              ) : ord.status === "PAID" ? (
                                <span className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                                  Đã dùng hết lượt ({usedDl}/{maxDl})
                                </span>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 5: SECURITY ================= */}
          {activeTab === "security" && (
            <div className="space-y-5">
              {/* Auth Methods Status */}
              <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-blue-900/[0.07] space-y-4">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Phương thức đăng nhập
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-900/5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-2xs ring-1 ring-slate-200">
                        <Mail className="h-4 w-4 text-blue-600" />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-900">
                          Email & Mật khẩu
                        </p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {user.email}
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                        user.hasPassword
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-200 text-slate-600"
                      )}
                    >
                      {user.hasPassword ? "Đã bật" : "Chưa đặt MK"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-900/5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-2xs ring-1 ring-slate-200">
                        <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-900">
                          Tài khoản Google
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Đăng nhập 1 chạm an toàn
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                        user.provider === "google"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-blue-50 text-blue-700"
                      )}
                    >
                      {user.provider === "google" ? "Đang liên kết" : "Hỗ trợ"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Change / Set Password Form */}
              <form
                onSubmit={handlePasswordSubmit}
                className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-blue-900/[0.07] space-y-4"
              >
                <div>
                  <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
                    <KeyRound className="h-4 w-4 text-blue-600" />
                    {user.hasPassword
                      ? "Đổi mật khẩu đăng nhập"
                      : "Đặt mật khẩu bổ sung cho tài khoản Google"}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {user.hasPassword
                      ? "Nhập mật khẩu hiện tại và mật khẩu mới tối thiểu 6 ký tự."
                      : "Sau khi đặt mật khẩu, bạn có thể đăng nhập bằng cả Google lẫn Email + Mật khẩu."}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {user.hasPassword && (
                    <div className="sm:col-span-2">
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Mật khẩu hiện tại *
                      </label>
                      <input
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="min-h-[46px] w-full rounded-xl bg-slate-50 px-3.5 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  )}

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Mật khẩu mới *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Tối thiểu 6 ký tự"
                      className="min-h-[46px] w-full rounded-xl bg-slate-50 px-3.5 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Xác nhận mật khẩu mới *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Nhập lại mật khẩu mới"
                      className="min-h-[46px] w-full rounded-xl bg-slate-50 px-3.5 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>

                <div className="flex justify-end border-t border-slate-100 pt-4">
                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.98] disabled:opacity-60"
                  >
                    {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
                    {user.hasPassword ? "Cập nhật mật khẩu" : "Đặt mật khẩu"}
                  </button>
                </div>
              </form>

              {/* Sign-out Card */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-rose-200/70">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    Đăng xuất khỏi thiết bị này
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Kết thúc phiên đăng nhập Google và Email trên trình duyệt hiện tại.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 ring-1 ring-rose-200 transition hover:bg-rose-600 hover:text-white"
                >
                  <LogOut className="h-4 w-4" />
                  Đăng xuất ngay
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
