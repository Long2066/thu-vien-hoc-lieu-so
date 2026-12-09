"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2, Wallet, X } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { formatRevenueVND, formatVND } from "@/lib/utils";

export function QuickDownloadModal() {
  const router = useRouter();
  const {
    user,
    downloadTarget,
    closeDownloadModal,
    refreshSession,
    pushToast,
  } = useLibrary();
  const [busy, setBusy] = useState(false);

  if (!downloadTarget || !user) return null;

  const price = Math.max(0, Math.round(downloadTarget.price || 0));
  const balance = user.walletBalance || 0;
  const enough = balance >= price;
  const shortfall = Math.max(0, price - balance);

  const handleConfirm = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/wallet/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceId: downloadTarget.id }),
      });
      const data = await res.json();

      if (!res.ok) {
        pushToast({
          title: data.error || "Không thể thanh toán lượt tải.",
          variant: "error",
        });
        return;
      }

      closeDownloadModal();
      pushToast({
        title: `Đã thanh toán ${formatRevenueVND(price)}`,
        description: "Đang tải tệp về máy...",
        variant: "success",
      });

      // Trigger immediate file download
      window.location.href = data.downloadUrl;
      // Refresh header wallet balance, history & download count
      setTimeout(() => {
        void refreshSession();
        router.refresh();
      }, 700);
    } catch {
      pushToast({
        title: "Lỗi kết nối máy chủ",
        variant: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleGoTopup = () => {
    const suggested = Math.max(10000, Math.ceil(shortfall / 1000) * 1000);
    closeDownloadModal();
    router.push(`/tai-khoan/vi?amount=${suggested}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm animate-fade-slide"
      onClick={() => !busy && closeDownloadModal()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Xác nhận tải học liệu"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-blue-900/10"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-slate-900">
              Xác nhận tải xuống
            </h3>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {downloadTarget.title}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={closeDownloadModal}
            aria-label="Đóng"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Concise Amount Box */}
        <div className="mt-5 rounded-2xl bg-blue-50/70 px-5 py-4 text-center ring-1 ring-blue-500/15">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Số tiền cần thanh toán
          </p>
          <p className="mt-1 font-mono text-3xl font-extrabold tabular-nums text-blue-600">
            {formatVND(price)}
          </p>
          <p className="mt-2 text-xs font-medium text-slate-600">
            Số dư ví:{" "}
            <span
              className={
                enough
                  ? "font-mono font-bold tabular-nums text-emerald-700"
                  : "font-mono font-bold tabular-nums text-rose-600"
              }
            >
              {formatRevenueVND(balance)}
            </span>
            {!enough && (
              <span className="text-rose-600">
                {" "}
                · Thiếu {formatRevenueVND(shortfall)}
              </span>
            )}
          </p>
        </div>

        {/* Single Clear Action Row */}
        <div className="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={closeDownloadModal}
            className="min-h-[44px] flex-1 rounded-xl bg-slate-100 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
          >
            Hủy
          </button>

          {enough ? (
            <button
              type="button"
              disabled={busy}
              onClick={handleConfirm}
              className="inline-flex min-h-[44px] flex-[1.5] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-5 text-sm font-bold text-white shadow-md shadow-blue-600/25 transition hover:from-blue-500 hover:to-blue-600 active:scale-[0.98] disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {busy ? "Đang xử lý..." : "Xác nhận"}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGoTopup}
              className="inline-flex min-h-[44px] flex-[1.6] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-4 text-sm font-bold text-white shadow-md shadow-blue-600/25 transition hover:from-blue-500 hover:to-blue-600 active:scale-[0.98]"
            >
              <Wallet className="h-4 w-4" />
              Nạp tiền ngay
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
