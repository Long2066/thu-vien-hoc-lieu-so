"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Download,
  ShoppingBag,
  Zap,
} from "lucide-react";
import type { ResourceItem } from "@/types/library";
import { InteractiveDeckPreview } from "./InteractiveDeckPreview";
import { ResourceCard } from "./ResourceCard";
import { useLibrary } from "@/context/LibraryContext";
import { cn, formatVND } from "@/lib/utils";

interface ResourceDetailClientProps {
  resource: ResourceItem;
  related: ResourceItem[];
}

export function ResourceDetailClient({
  resource,
  related,
}: ResourceDetailClientProps) {
  const router = useRouter();
  const {
    user,
    requireAuth,
    addToCart,
    isInCart,
    isOwned,
    getOrderCodeForResource,
    setCartOpen,
  } = useLibrary();

  const owned = isOwned(resource.id);
  const inCart = isInCart(resource.id);
  const orderCode = getOrderCodeForResource(resource.id);

  const downloadHref = `/api/download/${resource.id}${
    orderCode ? `?orderCode=${orderCode}` : ""
  }`;

  const handleDownload = () => {
    requireAuth(() => {
      if (!owned && resource.price === 0) {
        addToCart(resource, true);
      }
      window.location.href = downloadHref;
    }, "Đăng nhập bằng Google hoặc Email để tải tệp gốc.");
  };

  const handleBuyNow = () => {
    requireAuth(() => {
      if (resource.price === 0) {
        addToCart(resource, true);
        window.location.href = downloadHref;
        return;
      }
      if (!inCart) {
        addToCart(resource, true);
      }
      router.push("/thanh-toan");
    }, "Đăng nhập bằng Google hoặc Email để mua học liệu.");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 pb-28 sm:px-6 lg:px-8 lg:pb-16">
      {/* Breadcrumb */}
      <nav
        aria-label="Đường dẫn"
        className="mb-6 flex items-center gap-1.5 text-xs font-medium text-slate-500"
      >
        <Link href="/" className="hover:text-blue-600">
          Khám phá
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
        <Link
          href={resource.level === "thpt" ? "/thpt" : "/dai-hoc"}
          className="hover:text-blue-600"
        >
          {resource.level === "thpt" ? "THPT · KNTT" : "Slide Đại học"}
        </Link>
        {resource.subjectName && (
          <>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
            <span className="font-semibold text-blue-700">
              {resource.subjectName} {resource.grade}
            </span>
          </>
        )}
      </nav>

      {/* Main 12-Col Stage */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Interactive Stage + Concise Highlights */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-3xl bg-white p-4 sm:p-5 shadow-sm ring-1 ring-blue-900/[0.07]">
            <InteractiveDeckPreview resource={resource} />
          </div>

          {resource.isCombo && resource.comboIncludes && (
            <div className="rounded-3xl bg-gradient-to-br from-blue-50 via-white to-sky-50/70 p-6 shadow-xs ring-1 ring-blue-200/80">
              <h2 className="font-display text-base font-bold text-blue-800">
                Bao gồm trong gói Combo
              </h2>
              <ul className="mt-3.5 space-y-2.5 text-sm text-slate-700">
                {resource.comboIncludes.map((line, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-3xl bg-white p-6 sm:p-8 shadow-sm ring-1 ring-blue-900/[0.07] grid grid-cols-1 gap-6 md:grid-cols-12">
            <div className="md:col-span-5">
              <h2 className="font-display text-base font-bold text-slate-900">
                Tổng quan
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                {resource.description}
              </p>
            </div>
            <div className="md:col-span-7 space-y-2.5">
              {resource.highlights.map((h, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 rounded-2xl bg-blue-50/45 p-3.5 text-xs sm:text-sm text-slate-700 ring-1 ring-blue-900/[0.05]"
                >
                  <span className="rounded-md bg-blue-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    0{i + 1}
                  </span>
                  <span>{h}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Modern Blue Glass Purchase Panel */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 space-y-5 rounded-3xl bg-white p-6 sm:p-7 shadow-[0_12px_40px_-12px_rgba(37,99,235,0.16)] ring-1 ring-blue-500/20">
            <div>
              <span className="inline-flex rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-500/15">
                {resource.level === "thpt"
                  ? `${resource.subjectName} ${resource.grade} · KNTT`
                  : resource.styleTag || "Slide Đại học"}
              </span>
              <h1 className="mt-3 font-display text-xl sm:text-2xl font-bold leading-snug text-slate-900">
                {resource.title}
              </h1>
            </div>

            {/* Price */}
            <div className="flex items-baseline gap-3 rounded-2xl bg-blue-50/60 p-4 ring-1 ring-blue-500/10">
              <span
                className={cn(
                  "font-mono text-3xl font-extrabold tabular-nums",
                  resource.price === 0 ? "text-emerald-600" : "text-blue-600"
                )}
              >
                {formatVND(resource.price)}
              </span>
              {resource.originalPrice &&
                resource.originalPrice > resource.price && (
                  <span className="font-mono text-sm text-slate-400 line-through tabular-nums">
                    {formatVND(resource.originalPrice)}
                  </span>
                )}
            </div>

            {/* Actions */}
            <div className="space-y-2.5">
              {owned || resource.price === 0 ? (
                <>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 active:scale-[0.98]"
                  >
                    <Download className="h-4 w-4" />
                    {owned
                      ? "Tải tệp gốc"
                      : user
                      ? "Tải miễn phí"
                      : "Đăng nhập để tải miễn phí"}
                  </button>
                  {user && (
                    <Link
                      href="/thu-vien-cua-toi"
                      className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-100"
                    >
                      Mở Thư viện
                    </Link>
                  )}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleBuyNow}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/25 transition hover:from-blue-500 hover:to-blue-600 active:scale-[0.98]"
                  >
                    <Zap className="h-4 w-4" />
                    Mua ngay · {formatVND(resource.price)}
                  </button>
                  {inCart ? (
                    <button
                      type="button"
                      onClick={() => setCartOpen(true)}
                      className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 ring-1 ring-blue-200"
                    >
                      <Check className="h-4 w-4" />
                      Đã thêm · Xem giỏ
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => addToCart(resource)}
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-blue-50 hover:text-blue-700 hover:ring-blue-200 active:scale-[0.98]"
                    >
                      <ShoppingBag className="h-4 w-4" />
                      Thêm vào giỏ
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Compact Hairline Spec Table */}
            <dl className="divide-y divide-slate-100 border-t border-slate-100 text-xs">
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Định dạng</dt>
                <dd className="font-mono font-bold text-blue-700">
                  {resource.formats.join(" · ")}
                </dd>
              </div>
              {resource.slideCount && (
                <div className="flex justify-between py-2.5">
                  <dt className="text-slate-500">Số slide</dt>
                  <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                    {resource.slideCount}
                  </dd>
                </div>
              )}
              {resource.pageCount && (
                <div className="flex justify-between py-2.5">
                  <dt className="text-slate-500">Số trang</dt>
                  <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                    {resource.pageCount}
                  </dd>
                </div>
              )}
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Tỷ lệ · Dung lượng</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  {resource.aspectRatio || "16:9"} · {resource.fileSize}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Tương thích</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {resource.software.join(", ")}
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-16 space-y-6">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Gợi ý cùng phân khu
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <ResourceCard key={r.id} resource={r} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-blue-100 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <span className="font-mono text-lg font-extrabold text-blue-600 tabular-nums">
            {formatVND(resource.price)}
          </span>
          {owned || resource.price === 0 ? (
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white"
            >
              <Download className="h-4 w-4" />
              Tải ngay
            </button>
          ) : (
            <button
              type="button"
              onClick={handleBuyNow}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/25"
            >
              <Zap className="h-4 w-4" />
              Mua ngay
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
