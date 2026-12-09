"use client";

import React from "react";
import Link from "next/link";
import { Download, Eye, Heart, Images } from "lucide-react";
import type { ResourceItem } from "@/types/library";
import { SlideVisual } from "./SlideVisual";
import { useLibrary } from "@/context/LibraryContext";
import { cn, formatVND } from "@/lib/utils";

interface ResourceCardProps {
  resource: ResourceItem;
}

export function ResourceCard({ resource }: ResourceCardProps) {
  const { isSaved, toggleSaved, openQuickPreview, requestDownload } =
    useLibrary();

  const saved = isSaved(resource.id);
  const imageSlideCount = (resource.previewSlides || []).filter((s) =>
    Boolean(s.imageUrl)
  ).length;
  const coverFrame = resource.previewSlides[0] || {
    id: "fallback",
    imageUrl: resource.coverImage,
    layout: "cover" as const,
    theme: resource.coverTheme,
    title: resource.title,
  };

  const categoryTag =
    resource.level === "thpt"
      ? `${resource.subjectName || "THPT"}${
          resource.grade ? ` · Lớp ${resource.grade}` : ""
        }`
      : resource.styleTag && resource.styleTag !== "Miễn phí"
        ? resource.styleTag
        : resource.level === "khac"
          ? "Tài liệu khác"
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

        {/* Top-Left Multi-Image Counter */}
        {imageSlideCount > 1 && (
          <span className="pointer-events-none absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-slate-900/65 px-2 py-1 font-mono text-[10px] font-semibold text-white backdrop-blur-md tabular-nums">
            <Images className="h-3 w-3" />
            {imageSlideCount} ảnh
          </span>
        )}

        {/* Top-Right Subtle Favorite Heart */}
        <button
          type="button"
          onClick={() => toggleSaved(resource.id, resource.title)}
          aria-label={saved ? "Bỏ lưu yêu thích" : "Lưu vào yêu thích"}
          className={cn(
            "absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-xl backdrop-blur-md shadow-sm ring-1 transition-all active:scale-90",
            saved
              ? "bg-rose-500 text-white ring-rose-500/30 opacity-100"
              : "bg-white/90 text-slate-600 ring-slate-900/10 hover:bg-white hover:text-rose-500 sm:opacity-0 sm:group-hover:opacity-100"
          )}
        >
          <Heart className={cn("h-4 w-4", saved && "fill-current")} />
        </button>

        {/* Hover Quick Preview Glass Pill */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-end transition-all duration-200 sm:opacity-0 sm:translate-y-1 sm:group-hover:opacity-100 sm:group-hover:translate-y-0">
          <button
            type="button"
            onClick={() => openQuickPreview(resource)}
            className="pointer-events-auto inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-white/95 px-3 py-1.5 text-xs font-semibold text-blue-700 shadow-md ring-1 ring-blue-900/10 backdrop-blur-md transition hover:bg-white"
          >
            <Eye className="h-3.5 w-3.5" />
            {imageSlideCount > 1
              ? `Xem trước · ${resource.previewSlides.length}`
              : "Xem trước"}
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
        <div className="mt-4 flex items-start justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex items-baseline gap-2 pt-2">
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

          <div className="flex shrink-0 flex-col items-end gap-1">
            {resource.price === 0 ? (
              <button
                type="button"
                onClick={() => requestDownload(resource)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 transition-all group-hover:bg-emerald-600 group-hover:text-white group-hover:ring-emerald-600 active:scale-95"
              >
                <Download className="h-3.5 w-3.5" />
                Tải về
              </button>
            ) : (
              <button
                type="button"
                onClick={() => requestDownload(resource)}
                aria-label="Tải xuống học liệu"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-600 ring-1 ring-blue-500/15 transition-all group-hover:bg-gradient-to-r group-hover:from-blue-600 group-hover:to-sky-500 group-hover:text-white group-hover:shadow-md group-hover:shadow-blue-500/25 active:scale-95"
              >
                <Download className="h-3.5 w-3.5" />
                Tải về
              </button>
            )}
            <span className="pr-0.5 text-right font-mono text-[11px] font-medium text-slate-500 tabular-nums">
              {(resource.downloads || 0).toLocaleString("vi-VN")} lượt tải
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
