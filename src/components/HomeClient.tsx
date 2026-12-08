"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookMarked,
  Eye,
  GraduationCap,
  Layers,
  QrCode,
  Search,
  Send,
} from "lucide-react";
import type { ResourceItem, ThptSubject } from "@/types/library";
import { ResourceCard } from "./ResourceCard";
import { useLibrary } from "@/context/LibraryContext";
import { cn, normalizeVietnamese } from "@/lib/utils";

interface HomeClientProps {
  subjects: ThptSubject[];
  resources: ResourceItem[];
}

export function HomeClient({ subjects, resources }: HomeClientProps) {
  const { pushToast } = useLibrary();
  const thptResources = useMemo(
    () => resources.filter((r) => r.level === "thpt"),
    [resources]
  );
  const uniResources = useMemo(
    () => resources.filter((r) => r.level === "dai-hoc"),
    [resources]
  );

  const [activeMode, setActiveMode] = useState<"thpt" | "dai-hoc">(
    thptResources.length > 0 ? "thpt" : "dai-hoc"
  );
  const [query, setQuery] = useState("");
  const [selectedGrade, setSelectedGrade] = useState<number | "all">("all");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("all");
  const [selectedStyle, setSelectedStyle] = useState<string>("all");

  const [reqTitle, setReqTitle] = useState("");
  const [reqContact, setReqContact] = useState("");
  const [submittingReq, setSubmittingReq] = useState(false);

  const freeResources = useMemo(
    () => resources.filter((r) => r.price === 0),
    [resources]
  );

  const uniStyles = useMemo(() => {
    const set = new Set<string>();
    uniResources.forEach((r) => {
      if (r.styleTag) set.add(r.styleTag);
    });
    return Array.from(set);
  }, [uniResources]);

  const displayedResources = useMemo(() => {
    const pool = activeMode === "thpt" ? thptResources : uniResources;
    const q = normalizeVietnamese(query);
    return pool.filter((r) => {
      if (activeMode === "thpt") {
        if (selectedGrade !== "all" && r.grade !== selectedGrade) return false;
        if (selectedSubjectId !== "all" && r.subjectId !== selectedSubjectId)
          return false;
      } else {
        if (selectedStyle !== "all" && r.styleTag !== selectedStyle) return false;
      }
      if (!q) return true;
      const hay = normalizeVietnamese(
        `${r.title} ${r.subjectName || ""} ${r.lessonName || ""} ${r.styleTag || ""} ${r.tags.join(" ")}`
      );
      return hay.includes(q);
    });
  }, [
    activeMode,
    thptResources,
    uniResources,
    query,
    selectedGrade,
    selectedSubjectId,
    selectedStyle,
  ]);

  async function handleRequestSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reqTitle.trim() || !reqContact.trim()) {
      pushToast({
        title: "Vui lòng nhập tên học liệu và liên hệ",
        variant: "error",
      });
      return;
    }
    setSubmittingReq(true);
    try {
      const res = await fetch("/api/library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          level: activeMode,
          title: reqTitle,
          details: "",
          contact: reqContact,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      setReqTitle("");
      setReqContact("");
      pushToast({
        title: "Đã gửi yêu cầu",
        description: "Chúng tôi sẽ sớm phản hồi.",
        variant: "success",
      });
    } catch {
      pushToast({ title: "Gửi thất bại", variant: "error" });
    } finally {
      setSubmittingReq(false);
    }
  }

  return (
    <div>
      {/* HIGH-MODERN ELECTRIC BLUE AURORA HERO */}
      <section className="relative overflow-hidden border-b border-blue-100/80 bg-blue-aurora">
        <div className="pointer-events-none absolute inset-0 bg-modern-blue-grid" />
        <div className="pointer-events-none absolute -top-28 left-1/2 h-80 w-[680px] -translate-x-1/2 rounded-full bg-gradient-to-r from-blue-500/20 via-sky-400/20 to-indigo-500/20 blur-3xl" />

        <div className="relative mx-auto max-w-5xl px-4 pt-12 pb-12 sm:px-6 sm:pt-16 sm:pb-14 lg:px-8 text-center">
          {/* Modern Glowing Status Pill */}
          <div className="inline-flex items-center gap-2 rounded-full bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-blue-700 shadow-xs ring-1 ring-blue-500/20 backdrop-blur-md">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-600" />
            </span>
            <span>THPT KẾT NỐI TRI THỨC · SLIDE ĐẠI HỌC</span>
          </div>

          <h1 className="mt-5 font-display text-3xl sm:text-5xl lg:text-[54px] font-extrabold leading-[1.1] tracking-tight text-slate-900">
            Kho Slide &amp; Giáo án số{" "}
            <span className="bg-gradient-to-r from-blue-600 via-blue-500 to-sky-500 bg-clip-text text-transparent">
              thế hệ mới.
            </span>
          </h1>

          {/* Floating Glass Command Dock */}
          <div className="mx-auto mt-8 max-w-3xl rounded-2xl bg-white/90 p-2 shadow-[0_20px_50px_-12px_rgba(37,99,235,0.18)] ring-1 ring-blue-500/20 backdrop-blur-xl">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              {/* Electric Blue Segmented Mode Switcher */}
              <div className="grid shrink-0 grid-cols-2 gap-1 rounded-xl bg-blue-50/80 p-1 ring-1 ring-blue-500/10">
                <button
                  type="button"
                  onClick={() => {
                    setActiveMode("thpt");
                    setQuery("");
                  }}
                  className={cn(
                    "inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-bold transition-all",
                    activeMode === "thpt"
                      ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md shadow-blue-600/25"
                      : "text-slate-600 hover:text-blue-700"
                  )}
                >
                  <BookMarked className="h-3.5 w-3.5" />
                  THPT · KNTT
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveMode("dai-hoc");
                    setQuery("");
                  }}
                  className={cn(
                    "inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-bold transition-all",
                    activeMode === "dai-hoc"
                      ? "bg-gradient-to-r from-blue-600 to-sky-500 text-white shadow-md shadow-blue-500/25"
                      : "text-slate-600 hover:text-blue-700"
                  )}
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  Slide Đại học
                </button>
              </div>

              {/* Clean Live Search Input */}
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-500" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    activeMode === "thpt"
                      ? "Tìm bài học KNTT: Toán 12, Vật lý 11, Tràng giang..."
                      : "Tìm nhanh Slide: Khóa luận, NCKH, Bento, Pitch Deck..."
                  }
                  className="min-h-[44px] w-full rounded-xl bg-transparent pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-blue-50/40 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* 3 Ultra-Crisp Glass Feature Chips (No Wordy Paragraphs!) */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 text-xs font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-3.5 py-1.5 ring-1 ring-blue-900/[0.07] backdrop-blur-md">
              <Layers className="h-3.5 w-3.5 text-blue-600" />
              PPTX · DOCX · Canva
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-3.5 py-1.5 ring-1 ring-blue-900/[0.07] backdrop-blur-md">
              <Eye className="h-3.5 w-3.5 text-blue-600" />
              Lật xem trực tiếp
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-3.5 py-1.5 ring-1 ring-blue-900/[0.07] backdrop-blur-md">
              <QrCode className="h-3.5 w-3.5 text-blue-600" />
              VietQR PayOS 3 giây
            </span>
          </div>
        </div>
      </section>

      {/* MODERN GALLERY SECTION */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Clean Dedicated Filter Bar */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {activeMode === "thpt" ? (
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
                  onClick={() => setSelectedGrade(g.value)}
                  className={cn(
                    "min-h-[38px] shrink-0 whitespace-nowrap rounded-xl px-4 py-1.5 text-xs font-semibold transition-all",
                    selectedGrade === g.value
                      ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                      : "bg-white text-slate-600 ring-1 ring-blue-900/[0.08] hover:bg-blue-50 hover:text-blue-700"
                  )}
                >
                  {g.label}
                </button>
              ))}
              <select
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                aria-label="Chọn môn học KNTT"
                className="min-h-[38px] shrink-0 rounded-xl bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-blue-900/[0.08] focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="all">Tất cả môn KNTT</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedStyle("all")}
                className={cn(
                  "min-h-[38px] shrink-0 whitespace-nowrap rounded-xl px-4 py-1.5 text-xs font-semibold transition-all",
                  selectedStyle === "all"
                    ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                    : "bg-white text-slate-600 ring-1 ring-blue-900/[0.08] hover:bg-blue-50 hover:text-blue-700"
                )}
              >
                Tất cả Slide
              </button>
              {uniStyles.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSelectedStyle(st)}
                  className={cn(
                    "min-h-[38px] shrink-0 whitespace-nowrap rounded-xl px-4 py-1.5 text-xs font-semibold transition-all",
                    selectedStyle === st
                      ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                      : "bg-white text-slate-600 ring-1 ring-blue-900/[0.08] hover:bg-blue-50 hover:text-blue-700"
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
          )}

          <Link
            href={activeMode === "thpt" ? "/thpt" : "/dai-hoc"}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 self-start sm:self-auto rounded-xl bg-blue-50 px-4 py-1.5 text-xs font-bold text-blue-700 ring-1 ring-blue-500/15 transition hover:bg-blue-600 hover:text-white"
          >
            {activeMode === "thpt" ? "Cây bài học KNTT" : "Mở toàn kho Đại học"}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* 3-Column Bento-Glass Gallery */}
        {displayedResources.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {displayedResources.map((item) => (
              <ResourceCard key={item.id} resource={item} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-blue-200 bg-white py-16 text-center">
            <p className="text-sm font-semibold text-slate-600">
              Chưa có học liệu khớp bộ lọc
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedGrade("all");
                setSelectedSubjectId("all");
                setSelectedStyle("all");
              }}
              className="mt-3 min-h-[40px] rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-sm shadow-blue-600/25 hover:bg-blue-700"
            >
              Đặt lại bộ lọc
            </button>
          </div>
        )}
      </section>

      {/* FREE COLLECTION — LUMINOUS BLUE GLASS BAND (shown when catalog has both paid & free items) */}
      {freeResources.length > 0 && resources.length > freeResources.length && (
        <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-gradient-to-br from-blue-50 via-white to-sky-50/80 p-6 sm:p-8 shadow-sm ring-1 ring-blue-200/70">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="rounded-lg bg-emerald-500/10 px-2.5 py-1 font-mono text-xs font-bold text-emerald-700 ring-1 ring-emerald-500/20">
                  0Đ
                </span>
                <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                  Học liệu miễn phí
                </h2>
              </div>
              <span className="font-mono text-xs font-semibold text-blue-600">
                {freeResources.length} bộ tải ngay
              </span>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {freeResources.map((item) => (
                <ResourceCard key={item.id} resource={item} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ELECTRIC SAPPHIRE CUSTOM REQUEST BANNER */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0B1D3A] via-[#1D4ED8] to-[#0284C7] p-7 sm:p-10 text-white shadow-xl shadow-blue-900/15">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-sky-300/20 blur-3xl" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                Đặt thiết kế bài giảng hoặc mẫu Slide riêng?
              </h2>
              <p className="mt-1 text-sm text-blue-100/85">
                Gửi tên bài học KNTT hoặc chủ đề thuyết trình của bạn.
              </p>
            </div>
            <form
              onSubmit={handleRequestSubmit}
              className="flex w-full flex-col gap-2.5 sm:flex-row lg:w-auto"
            >
              <input
                type="text"
                value={reqTitle}
                onChange={(e) => setReqTitle(e.target.value)}
                placeholder="Tên bài hoặc chủ đề..."
                className="min-h-[44px] rounded-xl bg-white/15 px-4 text-sm text-white placeholder:text-blue-100/70 ring-1 ring-white/25 backdrop-blur-md focus:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white sm:w-56"
              />
              <input
                type="text"
                value={reqContact}
                onChange={(e) => setReqContact(e.target.value)}
                placeholder="Email / Zalo"
                className="min-h-[44px] rounded-xl bg-white/15 px-4 text-sm text-white placeholder:text-blue-100/70 ring-1 ring-white/25 backdrop-blur-md focus:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white sm:w-44"
              />
              <button
                type="submit"
                disabled={submittingReq}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-2 text-sm font-bold text-blue-700 shadow-md transition hover:bg-blue-50 active:scale-95 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                {submittingReq ? "Đang gửi" : "Gửi yêu cầu"}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
