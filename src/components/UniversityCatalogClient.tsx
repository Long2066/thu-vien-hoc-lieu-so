"use client";

import React, { useMemo, useState } from "react";
import { ArrowDownWideNarrow, GraduationCap, Search } from "lucide-react";
import type { ResourceItem } from "@/types/library";
import { ResourceCard } from "./ResourceCard";
import { CatalogTopNav } from "./CatalogTopNav";
import { cn, normalizeVietnamese } from "@/lib/utils";

interface UniversityCatalogClientProps {
  resources: ResourceItem[];
}

export function UniversityCatalogClient({
  resources,
}: UniversityCatalogClientProps) {
  const [query, setQuery] = useState("");
  const [activeStyle, setActiveStyle] = useState<string>("all");
  const [sortBy, setSortBy] = useState<
    "popular" | "newest" | "price-asc" | "price-desc"
  >("popular");

  const uniResources = useMemo(
    () => resources.filter((r) => r.level === "dai-hoc"),
    [resources]
  );

  const styleTags = useMemo(() => {
    const set = new Set<string>();
    uniResources.forEach((r) => {
      if (r.styleTag) set.add(r.styleTag);
    });
    return Array.from(set);
  }, [uniResources]);

  const filtered = useMemo(() => {
    const q = normalizeVietnamese(query);
    const list = uniResources.filter((r) => {
      if (activeStyle !== "all" && r.styleTag !== activeStyle) return false;
      if (!q) return true;
      const hay = normalizeVietnamese(
        `${r.title} ${r.styleTag || ""} ${r.tags.join(" ")}`
      );
      return hay.includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === "popular") return b.downloads - a.downloads;
      if (sortBy === "newest")
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (sortBy === "price-asc") return a.price - b.price;
      return b.price - a.price;
    });
  }, [uniResources, query, activeStyle, sortBy]);

  return (
    <div>
      {/* Luminous Blue Mesh Header — Sleek, Modern, Concise */}
      <div className="relative overflow-hidden border-b border-blue-100/80 bg-blue-aurora">
        <div className="pointer-events-none absolute inset-0 bg-modern-blue-grid" />
        <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <CatalogTopNav active="dai-hoc" />
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-500/20">
                <GraduationCap className="h-3.5 w-3.5" />
                Trưng bày trực tiếp 16:9
              </span>
              <h1 className="mt-2.5 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                Kho Slide <span className="text-blue-600">Đại học</span>
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-500" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm mẫu slide..."
                  className="min-h-[42px] w-full rounded-xl bg-white/90 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs ring-1 ring-blue-500/15 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
                <ArrowDownWideNarrow className="h-4 w-4 shrink-0 text-blue-500" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  aria-label="Sắp xếp slide"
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

      {/* Filter Pills + Direct Slide Gallery */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveStyle("all")}
            className={cn(
              "min-h-[38px] shrink-0 whitespace-nowrap rounded-xl px-4 py-1.5 text-xs font-semibold transition-all",
              activeStyle === "all"
                ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                : "bg-white text-slate-600 ring-1 ring-blue-900/[0.08] hover:bg-blue-50 hover:text-blue-700"
            )}
          >
            Tất cả ({uniResources.length})
          </button>
          {styleTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveStyle(tag)}
              className={cn(
                "min-h-[38px] shrink-0 whitespace-nowrap rounded-xl px-4 py-1.5 text-xs font-semibold transition-all",
                activeStyle === tag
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
          <div className="mt-8 flex flex-col items-center justify-center rounded-3xl border border-dashed border-blue-200 bg-white py-16 text-center">
            <p className="text-sm font-semibold text-slate-600">
              Không tìm thấy mẫu slide phù hợp
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveStyle("all");
              }}
              className="mt-3 min-h-[40px] rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white"
            >
              Xem tất cả
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
