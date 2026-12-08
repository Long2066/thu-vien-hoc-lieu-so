"use client";

import React, { useMemo, useState } from "react";
import {
  BookMarked,
  ChevronDown,
  ChevronRight,
  FolderTree,
  LayoutGrid,
  Search,
} from "lucide-react";
import type { ResourceItem, ResourceKind, ThptSubject } from "@/types/library";
import { ResourceCard } from "./ResourceCard";
import { cn, normalizeVietnamese, RESOURCE_KIND_LABELS } from "@/lib/utils";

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
  const initialSubject =
    subjects.find((s) => s.slug === initialSubjectSlug)?.id || "all";

  const [viewMode, setViewMode] = useState<"grid" | "tree">("grid");
  const [grade, setGrade] = useState<number | "all">("all");
  const [subjectId, setSubjectId] = useState<string>(initialSubject);
  const [kind, setKind] = useState<ResourceKind | "all" | "free">("all");
  const [query, setQuery] = useState("");

  const [treeSubjectId, setTreeSubjectId] = useState<string>(
    initialSubject !== "all" ? initialSubject : subjects[0]?.id || ""
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});

  const thptResources = useMemo(
    () => resources.filter((r) => r.level === "thpt"),
    [resources]
  );

  const filteredGrid = useMemo(() => {
    const q = normalizeVietnamese(query);
    return thptResources.filter((r) => {
      if (grade !== "all" && r.grade !== grade) return false;
      if (subjectId !== "all" && r.subjectId !== subjectId) return false;
      if (kind === "free" && r.price > 0) return false;
      if (kind !== "all" && kind !== "free" && r.kind !== kind) return false;
      if (!q) return true;
      const hay = normalizeVietnamese(
        `${r.title} ${r.subjectName || ""} ${r.chapterName || ""} ${r.lessonName || ""} ${r.tags.join(" ")}`
      );
      return hay.includes(q);
    });
  }, [thptResources, grade, subjectId, kind, query]);

  const activeTreeSubject = useMemo(
    () => subjects.find((s) => s.id === treeSubjectId) || subjects[0],
    [subjects, treeSubjectId]
  );

  const treeFilteredResources = useMemo(() => {
    if (!activeTreeSubject) return [];
    return thptResources.filter((r) => {
      if (r.subjectId !== activeTreeSubject.id) return false;
      if (grade !== "all" && r.grade !== grade) return false;
      if (selectedLessonId && r.lessonId !== selectedLessonId) return false;
      return true;
    });
  }, [thptResources, activeTreeSubject, grade, selectedLessonId]);

  const toggleChapter = (id: string) => {
    setExpandedChapters((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));
  };

  return (
    <div>
      {/* Modern Blue Mesh Top Header */}
      <div className="relative overflow-hidden border-b border-blue-100/80 bg-blue-aurora">
        <div className="pointer-events-none absolute inset-0 bg-modern-blue-grid" />
        <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-500/20">
                <BookMarked className="h-3.5 w-3.5" />
                Bộ sách Kết nối tri thức
              </span>
              <h1 className="mt-2.5 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                Kho Học liệu <span className="text-blue-600">THPT</span>
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {viewMode === "grid" && (
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-500" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Tìm tên bài học..."
                    className="min-h-[42px] w-full rounded-xl bg-white/90 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs ring-1 ring-blue-500/15 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              )}

              <div className="inline-flex rounded-xl bg-white/90 p-1 shadow-xs ring-1 ring-blue-500/15">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={cn(
                    "inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition",
                    viewMode === "grid"
                      ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                      : "text-slate-600 hover:text-blue-600"
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Lưới
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("tree")}
                  className={cn(
                    "inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition",
                    viewMode === "tree"
                      ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                      : "text-slate-600 hover:text-blue-600"
                  )}
                >
                  <FolderTree className="h-3.5 w-3.5" />
                  Cây bài học
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Grade & Kind Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {([
              { value: "all", label: "Tất cả lớp" },
              { value: 10, label: "Lớp 10" },
              { value: 11, label: "Lớp 11" },
              { value: 12, label: "Lớp 12" },
            ] as const).map((g) => (
              <button
                key={String(g.value)}
                type="button"
                onClick={() => {
                  setGrade(g.value);
                  setSelectedLessonId(null);
                }}
                className={cn(
                  "min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-semibold transition",
                  grade === g.value
                    ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                    : "bg-white text-slate-600 ring-1 ring-blue-900/[0.08] hover:bg-blue-50 hover:text-blue-700"
                )}
              >
                {g.label}
              </button>
            ))}
          </div>

          {viewMode === "grid" && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { k: "all", label: "Tất cả loại" },
                  { k: "slide", label: RESOURCE_KIND_LABELS.slide },
                  { k: "giao-an", label: RESOURCE_KIND_LABELS["giao-an"] },
                  { k: "combo", label: "Combo" },
                  { k: "free", label: "Miễn phí" },
                ] as const
              ).map((item) => (
                <button
                  key={item.k}
                  type="button"
                  onClick={() => setKind(item.k)}
                  className={cn(
                    "min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition",
                    kind === item.k
                      ? "bg-blue-100 text-blue-700 ring-1 ring-blue-500/20"
                      : "bg-white text-slate-600 ring-1 ring-blue-900/[0.06] hover:bg-blue-50"
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* VIEW MODE 1: GRID */}
        {viewMode === "grid" ? (
          <div className="mt-6 space-y-7">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setSubjectId("all")}
                className={cn(
                  "min-h-[38px] shrink-0 rounded-xl px-4 py-1.5 text-xs font-semibold transition",
                  subjectId === "all"
                    ? "bg-slate-900 text-white shadow-xs"
                    : "bg-white text-slate-600 ring-1 ring-blue-900/[0.08] hover:border-blue-300 hover:text-blue-600"
                )}
              >
                Tất cả môn
              </button>
              {subjects.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSubjectId(sub.id)}
                  className={cn(
                    "min-h-[38px] shrink-0 rounded-xl px-4 py-1.5 text-xs font-semibold transition",
                    subjectId === sub.id
                      ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                      : "bg-white text-slate-600 ring-1 ring-blue-900/[0.08] hover:bg-blue-50 hover:text-blue-700"
                  )}
                >
                  {sub.name}
                </button>
              ))}
            </div>

            {filteredGrid.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredGrid.map((r) => (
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
                    setSubjectId("all");
                    setKind("all");
                    setQuery("");
                  }}
                  className="mt-3 min-h-[40px] rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Đặt lại bộ lọc
                </button>
              </div>
            )}
          </div>
        ) : (
          /* VIEW MODE 2: TREE EXPLORER */
          <div className="mt-7 grid grid-cols-1 gap-7 lg:grid-cols-12">
            <aside className="lg:col-span-4 space-y-4">
              <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-blue-900/[0.07] space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {subjects.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => {
                        setTreeSubjectId(sub.id);
                        setSelectedLessonId(null);
                      }}
                      className={cn(
                        "min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition",
                        activeTreeSubject?.id === sub.id
                          ? "bg-blue-600 text-white shadow-sm shadow-blue-600/20"
                          : "bg-blue-50/60 text-slate-700 hover:bg-blue-100/70"
                      )}
                    >
                      {sub.name}
                    </button>
                  ))}
                </div>

                {activeTreeSubject && (
                  <div className="space-y-2.5 border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-blue-700">
                        {activeTreeSubject.name} · KNTT
                      </span>
                      {selectedLessonId && (
                        <button
                          type="button"
                          onClick={() => setSelectedLessonId(null)}
                          className="font-semibold text-blue-600 hover:underline"
                        >
                          Tất cả bài
                        </button>
                      )}
                    </div>

                    {activeTreeSubject.chapters
                      .filter((ch) => grade === "all" || ch.grade === grade)
                      .map((ch) => {
                        const isOpen = expandedChapters[ch.id] ?? true;
                        return (
                          <div
                            key={ch.id}
                            className="rounded-2xl bg-blue-50/40 p-3 ring-1 ring-blue-900/[0.05]"
                          >
                            <button
                              type="button"
                              onClick={() => toggleChapter(ch.id)}
                              className="flex w-full items-start justify-between gap-2 text-left text-xs font-bold text-slate-800"
                            >
                              <span>
                                <span className="mr-1.5 rounded-md bg-blue-600 px-1.5 py-0.5 font-mono text-[10px] text-white">
                                  L{ch.grade}
                                </span>
                                {ch.name}
                              </span>
                              {isOpen ? (
                                <ChevronDown className="h-4 w-4 shrink-0 text-blue-500" />
                              ) : (
                                <ChevronRight className="h-4 w-4 shrink-0 text-blue-500" />
                              )}
                            </button>

                            {isOpen && (
                              <div className="mt-2.5 space-y-1">
                                {ch.lessons.map((les) => {
                                  const count = thptResources.filter(
                                    (r) => r.lessonId === les.id
                                  ).length;
                                  const active = selectedLessonId === les.id;
                                  return (
                                    <button
                                      key={les.id}
                                      type="button"
                                      onClick={() =>
                                        setSelectedLessonId(
                                          active ? null : les.id
                                        )
                                      }
                                      className={cn(
                                        "flex w-full min-h-[38px] items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-xs transition",
                                        active
                                          ? "bg-blue-600 font-semibold text-white shadow-xs"
                                          : "bg-white/80 text-slate-600 hover:bg-white hover:text-blue-700"
                                      )}
                                    >
                                      <span className="truncate">
                                        {les.code ? `${les.code}. ` : ""}
                                        {les.name}
                                      </span>
                                      <span
                                        className={cn(
                                          "shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold",
                                          active
                                            ? "bg-white/20 text-white"
                                            : count > 0
                                            ? "bg-blue-100 text-blue-700"
                                            : "bg-slate-100 text-slate-400"
                                        )}
                                      >
                                        {count}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            </aside>

            <div className="lg:col-span-8">
              {treeFilteredResources.length > 0 ? (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  {treeFilteredResources.map((r) => (
                    <ResourceCard key={r.id} resource={r} />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-blue-200 bg-white py-16 text-center">
                  <p className="text-sm font-semibold text-slate-600">
                    Bài học này đang được cập nhật
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedLessonId(null)}
                    className="mt-3 min-h-[40px] rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white"
                  >
                    Xem cả môn {activeTreeSubject?.name}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
