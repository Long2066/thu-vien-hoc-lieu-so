"use client";

import React from "react";
import Link from "next/link";
import { Check, Download, Eye, Plus } from "lucide-react";
import type { ResourceItem } from "@/types/library";
import { SlideVisual } from "./SlideVisual";
import { useLibrary } from "@/context/LibraryContext";
import { cn, formatVND } from "@/lib/utils";

interface ResourceCardProps {
  resource: ResourceItem;
}

export function ResourceCard({ resource }: ResourceCardProps) {
  const { addToCart, isInCart, isOwned, openQuickPreview, setCartOpen } =
    useLibrary();

  const owned = isOwned(resource.id);
  const inCart = isInCart(resource.id);
  const coverFrame = resource.previewSlides[0] || {
    id: "fallback",
    imageUrl: resource.coverImage,
    layout: "cover" as const,
    theme: resource.coverTheme,
    title: resource.title,
  };

  const categoryTag =
    resource.level === "thpt"
      ? `${resource.subjectName || "THPT"} ${resource.grade} · KNTT`
      : resource.styleTag && resource.styleTag !== "Miễn phí"
      ? resource.styleTag
      : "Slide Đại học";

  const specTag = `${
    resource.slideCount ? `${resource.slideCount} slides · ` : ""
  }${resource.formats[0] || "PPTX"}`;

  return (
    <article className="group flex flex-col rounded-3xl bg-white p-2.5 shadow-[0_4px_24px_-6px_rgba(15,23,42,0.06)] ring-1 ring-blue-900/[0.07] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_22px_45px_-12px_rgba(37,99,235,0.22)] hover:ring-blue-500/35">
      {/* 16:9 Modern Slide Frame */}
      <div className="relative overflow-hidden rounded-2xl bg-blue-50 ring-1 ring-slate-900/5">
        <Link href={`/hoc-lieu/${resource.slug}`} className="block">
          <div className="transition-transform duration-500 ease-out group-hover:scale-[1.03]">
            <SlideVisual frame={coverFrame} compact />
          </div>
        </Link>

        {/* Hover Quick Preview Glass Pill */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-end transition-all duration-200 sm:opacity-0 sm:translate-y-1 sm:group-hover:opacity-100 sm:group-hover:translate-y-0">
          <button
            type="button"
            onClick={() => openQuickPreview(resource)}
            className="pointer-events-auto inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-white/95 px-3 py-1.5 text-xs font-semibold text-blue-700 shadow-md ring-1 ring-blue-900/10 backdrop-blur-md transition hover:bg-white"
          >
            <Eye className="h-3.5 w-3.5" />
            Xem trước
          </button>
        </div>
      </div>

      {/* Crisp Bento Footer — Zero Verbose Paragraph */}
      <div className="flex flex-1 flex-col justify-between px-2.5 pt-3.5 pb-2">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-lg bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-500/10 truncate">
              {categoryTag}
            </span>
            <span className="shrink-0 font-mono text-[11px] font-medium text-slate-400">
              {specTag}
            </span>
          </div>

          <Link
            href={`/hoc-lieu/${resource.slug}`}
            className="mt-2.5 block font-display text-[15.5px] font-bold leading-snug text-slate-900 transition-colors group-hover:text-blue-600 line-clamp-2"
          >
            {resource.title}
          </Link>
        </div>

        {/* Price + Tactile Blue Action */}
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex items-baseline gap-2">
            <span
              className={cn(
                "font-mono text-base font-bold tabular-nums",
                resource.price === 0 ? "text-emerald-600" : "text-blue-600"
              )}
            >
              {formatVND(resource.price)}
            </span>
            {resource.originalPrice &&
              resource.originalPrice > resource.price && (
                <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                  {formatVND(resource.originalPrice)}
                </span>
              )}
          </div>

          {owned ? (
            <Link
              href="/thu-vien-cua-toi"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 transition hover:bg-emerald-100"
            >
              <Check className="h-3.5 w-3.5" />
              Đã mở
            </Link>
          ) : inCart ? (
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm shadow-blue-600/25 transition hover:bg-blue-700"
            >
              <Check className="h-3.5 w-3.5" />
              Trong giỏ
            </button>
          ) : resource.price === 0 ? (
            <button
              type="button"
              onClick={() => addToCart(resource)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 transition-all group-hover:bg-emerald-600 group-hover:text-white group-hover:ring-emerald-600 active:scale-95"
            >
              <Download className="h-3.5 w-3.5" />
              Tải về
            </button>
          ) : (
            <button
              type="button"
              onClick={() => addToCart(resource)}
              aria-label="Thêm vào giỏ"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-600 ring-1 ring-blue-500/15 transition-all group-hover:bg-gradient-to-r group-hover:from-blue-600 group-hover:to-sky-500 group-hover:text-white group-hover:shadow-md group-hover:shadow-blue-500/25 active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
              Chọn
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
