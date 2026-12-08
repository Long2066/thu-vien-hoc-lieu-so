"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  FolderHeart,
  Search,
  Sparkles,
} from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { formatVND } from "@/lib/utils";

export default function MyLibraryPage() {
  const { owned, orders, unlockResources, pushToast } = useLibrary();
  const [lookupCode, setLookupCode] = useState("");
  const [searching, setSearching] = useState(false);

  const handleLookupOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupCode.replace(/\D/g, "");
    if (!cleaned) return;
    setSearching(true);
    try {
      const res = await fetch(`/api/payos/status/${cleaned}`);
      const data = await res.json();
      if (!res.ok || !data.order) {
        pushToast({
          title: "Không tìm thấy mã đơn hàng",
          description: "Vui lòng kiểm tra lại mã đơn trong lịch sử chuyển khoản.",
          variant: "error",
        });
        return;
      }
      if (data.order.status !== "PAID") {
        pushToast({
          title: "Đơn hàng chưa hoàn tất thanh toán",
          description: `Trạng thái hiện tại: ${data.order.status}`,
          variant: "info",
        });
        return;
      }
      unlockResources(
        data.order.items.map(
          (i: {
            resourceId: string;
            slug: string;
            title: string;
            level: "thpt" | "dai-hoc";
            kind: "slide" | "giao-an" | "phieu-bai-tap" | "de-kiem-tra" | "combo";
            formats: ("PPTX" | "DOCX" | "PDF" | "CANVA" | "ZIP")[];
          }) => ({
            resourceId: i.resourceId,
            slug: i.slug,
            title: i.title,
            level: i.level,
            kind: i.kind,
            formats: i.formats,
            orderCode: data.order.orderCode,
            unlockedAt: data.order.paidAt || new Date().toISOString(),
          })
        ),
        data.order
      );
      setLookupCode("");
      pushToast({
        title: `Đã khôi phục đơn #${data.order.orderCode}!`,
        description: "Học liệu đã xuất hiện trong danh sách tải bên dưới.",
        variant: "success",
      });
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header + Cross-device Order Lookup */}
      <div className="flex flex-col gap-6 rounded-3xl bg-white p-6 sm:p-8 shadow-sm ring-1 ring-slate-900/5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <FolderHeart className="h-3.5 w-3.5" />
            Trung tâm tải tệp gốc cá nhân
          </span>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Thư viện của tôi ({owned.length})
          </h1>
          <p className="mt-1 max-w-xl text-sm text-slate-500">
            Tải lại tệp gốc bất kỳ lúc nào. Nếu bạn mua trên thiết bị khác, chỉ cần nhập mã đơn hàng PayOS để khôi phục quyền tải ngay.
          </p>
        </div>

        <form onSubmit={handleLookupOrder} className="flex w-full gap-2 lg:w-96">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value)}
              placeholder="Khôi phục theo mã đơn PayOS..."
              className="min-h-[44px] w-full rounded-xl bg-slate-50 pl-10 pr-3 font-mono text-xs text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#245CBA]"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="min-h-[44px] shrink-0 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {searching ? "Đang tìm..." : "Khôi phục"}
          </button>
        </form>
      </div>

      {/* Owned Resources List */}
      {owned.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-200 bg-white p-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 ring-1 ring-slate-900/5">
            <Sparkles className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-slate-800">
            Thư viện cá nhân chưa có học liệu nào
          </h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            Bạn có thể nhận ngay các bộ Slide trải nghiệm miễn phí (0đ) hoặc mua học liệu THPT (KNTT) & Slide Đại học để mở khóa tại đây.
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
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {owned.map((item) => (
            <div
              key={item.resourceId}
              className="flex flex-col justify-between gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-900/5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#245CBA]">
                    {item.level === "thpt" ? "THPT · KNTT" : "Slide Đại học"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Đã mở khóa
                  </span>
                </div>
                <Link
                  href={`/hoc-lieu/${item.slug}`}
                  className="mt-2.5 block font-display text-base font-bold text-slate-900 hover:text-[#245CBA]"
                >
                  {item.title}
                </Link>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-slate-700">
                    {item.formats.join(" · ")}
                  </span>
                  {item.orderCode && (
                    <>
                      <span>·</span>
                      <span className="font-mono">Đơn #{item.orderCode}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 border-t border-slate-100 pt-4">
                <a
                  href={`/api/download/${item.resourceId}${
                    item.orderCode ? `?orderCode=${item.orderCode}` : ""
                  }`}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700"
                >
                  <Download className="h-4 w-4" />
                  Tải tệp gốc
                </a>
                <Link
                  href={`/hoc-lieu/${item.slug}`}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                >
                  Chi tiết
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Order History Table */}
      {orders.length > 0 && (
        <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-900/5">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Lịch sử đơn hàng PayOS
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">Mã đơn</th>
                  <th className="px-6 py-3">Học liệu</th>
                  <th className="px-6 py-3">Trạng thái</th>
                  <th className="px-6 py-3 text-right">Tổng tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <tr key={o.orderCode} className="hover:bg-slate-50/60">
                    <td className="px-6 py-3.5 font-mono text-xs font-semibold text-slate-800">
                      #{o.orderCode}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-600">
                      {o.items.map((i) => i.title).join(", ")}
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        {o.status === "PAID" ? "Đã thanh toán" : o.status}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs font-bold text-slate-900 tabular-nums">
                      {formatVND(o.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
