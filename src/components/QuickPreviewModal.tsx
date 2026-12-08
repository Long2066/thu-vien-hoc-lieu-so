"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, ShoppingBag, X } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { InteractiveDeckPreview } from "./InteractiveDeckPreview";
import { formatVND } from "@/lib/utils";

export function QuickPreviewModal() {
  const { previewItem, closeQuickPreview, addToCart, isOwned } = useLibrary();

  if (!previewItem) return null;

  const owned = isOwned(previewItem.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-fade-slide">
      <div
        className="fixed inset-0"
        onClick={closeQuickPreview}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={previewItem.title}
        className="relative z-10 flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-blue-900/10"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <h3 className="truncate font-display text-base font-bold text-slate-900">
            {previewItem.title}
          </h3>
          <button
            type="button"
            onClick={closeQuickPreview}
            aria-label="Đóng"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 sm:p-6">
          <InteractiveDeckPreview resource={previewItem} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-blue-50/40 px-6 py-4">
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono text-xl font-bold text-blue-600 tabular-nums">
              {formatVND(previewItem.price)}
            </span>
            {previewItem.originalPrice &&
              previewItem.originalPrice > previewItem.price && (
                <span className="font-mono text-sm text-slate-400 line-through tabular-nums">
                  {formatVND(previewItem.originalPrice)}
                </span>
              )}
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href={`/hoc-lieu/${previewItem.slug}`}
              onClick={closeQuickPreview}
              className="inline-flex min-h-[42px] items-center gap-1 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50"
            >
              Chi tiết
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            {!owned && (
              <button
                type="button"
                onClick={() => {
                  addToCart(previewItem);
                  closeQuickPreview();
                }}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-5 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/25 transition hover:from-blue-500 hover:to-blue-600 active:scale-[0.98]"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                {previewItem.price === 0 ? "Tải miễn phí" : "Thêm vào giỏ"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
