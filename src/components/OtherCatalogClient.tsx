"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownWideNarrow, Layers, Search } from "lucide-react";
import type { ResourceItem } from "@/types/library";
import { ResourceCard } from "./ResourceCard";
import { CatalogTopNav } from "./CatalogTopNav";
import { cn, normalizeVietnamese } from "@/lib/utils";

interface OtherCatalogClientProps {
  resources: ResourceItem[];
}

export function OtherCatalogClient({ resources }: OtherCatalogClientProps) {
  const [query, setQuery] = useState("");
  const [activeGroup, setActiveGroup] = useState<string>("all");
  const [sortBy, setSortBy] = useState<
    "popular" | "newest" | "price-asc" | "price-desc"
  >("popular");

  const otherResources = useMemo(
    () => resources.filter((r) => r.level === "khac"),
    [resources]
  );

  const groupTags = useMemo(() => {
    const set = new Set<string>();
    otherResources.forEach((r) => {
      if (r.styleTag) set.add(r.styleTag.trim());
    });
    return Array.from(set);
  }, [otherResources]);

  const filtered = useMemo(() => {
    const q = normalizeVietnamese(query);
    const list = otherResources.filter((r) => {
      if (
        activeGroup !== "all" &&
        normalizeVietnamese(r.styleTag || "") !==
          normalizeVietnamese(activeGroup)
      ) {
        return false;
      }
      if (!q) return true;
      const hay = normalizeVietnamese(
        `${r.title} ${r.styleTag || ""} ${r.tags.join(" ")}`
      );
      return hay.includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === "popular") return b.downloads - a.downloads;
      if (sortBy === "newest")
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      if (sortBy === "price-asc") return a.price - b.price;
      return b.price - a.price;
    });
  }, [otherResources, query, activeGroup, sortBy]);

  return (
    <div>
      {/* Luminous Blue Mesh Header */}
      <div className="relative overflow-hidden border-b border-blue-100/80 bg-blue-aurora">
        <div className="pointer-events-none absolute inset-0 bg-modern-blue-grid" />
        <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <CatalogTopNav active="khac" />
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-500/20">
                <Layers className="h-3.5 w-3.5" />
                PPTX · Tài liệu · Đa chủ đề
              </span>
              <h1 className="mt-2.5 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                Kho Slide &amp; Nội dung <span className="text-blue-600">Khác</span>
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-500" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm slide, tài liệu khác..."
                  className="min-h-[42px] w-full rounded-xl bg-white/90 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs ring-1 ring-blue-500/15 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
                <ArrowDownWideNarrow className="h-4 w-4 shrink-0 text-blue-500" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  aria-label="Sắp xếp học liệu"
                  className="min-h-[42px] shrink-0 whitespace-nowrap rounded-xl bg-white/90 px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs ring-1 ring-blue-500/15 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="popular">Phổ biến</option>
                  <option value="newest">Mới nhất</option>
                  <option value="price-asc">Giá tăng dần</option>
                  <option value="price-desc">Giá giảm dần</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Group Pills + Bento Gallery */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveGroup("all")}
            className={cn(
              "min-h-[38px] shrink-0 whitespace-nowrap rounded-xl px-4 py-1.5 text-xs font-semibold transition-all",
              activeGroup === "all"
                ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                : "bg-white text-slate-600 ring-1 ring-blue-900/[0.08] hover:bg-blue-50 hover:text-blue-700"
            )}
          >
            Tất cả ({otherResources.length})
          </button>
          {groupTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveGroup(tag)}
              className={cn(
                "min-h-[38px] shrink-0 whitespace-nowrap rounded-xl px-4 py-1.5 text-xs font-semibold transition-all",
                activeGroup === tag
                  ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                  : "bg-white text-slate-600 ring-1 ring-blue-900/[0.08] hover:bg-blue-50 hover:text-blue-700"
              )}
            >
              {tag}
            </button>
          ))}
        </div>

        {filtered.length > 0 ? (
          <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => (
              <ResourceCard key={item.id} resource={item} />
            ))}
          </div>
        ) : (
          <div className="mt-8 flex flex-col items-center justify-center rounded-3xl border border-dashed border-blue-200 bg-white px-6 py-16 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-500/15">
              <Layers className="h-6 w-6" />
            </div>
            <p className="text-base font-semibold text-slate-800">
              {otherResources.length === 0
                ? "Chưa có học liệu nào trong mục Khác"
                : "Không tìm thấy nội dung phù hợp"}
            </p>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              {otherResources.length === 0
                ? "Các mẫu PPTX đa năng, Pitch Deck và tài liệu tổng hợp mới sẽ sớm được cập nhật tại đây."
                : "Hãy thử đổi từ khóa tìm kiếm hoặc chọn nhóm nội dung khác."}
            </p>
            {otherResources.length === 0 ? (
              <Link
                href="/"
                className="mt-5 inline-flex min-h-[42px] items-center justify-center rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-sm shadow-blue-600/25 transition hover:bg-blue-700 active:scale-[0.98]"
              >
                Xem tất cả học liệu
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setActiveGroup("all");
                }}
                className="mt-5 inline-flex min-h-[42px] items-center justify-center rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-sm shadow-blue-600/25 transition hover:bg-blue-700 active:scale-[0.98]"
              >
                Đặt lại bộ lọc
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
