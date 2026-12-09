"use client";

import React, { useMemo, useState } from "react";
import { ArrowDownWideNarrow, BookMarked, Search } from "lucide-react";
import type { ResourceItem, ThptSubject } from "@/types/library";
import { ResourceCard } from "./ResourceCard";
import { CatalogTopNav } from "./CatalogTopNav";
import { cn, normalizeVietnamese, slugifyVietnamese } from "@/lib/utils";

interface ThptCatalogClientProps {
  subjects: ThptSubject[];
  resources: ResourceItem[];
  initialSubjectSlug?: string;
}

export function ThptCatalogClient({
  subjects,
  resources,
  initialSubjectSlug,
}: ThptCatalogClientProps) {
  const thptResources = useMemo(
    () => resources.filter((r) => r.level === "thpt"),
    [resources]
  );

  const initialSubjectName = useMemo(() => {
    if (!initialSubjectSlug) return "all";
    const fromRes = thptResources.find(
      (r) =>
        r.subjectName &&
        slugifyVietnamese(r.subjectName) === initialSubjectSlug
    );
    if (fromRes?.subjectName) return fromRes.subjectName.trim();
    const fromSub = subjects.find((s) => s.slug === initialSubjectSlug);
    return fromSub?.name || "all";
  }, [initialSubjectSlug, thptResources, subjects]);

  const [grade, setGrade] = useState<number | "all">("all");
  const [selectedSubject, setSelectedSubject] =
    useState<string>(initialSubjectName);
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<
    "popular" | "newest" | "price-asc" | "price-desc"
  >("popular");

  const subjectNames = useMemo(() => {
    const pool =
      grade === "all"
        ? thptResources
        : thptResources.filter((r) => r.grade === grade);
    const set = new Set<string>();
    pool.forEach((r) => {
      if (r.subjectName) set.add(r.subjectName.trim());
    });
    if (set.size === 0 && thptResources.length === 0) {
      subjects.forEach((s) => {
        if (s.name) set.add(s.name.trim());
      });
    }
    return Array.from(set);
  }, [thptResources, grade, subjects]);

  const filtered = useMemo(() => {
    const q = normalizeVietnamese(query);
    const list = thptResources.filter((r) => {
      if (grade !== "all" && r.grade !== grade) return false;
      if (
        selectedSubject !== "all" &&
        normalizeVietnamese(r.subjectName || "") !==
          normalizeVietnamese(selectedSubject)
      ) {
        return false;
      }
      if (!q) return true;
      const hay = normalizeVietnamese(
        `${r.title} ${r.subjectName || ""} ${r.tags.join(" ")}`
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
  }, [thptResources, grade, selectedSubject, query, sortBy]);

  return (
    <div>
      {/* Luminous Blue Mesh Header */}
      <div className="relative overflow-hidden border-b border-blue-100/80 bg-blue-aurora">
        <div className="pointer-events-none absolute inset-0 bg-modern-blue-grid" />
        <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <CatalogTopNav active="thpt" />
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-500/20">
                <BookMarked className="h-3.5 w-3.5" />
                Khối Lớp 10 · 11 · 12
              </span>
              <h1 className="mt-2.5 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                Kho Học liệu <span className="text-blue-600">THPT</span>
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-500" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm học liệu THPT..."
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

      {/* Direct Grade + Subject Pills & Gallery */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div className="space-y-3">
          {/* Row 1: Khối lớp */}
          <div className="flex flex-wrap items-center gap-2">
            {([
              { value: "all", label: `Tất cả lớp (${thptResources.length})` },
              { value: 10, label: "Lớp 10" },
              { value: 11, label: "Lớp 11" },
              { value: 12, label: "Lớp 12" },
            ] as const).map((g) => (
              <button
                key={String(g.value)}
                type="button"
                onClick={() => {
                  setGrade(g.value);
                  setSelectedSubject("all");
                }}
                className={cn(
                  "min-h-[38px] shrink-0 whitespace-nowrap rounded-xl px-4 py-1.5 text-xs font-semibold transition-all",
                  grade === g.value
                    ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                    : "bg-white text-slate-600 ring-1 ring-blue-900/[0.08] hover:bg-blue-50 hover:text-blue-700"
                )}
              >
                {g.label}
              </button>
            ))}
          </div>

          {/* Row 2: Môn học (bấm vào môn hiện slide ngay) */}
          {subjectNames.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedSubject("all")}
                className={cn(
                  "min-h-[38px] shrink-0 whitespace-nowrap rounded-xl px-4 py-1.5 text-xs font-semibold transition-all",
                  selectedSubject === "all"
                    ? "bg-slate-900 text-white shadow-xs"
                    : "bg-white text-slate-600 ring-1 ring-blue-900/[0.08] hover:bg-blue-50 hover:text-blue-700"
                )}
              >
                Tất cả môn
              </button>
              {subjectNames.map((subName) => (
                <button
                  key={subName}
                  type="button"
                  onClick={() => setSelectedSubject(subName)}
                  className={cn(
                    "min-h-[38px] shrink-0 whitespace-nowrap rounded-xl px-4 py-1.5 text-xs font-semibold transition-all",
                    selectedSubject === subName
                      ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                      : "bg-white text-slate-600 ring-1 ring-blue-900/[0.08] hover:bg-blue-50 hover:text-blue-700"
                  )}
                >
                  {subName}
                </button>
              ))}
            </div>
          )}
        </div>

        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((r) => (
              <ResourceCard key={r.id} resource={r} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-blue-200 bg-white py-16 text-center">
            <p className="text-sm font-semibold text-slate-600">
              Chưa có học liệu phù hợp
            </p>
            <button
              type="button"
              onClick={() => {
                setGrade("all");
                setSelectedSubject("all");
                setQuery("");
              }}
              className="mt-3 min-h-[40px] rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Đặt lại bộ lọc
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
