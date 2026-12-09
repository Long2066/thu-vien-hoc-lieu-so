"use client";

import React, { useEffect, useState, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  QrCode,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Wallet,
} from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { AuthFormPanel } from "@/components/AuthFormPanel";
import type { OrderRecord, VoucherRecord } from "@/types/library";
import { cn, formatRevenueVND, formatVND } from "@/lib/utils";

function CheckoutContent() {
  const searchParams = useSearchParams();
  const urlOrderCode = searchParams.get("orderCode");

  const {
    user,
    authLoading,
    cart,
    removeFromCart,
    clearCart,
    unlockResources,
    refreshSession,
    pushToast,
  } = useLibrary();

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"wallet" | "payos">("payos");

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name);
      setCustomerEmail((prev) => prev || user.email);
      setCustomerPhone((prev) => prev || user.phone || "");
    }
  }, [user]);
  const [voucherInput, setVoucherInput] = useState("");
  const [vouchers, setVouchers] = useState<VoucherRecord[]>([]);
  const [appliedVoucher, setAppliedVoucher] = useState<VoucherRecord | null>(
    null
  );
  const [payosConfigured, setPayosConfigured] = useState(false);

  const [creating, setCreating] = useState(false);
  const [activeOrder, setActiveOrder] = useState<OrderRecord | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [confirmingDemo, setConfirmingDemo] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/library")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.vouchers)) setVouchers(d.vouchers);
        setPayosConfigured(Boolean(d.payosConfigured));
      })
      .catch(() => {});
  }, []);

  const handleOrderPaid = useCallback(
    (paidOrder: OrderRecord) => {
      unlockResources(
        paidOrder.items.map((i) => ({
          resourceId: i.resourceId,
          slug: i.slug,
          title: i.title,
          level: i.level,
          kind: i.kind,
          formats: i.formats,
          orderCode: paidOrder.orderCode,
          unlockedAt: paidOrder.paidAt || new Date().toISOString(),
        })),
        paidOrder
      );
      clearCart();
    },
    [clearCart, unlockResources]
  );

  // Resume existing order if redirected back from PayOS returnUrl
  useEffect(() => {
    if (!urlOrderCode) return;
    fetch(`/api/payos/status/${urlOrderCode}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.order) {
          setActiveOrder(d.order);
          setQrDataUrl(d.qrDataUrl || null);
          if (d.order.status === "PAID") {
            handleOrderPaid(d.order);
          }
        }
      })
      .catch(() => {});
  }, [urlOrderCode, handleOrderPaid]);

  // Auto-poll order status every 3 seconds when PENDING
  useEffect(() => {
    if (!activeOrder || activeOrder.status !== "PENDING") return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/payos/status/${activeOrder.orderCode}`);
        const data = await res.json();
        if (data.order && data.order.status === "PAID") {
          setActiveOrder(data.order);
          handleOrderPaid(data.order);
          pushToast({
            title: "Thanh toán PayOS thành công!",
            description: "Toàn bộ tệp gốc đã được mở khóa trong Thư viện của tôi.",
            variant: "success",
          });
        }
      } catch {
        // ignore transient poll error
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [activeOrder, handleOrderPaid, pushToast]);

  const subtotal = cart.reduce((sum, i) => sum + i.price, 0);
  const discountAmount = (() => {
    if (!appliedVoucher || subtotal === 0) return 0;
    if (appliedVoucher.minOrder && subtotal < appliedVoucher.minOrder) return 0;
    if (appliedVoucher.percent) {
      return Math.round((subtotal * appliedVoucher.percent) / 100);
    }
    return Math.min(appliedVoucher.amount || 0, subtotal);
  })();
  const totalAmount = Math.max(0, subtotal - discountAmount);
  const walletBalance = user?.walletBalance || 0;
  const canPayByWallet = totalAmount > 0 && walletBalance >= totalAmount;
  const walletShortfall = Math.max(10_000, totalAmount - walletBalance);

  useEffect(() => {
    if (canPayByWallet) {
      setPaymentMethod("wallet");
    }
  }, [canPayByWallet]);

  const handleApplyVoucher = () => {
    const code = voucherInput.trim().toUpperCase();
    if (!code) return;
    const found = vouchers.find((v) => v.code.toUpperCase() === code);
    if (!found) {
      pushToast({
        title: "Mã ưu đãi không hợp lệ",
        description: "Thử mã CHAOBAN (giảm 15%) hoặc KNTT10 (giảm 10%).",
        variant: "error",
      });
      return;
    }
    if (found.minOrder && subtotal < found.minOrder) {
      pushToast({
        title: "Chưa đạt giá trị tối thiểu",
        description: `Mã ${found.code} áp dụng cho đơn từ ${formatVND(found.minOrder)}.`,
        variant: "error",
      });
      return;
    }
    setAppliedVoucher(found);
    pushToast({
      title: `Đã áp dụng mã ${found.code}`,
      description: found.description,
      variant: "success",
    });
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerEmail.trim() || !customerEmail.includes("@")) {
      pushToast({
        title: "Vui lòng nhập Email hợp lệ",
        description: "Email dùng để định danh đơn hàng và nhận học liệu.",
        variant: "error",
      });
      return;
    }
    setCreating(true);
    try {
      const useWallet = paymentMethod === "wallet" && totalAmount > 0;
      const endpoint = useWallet ? "/api/wallet/pay" : "/api/payos/create";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resourceIds: cart.map((i) => i.id),
          customerName: customerName.trim() || "Khách hàng",
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          discountCode: appliedVoucher?.code,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.order) {
        throw new Error(data.error || "Không thể tạo đơn thanh toán.");
      }
      setActiveOrder(data.order);
      setQrDataUrl(data.qrDataUrl || null);
      if (data.order.status === "PAID") {
        handleOrderPaid(data.order);
        await refreshSession();
        pushToast({
          title: useWallet
            ? "Thanh toán bằng ví thành công!"
            : "Đã mở khóa học liệu thành công!",
          description: useWallet
            ? `Số dư còn lại: ${formatRevenueVND(data.balance || 0)}`
            : undefined,
          variant: "success",
        });
      }
    } catch (err) {
      pushToast({
        title: "Lỗi tạo giao dịch thanh toán",
        description: err instanceof Error ? err.message : "Vui lòng thử lại.",
        variant: "error",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleSimulateDemoPaid = async () => {
    if (!activeOrder) return;
    setConfirmingDemo(true);
    try {
      const res = await fetch(`/api/payos/status/${activeOrder.orderCode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm_paid" }),
      });
      const data = await res.json();
      if (data.order && data.order.status === "PAID") {
        setActiveOrder(data.order);
        handleOrderPaid(data.order);
        pushToast({
          title: "Đã xác nhận thanh toán thành công!",
          description: "Các tệp gốc đã sẵn sàng tải xuống ngay bên dưới.",
          variant: "success",
        });
      }
    } finally {
      setConfirmingDemo(false);
    }
  };

  const copyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  // STATE A: ORDER PAID -> INSTANT DOWNLOAD SUCCESS
  if (activeOrder && activeOrder.status === "PAID") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-3xl bg-white p-6 sm:p-10 shadow-md ring-1 ring-emerald-200 space-y-6">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <span className="mt-4 rounded-full bg-emerald-100 px-3 py-1 font-mono text-xs font-semibold text-emerald-800">
              Đơn #{activeOrder.orderCode} · Đã thanh toán
            </span>
            <h1 className="mt-3 font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Cảm ơn bạn! Học liệu đã sẵn sàng tải về
            </h1>
            <p className="mt-2 max-w-md text-sm text-slate-500">
              Toàn bộ tệp gốc đã được lưu vào <strong>Thư viện của tôi</strong>. Bạn có thể tải ngay bên dưới hoặc tải lại bất kỳ lúc nào.
            </p>
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-6">
            {activeOrder.items.map((item) => (
              <div
                key={item.resourceId}
                className="flex flex-col gap-3 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-900/5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#245CBA]">
                    {item.level === "thpt"
                      ? "THPT · KNTT"
                      : item.level === "khac"
                        ? "Mục Khác"
                        : "Slide Đại học"}{" "}
                    ·{" "}
                    {item.formats.join(", ")}
                  </span>
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    {item.title}
                  </h3>
                </div>
                <a
                  href={`/api/download/${item.resourceId}?orderCode=${activeOrder.orderCode}`}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700"
                >
                  <Download className="h-4 w-4" />
                  Tải tệp gốc
                </a>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/thu-vien-cua-toi"
              className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1d4ca0]"
            >
              Mở Thư viện của tôi
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
            >
              Tiếp tục khám phá
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // STATE B: PENDING VIETQR PAYMENT SCREEN
  if (activeOrder && activeOrder.status === "PENDING") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="rounded-3xl bg-white p-6 sm:p-8 shadow-md ring-1 ring-slate-900/5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#245CBA]">
                <QrCode className="h-3.5 w-3.5" />
                {activeOrder.paymentMode === "PAYOS_LIVE"
                  ? "Thanh toán VietQR tự động · PayOS Live"
                  : "Thanh toán VietQR · Chế độ Demo PayOS"}
              </span>
              <h1 className="mt-2 font-display text-2xl font-bold text-slate-900">
                Quét mã QR để mở khóa tệp gốc tức thì
              </h1>
            </div>
            <div className="inline-flex items-center gap-2 rounded-xl bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang chờ xác nhận tự động...
            </div>
          </div>

          {activeOrder.paymentMode === "PAYOS_DEMO" && (
            <div className="mt-5 rounded-2xl bg-amber-50/90 p-4 text-xs leading-relaxed text-amber-900 ring-1 ring-amber-200">
              <strong>Chế độ Demo PayOS đang bật</strong> (chưa cấu hình 3 khóa{" "}
              <code className="font-mono">PAYOS_CLIENT_ID</code>,{" "}
              <code className="font-mono">PAYOS_API_KEY</code>,{" "}
              <code className="font-mono">PAYOS_CHECKSUM_KEY</code> trong{" "}
              <code className="font-mono">.env.local</code>). Bạn có thể bấm nút{" "}
              <strong>“Mô phỏng thanh toán PayOS thành công”</strong> bên dưới để trải nghiệm trọn quy trình mở khóa và tải file ngay bây giờ!
            </div>
          )}

          <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-12">
            {/* QR Box */}
            <div className="md:col-span-5 flex flex-col items-center justify-center rounded-2xl bg-slate-50 p-6 ring-1 ring-slate-900/5">
              {qrDataUrl ? (
                <div className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-900/10">
                  <img
                    src={qrDataUrl}
                    alt="Mã VietQR PayOS"
                    className="h-56 w-56 object-contain"
                  />
                </div>
              ) : (
                <div className="flex h-56 w-56 items-center justify-center rounded-2xl bg-slate-200 text-xs text-slate-500">
                  Đang tạo mã QR...
                </div>
              )}
              <p className="mt-3 text-center text-xs text-slate-500">
                Dùng App Ngân hàng bất kỳ hoặc MoMo/ZaloPay quét mã VietQR ngay tại đây
              </p>
            </div>

            {/* Transfer Details */}
            <div className="md:col-span-7 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Thông tin chuyển khoản chính xác
                </h2>

                {[
                  {
                    key: "acc",
                    label: "Số tài khoản",
                    value: activeOrder.payosAccountNumber || "Đang cập nhật",
                  },
                  {
                    key: "holder",
                    label: "Chủ tài khoản",
                    value: activeOrder.payosAccountName || "THU VIEN HOC LIEU SO",
                  },
                  {
                    key: "amount",
                    label: "Số tiền cần chuyển",
                    value: formatVND(activeOrder.totalAmount),
                    copyVal: String(activeOrder.totalAmount),
                    highlight: true,
                  },
                  {
                    key: "desc",
                    label: "Nội dung chuyển khoản",
                    value: activeOrder.payosDescription || `HLS ${activeOrder.orderCode}`,
                    highlight: true,
                  },
                ].map((row) => (
                  <div
                    key={row.key}
                    className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-slate-900/5"
                  >
                    <div>
                      <span className="block text-[11px] text-slate-500">
                        {row.label}
                      </span>
                      <span
                        className={`font-mono text-sm font-bold ${
                          row.highlight ? "text-[#245CBA]" : "text-slate-900"
                        }`}
                      >
                        {row.value}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(row.key, row.copyVal || row.value)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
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

              <div className="space-y-3 border-t border-slate-100 pt-4">
                {activeOrder.paymentMode === "PAYOS_DEMO" && (
                  <button
                    type="button"
                    disabled={confirmingDemo}
                    onClick={handleSimulateDemoPaid}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4" />
                    {confirmingDemo
                      ? "Đang xác nhận..."
                      : "Mô phỏng thanh toán PayOS thành công"}
                  </button>
                )}

                <p className="flex items-center gap-1.5 text-xs text-slate-500">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                  Hệ thống tự động kiểm tra giao dịch mỗi 3 giây. Không cần chụp bill gửi thủ công.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // AUTH GATE: Require login before purchasing on /thanh-toan
  if (!authLoading && !user && !urlOrderCode && !activeOrder) {
    return (
      <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
        <div className="rounded-3xl bg-white p-7 shadow-lg ring-1 ring-blue-500/20 space-y-5">
          <div className="text-center">
            <h1 className="font-display text-xl font-extrabold text-slate-900">
              Đăng nhập để mua học liệu
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Dùng Google hoặc Email để thanh toán PayOS và lưu học liệu vào Thư viện của bạn.
            </p>
          </div>
          <AuthFormPanel initialTab="login" nextPath="/thanh-toan" />
        </div>
      </div>
    );
  }

  // STATE C: CHECKOUT FORM
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#245CBA]"
      >
        <ArrowLeft className="h-4 w-4" />
        Quay lại thư viện
      </Link>

      <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
        Thanh toán & Nhận học liệu qua PayOS
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        {payosConfigured
          ? "Đang kết nối PayOS Live · Xác nhận chuyển khoản VietQR tự động trong 3–5 giây."
          : "Tích hợp sẵn PayOS VietQR (đang ở chế độ Demo sẵn sàng kiểm thử — chỉ cần dán 3 khóa PayOS vào .env.local để chạy thật)."}
      </p>

      {cart.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-200 bg-white p-14 text-center">
          <QrCode className="h-10 w-10 text-slate-300" />
          <h2 className="mt-4 font-display text-lg font-bold text-slate-800">
            Chưa có học liệu nào trong giỏ
          </h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            Hãy chọn Slide hoặc Giáo án THPT (KNTT) hay bộ Slide Đại học rồi quay lại đây thanh toán nhé.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/thpt"
              className="inline-flex min-h-[44px] items-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1d4ca0]"
            >
              Khám phá THPT (KNTT)
            </Link>
            <Link
              href="/dai-hoc"
              className="inline-flex min-h-[44px] items-center rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
            >
              Xem Slide Đại học
            </Link>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleCreateOrder}
          className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12"
        >
          {/* Left: Customer Info & Voucher */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-900/5 space-y-4">
              <h2 className="font-display text-base font-bold text-slate-900">
                1. Thông tin nhận học liệu
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Họ và tên *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Nguyễn Minh Anh"
                    className="min-h-[46px] w-full rounded-xl bg-slate-50 px-3.5 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#245CBA]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Số điện thoại / Zalo (tuỳ chọn)
                  </label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0901 234 567"
                    className="min-h-[46px] w-full rounded-xl bg-slate-50 px-3.5 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#245CBA]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email nhận quyền tải & tra cứu đơn hàng *
                  </label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="email.cua.ban@gmail.com"
                    className="min-h-[46px] w-full rounded-xl bg-slate-50 px-3.5 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#245CBA]"
                  />
                </div>
              </div>
            </div>

            {/* Voucher */}
            <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-900/5 space-y-3">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
                <Tag className="h-4 w-4 text-[#245CBA]" />
                2. Mã giảm giá (Voucher)
              </h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={voucherInput}
                  onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                  placeholder="Nhập mã: CHAOBAN, KNTT10, SV20K..."
                  className="min-h-[44px] flex-1 rounded-xl bg-slate-50 px-3.5 font-mono text-sm uppercase text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#245CBA]"
                />
                <button
                  type="button"
                  onClick={handleApplyVoucher}
                  className="min-h-[44px] rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Áp dụng
                </button>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {vouchers.map((v) => (
                  <button
                    key={v.code}
                    type="button"
                    onClick={() => {
                      setVoucherInput(v.code);
                      setAppliedVoucher(v);
                    }}
                    className="rounded-lg bg-blue-50/70 px-2.5 py-1 text-[11px] font-semibold text-[#245CBA] ring-1 ring-blue-100 hover:bg-blue-100"
                  >
                    {v.code} ·{" "}
                    {v.percent ? `-${v.percent}%` : `-${formatVND(v.amount || 0)}`}
                  </button>
                ))}
              </div>
            </div>
            {/* Payment Method Selector */}
            {totalAmount > 0 && (
              <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-900/5 space-y-3">
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
                  <Wallet className="h-4 w-4 text-[#245CBA]" />
                  3. Phương thức thanh toán
                </h2>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Option 1: Wallet */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("wallet")}
                    className={cn(
                      "flex flex-col items-start gap-1.5 rounded-2xl p-4 text-left transition ring-1",
                      paymentMethod === "wallet"
                        ? "bg-blue-50/70 ring-2 ring-blue-600"
                        : "bg-slate-50 ring-slate-200 hover:bg-blue-50/30"
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                        <Wallet className="h-4 w-4 text-emerald-600" />
                        Ví số dư (1 chạm)
                      </span>
                      <span
                        className={cn(
                          "rounded-md px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums",
                          canPayByWallet
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-800"
                        )}
                      >
                        {formatRevenueVND(walletBalance)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {canPayByWallet
                        ? "Đủ số dư — mở khóa và tải tệp gốc ngay tức thì."
                        : `Cần nạp thêm ${formatRevenueVND(totalAmount - walletBalance)}.`}
                    </p>
                  </button>

                  {/* Option 2: Direct PayOS VietQR */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("payos")}
                    className={cn(
                      "flex flex-col items-start gap-1.5 rounded-2xl p-4 text-left transition ring-1",
                      paymentMethod === "payos"
                        ? "bg-blue-50/70 ring-2 ring-blue-600"
                        : "bg-slate-50 ring-slate-200 hover:bg-blue-50/30"
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                        <QrCode className="h-4 w-4 text-blue-600" />
                        Chuyển khoản VietQR
                      </span>
                      <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                        PayOS
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Quét QR trực tiếp từ App Ngân hàng, xác nhận 3 giây.
                    </p>
                  </button>
                </div>

                {paymentMethod === "wallet" && !canPayByWallet && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-xs text-amber-900 ring-1 ring-amber-200">
                    <span>
                      Số dư hiện có <strong>{formatRevenueVND(walletBalance)}</strong> chưa đủ cho đơn{" "}
                      <strong>{formatVND(totalAmount)}</strong>.
                    </span>
                    <Link
                      href={`/tai-khoan/vi?amount=${walletShortfall}`}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-amber-600 px-3 py-1 font-bold text-white hover:bg-amber-700"
                    >
                      Nạp ví ngay →
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Order Summary */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 rounded-3xl bg-white p-6 shadow-md ring-1 ring-slate-900/5 space-y-5">
              <h2 className="font-display text-base font-bold text-slate-900">
                Đơn học liệu ({cart.length})
              </h2>

              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-900/5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 line-clamp-2">
                        {item.title}
                      </p>
                      <span className="font-mono text-xs font-bold text-[#245CBA]">
                        {formatVND(item.price)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      aria-label="Xóa"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Tạm tính</span>
                  <span className="font-mono tabular-nums">
                    {formatVND(subtotal)}
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Giảm giá ({appliedVoucher?.code})</span>
                    <span className="font-mono tabular-nums">
                      -{formatVND(discountAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-bold text-slate-900">
                  <span>Tổng thanh toán</span>
                  <span className="font-mono text-xl text-[#245CBA] tabular-nums">
                    {formatVND(totalAmount)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={creating || (paymentMethod === "wallet" && totalAmount > 0 && !canPayByWallet)}
                className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-[#1d4ca0] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {creating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {paymentMethod === "wallet" && totalAmount > 0
                      ? "Đang trừ số dư ví..."
                      : "Đang tạo mã VietQR PayOS..."}
                  </>
                ) : totalAmount === 0 ? (
                  <>
                    <Download className="h-4 w-4" />
                    Nhận học liệu miễn phí ngay
                  </>
                ) : paymentMethod === "wallet" ? (
                  <>
                    <Wallet className="h-4 w-4" />
                    Thanh toán ngay bằng Ví ({formatVND(totalAmount)})
                  </>
                ) : (
                  <>
                    <QrCode className="h-4 w-4" />
                    Tạo mã VietQR thanh toán PayOS
                  </>
                )}
              </button>

              <p className="text-center text-[11px] text-slate-400">
                Hỗ trợ mọi ngân hàng Việt Nam (Vietcombank, Techcombank, MB, BIDV, ACB, TPBank...)
              </p>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-slate-500">
          Đang tải trang thanh toán PayOS...
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
