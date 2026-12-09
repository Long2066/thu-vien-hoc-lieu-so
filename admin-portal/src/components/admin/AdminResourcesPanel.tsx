"use client";

import React, { useMemo, useState } from "react";
import {
  BookMarked,
  Edit3,
  GraduationCap,
  Images,
  Layers,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type {
  CoverTheme,
  LevelKey,
  ResourceFormat,
  ResourceItem,
  ResourceKind,
  ThptSubject,
} from "@/types/library";
import { useLibrary } from "@/context/LibraryContext";
import { cn, formatVND } from "@/lib/utils";

const ALL_FORMATS: ResourceFormat[] = ["PPTX", "DOCX", "PDF", "CANVA", "ZIP"];

const PRESET_THPT_SUBJECTS = [
  "Toán",
  "Ngữ văn",
  "Tiếng Anh",
  "Vật lý",
  "Hóa học",
  "Sinh học",
  "Lịch sử",
  "Địa lý",
  "GDKT&PL",
  "Tin học",
];

const DEFAULT_FORM = {
  id: "",
  slug: "",
  title: "",
  shortDescription: "",
  description: "",
  level: "thpt" as LevelKey,
  kind: "slide" as ResourceKind,
  formats: ["PPTX"] as ResourceFormat[],
  grade: 12 as 10 | 11 | 12,
  semester: "HK1" as "HK1" | "HK2" | "Chuyên đề",
  subjectName: "Toán",
  styleTag: "Khóa luận tốt nghiệp",
  tags: "",
  price: 39000,
  originalPrice: 59000,
  slideCount: 32,
  fileSize: "18.0 MB",
  coverTheme: "blue" as CoverTheme,
  coverImage: "",
  previewImages: [] as string[],
  filePath: "",
  featured: false,
};

interface AdminResourcesPanelProps {
  resources: ResourceItem[];
  subjects: ThptSubject[];
  adminHeaders: Record<string, string>;
  onRefresh: () => Promise<void>;
}

export function AdminResourcesPanel({
  resources,
  subjects,
  adminHeaders,
  onRefresh,
}: AdminResourcesPanelProps) {
  const { pushToast } = useLibrary();
  const [form, setForm] = useState(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const [uploadingSource, setUploadingSource] = useState(false);
  const [filterLevel, setFilterLevel] = useState<"all" | LevelKey | "free">("all");
  const [search, setSearch] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const thptSubjectSuggestions = useMemo(() => {
    const set = new Set<string>(PRESET_THPT_SUBJECTS);
    subjects.forEach((s) => {
      if (s.name) set.add(s.name.trim());
    });
    resources
      .filter((r) => r.level === "thpt")
      .forEach((r) => {
        if (r.subjectName) set.add(r.subjectName.trim());
      });
    return Array.from(set);
  }, [subjects, resources]);

  const uniStyleSuggestions = useMemo(() => {
    const set = new Set<string>([
      "Khóa luận tốt nghiệp",
      "Bài giảng Đại học",
      "NCKH",
      "Thuyết trình nhóm",
    ]);
    resources
      .filter((r) => r.level === "dai-hoc")
      .forEach((r) => {
        if (r.styleTag) set.add(r.styleTag.trim());
      });
    return Array.from(set);
  }, [resources]);

  const otherStyleSuggestions = useMemo(() => {
    const set = new Set<string>([
      "Mẫu PPTX đa năng",
      "Doanh nghiệp & Pitch Deck",
      "Infographic & Biểu đồ",
      "Sự kiện & Hội thảo",
      "Tài liệu tổng hợp",
    ]);
    resources
      .filter((r) => r.level === "khac")
      .forEach((r) => {
        if (r.styleTag) set.add(r.styleTag.trim());
      });
    return Array.from(set);
  }, [resources]);

  const visibleResources = useMemo(() => {
    const q = search.trim().toLowerCase();
    return resources.filter((r) => {
      if (filterLevel === "free" && r.price > 0) return false;
      if (
        filterLevel !== "all" &&
        filterLevel !== "free" &&
        r.level !== filterLevel
      ) {
        return false;
      }
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        (r.subjectName || "").toLowerCase().includes(q) ||
        (r.styleTag || "").toLowerCase().includes(q)
      );
    });
  }, [resources, filterLevel, search]);

  const toggleFormat = (fmt: ResourceFormat) => {
    setForm((prev) => {
      const exists = prev.formats.includes(fmt);
      const next = exists
        ? prev.formats.filter((f) => f !== fmt)
        : [...prev.formats, fmt];
      return { ...prev, formats: next.length > 0 ? next : ["PPTX"] };
    });
  };

  const handleUploadPreviewFiles = async (fileList: FileList | File[]) => {
    const list = Array.from(fileList).filter(
      (f) =>
        f.type.startsWith("image/") ||
        /\.(png|jpe?g|webp|gif|avif)$/i.test(f.name)
    );
    if (list.length === 0) return;

    setUploadingCover(true);
    const uploadedUrls: string[] = [];
    let failCount = 0;

    try {
      for (let i = 0; i < list.length; i++) {
        setUploadProgress(`${i + 1}/${list.length}`);
        try {
          const fd = new FormData();
          fd.append("file", list[i]);
          fd.append("kind", "preview");
          const res = await fetch("/api/upload", {
            method: "POST",
            headers: adminHeaders,
            body: fd,
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Upload thất bại");
          const returned: string[] = Array.isArray(data.urls)
            ? data.urls
            : data.url
              ? [data.url]
              : [];
          uploadedUrls.push(...returned);
        } catch {
          failCount += 1;
        }
      }

      if (uploadedUrls.length > 0) {
        setForm((prev) => {
          const nextImages = Array.from(
            new Set([...prev.previewImages, ...uploadedUrls])
          );
          return {
            ...prev,
            previewImages: nextImages,
            coverImage: nextImages[0] || "",
          };
        });
        pushToast({
          title: `Đã tải lên ${uploadedUrls.length} ảnh xem trước`,
          description:
            failCount > 0 ? `${failCount} ảnh không thể tải lên.` : undefined,
          variant: "success",
        });
      } else {
        pushToast({
          title: "Lỗi tải ảnh",
          description: "Không có ảnh nào tải lên thành công.",
          variant: "error",
        });
      }
    } finally {
      setUploadingCover(false);
      setUploadProgress("");
    }
  };

  const removePreviewImage = (url: string) => {
    setForm((prev) => {
      const nextImages = prev.previewImages.filter((u) => u !== url);
      return {
        ...prev,
        previewImages: nextImages,
        coverImage: nextImages[0] || "",
      };
    });
  };

  const makeCoverImage = (url: string) => {
    setForm((prev) => {
      const nextImages = [
        url,
        ...prev.previewImages.filter((u) => u !== url),
      ];
      return {
        ...prev,
        previewImages: nextImages,
        coverImage: url,
      };
    });
  };

  const clearAllPreviewImages = () => {
    setForm((prev) => ({
      ...prev,
      previewImages: [],
      coverImage: "",
    }));
  };

  const handleUploadSourceFile = async (file: File) => {
    setUploadingSource(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", "source");
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: adminHeaders,
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload thất bại");
      setForm((prev) => ({
        ...prev,
        filePath: data.filePath,
        fileSize: data.fileSize || prev.fileSize,
      }));
      pushToast({
        title: "Đã tải lên tệp gốc bảo mật",
        description: data.filePath,
        variant: "success",
      });
    } catch (err) {
      pushToast({
        title: "Lỗi tải tệp",
        description: err instanceof Error ? err.message : "Thử lại sau.",
        variant: "error",
      });
    } finally {
      setUploadingSource(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.level === "thpt" && !form.subjectName.trim()) {
      pushToast({
        title: "Vui lòng nhập hoặc chọn môn học THPT",
        variant: "error",
      });
      return;
    }
    setSaving(true);
    try {
      const desc = form.description.trim();
      const res = await fetch("/api/resources", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...adminHeaders },
        body: JSON.stringify({
          ...form,
          id: form.id || undefined,
          slug: form.slug || undefined,
          subjectName:
            form.level === "thpt" ? form.subjectName.trim() : undefined,
          description: desc,
          shortDescription: desc.slice(0, 220),
          previewImages: form.previewImages,
          coverImage: form.previewImages[0] || "",
          tags: form.tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể lưu học liệu");
      pushToast({
        title: form.id ? "Đã cập nhật học liệu" : "Đã đăng học liệu mới",
        description: data.resource.title,
        variant: "success",
      });
      setForm(DEFAULT_FORM);
      await onRefresh();
    } catch (err) {
      pushToast({
        title: "Lưu thất bại",
        description: err instanceof Error ? err.message : "Thử lại sau.",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item: ResourceItem) => {
    const slideImgs = (item.previewSlides || [])
      .map((s) => s.imageUrl)
      .filter((u): u is string => Boolean(u));
    const mergedImgs = Array.from(
      new Set([...(item.coverImage ? [item.coverImage] : []), ...slideImgs])
    );

    setForm({
      id: item.id,
      slug: item.slug,
      title: item.title,
      shortDescription: item.shortDescription || "",
      description: item.description || item.shortDescription || "",
      level: item.level,
      kind: item.kind,
      formats: item.formats,
      grade: item.grade || 12,
      semester: item.semester || "HK1",
      subjectName:
        item.subjectName ||
        subjects.find((s) => s.id === item.subjectId)?.name ||
        "Toán",
      styleTag:
        item.styleTag ||
        (item.level === "khac" ? "Mẫu PPTX đa năng" : "Khóa luận tốt nghiệp"),
      tags: item.tags.join(", "),
      price: item.price,
      originalPrice: item.originalPrice || 0,
      slideCount: item.slideCount || 30,
      fileSize: item.fileSize,
      coverTheme: item.coverTheme,
      coverImage: mergedImgs[0] || "",
      previewImages: mergedImgs,
      filePath: item.filePath || "",
      featured: Boolean(item.featured),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/resources/${id}`, {
      method: "DELETE",
      headers: adminHeaders,
    });
    if (res.ok) {
      pushToast({ title: "Đã xóa học liệu", variant: "success" });
      setConfirmDeleteId(null);
      await onRefresh();
    }
  };

  const thptCount = resources.filter((r) => r.level === "thpt").length;
  const uniCount = resources.filter((r) => r.level === "dai-hoc").length;
  const otherCount = resources.filter((r) => r.level === "khac").length;

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Form */}
      <form
        onSubmit={handleSave}
        className="xl:col-span-5 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-blue-900/[0.07] space-y-4 h-fit"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-slate-900">
            {form.id ? "Chỉnh sửa học liệu" : "Thêm học liệu mới"}
          </h2>
          {form.id && (
            <button
              type="button"
              onClick={() => setForm(DEFAULT_FORM)}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Tạo mới
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-xl bg-blue-50/80 p-1 ring-1 ring-blue-500/10">
          <button
            type="button"
            onClick={() =>
              setForm((f) => ({ ...f, level: "thpt", coverTheme: "blue" }))
            }
            className={cn(
              "flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold transition",
              form.level === "thpt"
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-600 hover:text-blue-700"
            )}
          >
            <BookMarked className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">THPT (KNTT)</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setForm((f) => ({
                ...f,
                level: "dai-hoc",
                kind: "slide",
                styleTag:
                  f.level === "dai-hoc" ? f.styleTag : "Khóa luận tốt nghiệp",
                coverTheme: "indigo",
              }))
            }
            className={cn(
              "flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold transition",
              form.level === "dai-hoc"
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-600 hover:text-blue-700"
            )}
          >
            <GraduationCap className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Slide Đại học</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setForm((f) => ({
                ...f,
                level: "khac",
                styleTag:
                  f.level === "khac" ? f.styleTag : "Mẫu PPTX đa năng",
                coverTheme: "emerald",
              }))
            }
            className={cn(
              "flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold transition",
              form.level === "khac"
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-600 hover:text-blue-700"
            )}
          >
            <Layers className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Khác</span>
          </button>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Tiêu đề học liệu *
          </label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder={
              form.level === "thpt"
                ? "Slide Toán 12 (KNTT) – Bài 2: GTLN và GTNN"
                : form.level === "dai-hoc"
                  ? "Slide Bảo vệ Đồ án – Modern Blue"
                  : "Mẫu Slide thuyết trình, Pitch Deck hoặc Tài liệu khác..."
            }
            className="min-h-[42px] w-full rounded-xl bg-slate-50 px-3.5 text-sm ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {form.level === "thpt" ? (
          <div className="rounded-2xl bg-blue-50/50 p-3.5 ring-1 ring-blue-100 space-y-3">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-blue-700">
              Phân loại THPT (Khối lớp &amp; Môn hiển thị trực tiếp)
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {([10, 11, 12] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setForm({ ...form, grade: g })}
                  className={cn(
                    "min-h-[38px] rounded-xl text-xs font-bold transition",
                    form.grade === g
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-blue-50 hover:text-blue-700"
                  )}
                >
                  Lớp {g}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={form.subjectName}
              onChange={(e) =>
                setForm({ ...form, subjectName: e.target.value })
              }
              placeholder="Nhập môn hoặc nhóm môn (VD: Toán, Ngữ văn, Ôn thi THPT...)"
              className="min-h-[38px] w-full rounded-xl bg-white px-3 text-xs font-medium ring-1 ring-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <div className="flex flex-wrap gap-1.5">
              {thptSubjectSuggestions.map((subName) => {
                const active =
                  form.subjectName.trim().toLowerCase() ===
                  subName.toLowerCase();
                return (
                  <button
                    key={subName}
                    type="button"
                    onClick={() => setForm({ ...form, subjectName: subName })}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-[11px] font-semibold transition",
                      active
                        ? "bg-blue-600 text-white"
                        : "bg-white text-slate-600 ring-1 ring-slate-200/80 hover:bg-blue-50 hover:text-blue-700"
                    )}
                  >
                    {subName}
                  </button>
                );
              })}
            </div>
          </div>
        ) : form.level === "dai-hoc" ? (
          <div className="rounded-2xl bg-sky-50/60 p-3.5 ring-1 ring-sky-200/70 space-y-2.5">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-blue-700">
              Nhóm Slide Đại học (hiển thị trực tiếp)
            </span>
            <input
              type="text"
              value={form.styleTag}
              onChange={(e) => setForm({ ...form, styleTag: e.target.value })}
              placeholder="Khóa luận tốt nghiệp, NCKH, Thuyết trình nhóm..."
              className="min-h-[38px] w-full rounded-xl bg-white px-3 text-xs font-medium ring-1 ring-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <div className="flex flex-wrap gap-1.5">
              {uniStyleSuggestions.map((tag) => {
                const active =
                  form.styleTag.trim().toLowerCase() === tag.toLowerCase();
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setForm({ ...form, styleTag: tag })}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-[11px] font-semibold transition",
                      active
                        ? "bg-blue-600 text-white"
                        : "bg-white text-slate-600 ring-1 ring-slate-200/80 hover:bg-blue-50 hover:text-blue-700"
                    )}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-emerald-50/50 p-3.5 ring-1 ring-emerald-200/70 space-y-2.5">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              Nhóm nội dung Khác (hiển thị trực tiếp)
            </span>
            <input
              type="text"
              value={form.styleTag}
              onChange={(e) => setForm({ ...form, styleTag: e.target.value })}
              placeholder="Nhập nhóm tùy ý: Mẫu PPTX đa năng, Pitch Deck, Tài liệu..."
              className="min-h-[38px] w-full rounded-xl bg-white px-3 text-xs font-medium ring-1 ring-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <div className="flex flex-wrap gap-1.5">
              {otherStyleSuggestions.map((tag) => {
                const active =
                  form.styleTag.trim().toLowerCase() === tag.toLowerCase();
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setForm({ ...form, styleTag: tag })}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-[11px] font-semibold transition",
                      active
                        ? "bg-emerald-600 text-white"
                        : "bg-white text-slate-600 ring-1 ring-slate-200/80 hover:bg-emerald-50 hover:text-emerald-700"
                    )}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Loại học liệu
            </label>
            <select
              value={form.kind}
              onChange={(e) =>
                setForm({ ...form, kind: e.target.value as ResourceKind })
              }
              className="min-h-[40px] w-full rounded-xl bg-slate-50 px-3 text-xs font-semibold ring-1 ring-slate-200"
            >
              <option value="slide">Slide bài giảng</option>
              <option value="giao-an">Giáo án Word</option>
              <option value="phieu-bai-tap">Phiếu bài tập</option>
              <option value="de-kiem-tra">Đề kiểm tra</option>
              <option value="combo">Combo trọn bộ</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Tông màu thẻ
            </label>
            <select
              value={form.coverTheme}
              onChange={(e) =>
                setForm({ ...form, coverTheme: e.target.value as CoverTheme })
              }
              className="min-h-[40px] w-full rounded-xl bg-slate-50 px-3 text-xs font-semibold ring-1 ring-slate-200"
            >
              <option value="blue">Electric Sapphire</option>
              <option value="navy">Cyber Cobalt Navy</option>
              <option value="indigo">Royal Blue Indigo</option>
              <option value="emerald">Ocean Cyan Teal</option>
              <option value="amber">Ice Sky Glass</option>
              <option value="rose">Periwinkle Glass</option>
              <option value="slate">Frosted Blue Slate</option>
            </select>
          </div>
        </div>

        {/* Formats */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Định dạng tệp
          </label>
          <div className="flex flex-wrap gap-1.5">
            {ALL_FORMATS.map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => toggleFormat(fmt)}
                className={cn(
                  "rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold transition",
                  form.formats.includes(fmt)
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-blue-50"
                )}
              >
                {fmt}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Giá bán (đ)
            </label>
            <input
              type="number"
              min={0}
              step={1000}
              value={form.price}
              onChange={(e) =>
                setForm({ ...form, price: Number(e.target.value) })
              }
              className="min-h-[40px] w-full rounded-xl bg-slate-50 px-2.5 font-mono text-xs font-bold ring-1 ring-slate-200"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Giá gốc (đ)
            </label>
            <input
              type="number"
              min={0}
              step={1000}
              value={form.originalPrice}
              onChange={(e) =>
                setForm({ ...form, originalPrice: Number(e.target.value) })
              }
              className="min-h-[40px] w-full rounded-xl bg-slate-50 px-2.5 font-mono text-xs ring-1 ring-slate-200"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Số Slide
            </label>
            <input
              type="number"
              min={1}
              value={form.slideCount}
              onChange={(e) =>
                setForm({ ...form, slideCount: Number(e.target.value) })
              }
              className="min-h-[40px] w-full rounded-xl bg-slate-50 px-2.5 font-mono text-xs ring-1 ring-slate-200"
            />
          </div>
        </div>

        <textarea
          rows={4}
          value={form.description}
          onChange={(e) =>
            setForm({
              ...form,
              description: e.target.value,
              shortDescription: e.target.value.slice(0, 220),
            })
          }
          placeholder="Mô tả nội dung học liệu..."
          className="w-full rounded-xl bg-slate-50 p-3 text-xs leading-relaxed ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
        />

        <div className="grid grid-cols-2 gap-2.5">
          <label className="flex min-h-[68px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-blue-200 bg-blue-50/40 p-3 text-center transition hover:bg-blue-50">
            <Images className="h-4 w-4 text-blue-600" />
            <span className="mt-1 text-[11px] font-semibold text-slate-700">
              {uploadingCover
                ? `Đang tải ${uploadProgress}...`
                : form.previewImages.length > 0
                  ? `Thêm ảnh (${form.previewImages.length} ảnh ✓)`
                  : "Tải ảnh bìa / slide"}
            </span>
            <span className="text-[10px] text-slate-400">
              Chọn 1 hoặc nhiều ảnh
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  void handleUploadPreviewFiles(e.target.files);
                }
                e.currentTarget.value = "";
              }}
            />
          </label>
          <label className="flex min-h-[68px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-emerald-200 bg-emerald-50/40 p-3 text-center transition hover:bg-emerald-50">
            <Upload className="h-4 w-4 text-emerald-600" />
            <span className="mt-1 text-[11px] font-semibold text-slate-700">
              {uploadingSource
                ? "Đang tải..."
                : form.filePath
                  ? "File gốc ✓"
                  : "Tải file gốc"}
            </span>
            <span className="text-[10px] text-slate-400">
              PPTX, DOCX, PDF, ZIP
            </span>
            <input
              type="file"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUploadSourceFile(f);
                e.currentTarget.value = "";
              }}
            />
          </label>
        </div>

        {/* Multi-image preview gallery manager */}
        {form.previewImages.length > 0 && (
          <div className="rounded-2xl bg-slate-50/90 p-3 ring-1 ring-slate-900/5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-600">
                Ảnh xem trước (
                <span className="font-mono tabular-nums font-bold text-blue-700">
                  {form.previewImages.length}
                </span>
                ) · Ảnh đầu làm bìa
              </span>
              {form.previewImages.length > 1 && (
                <button
                  type="button"
                  onClick={clearAllPreviewImages}
                  className="text-[11px] font-semibold text-rose-600 hover:underline"
                >
                  Xóa tất cả
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {form.previewImages.map((url, idx) => (
                <div
                  key={url}
                  className={cn(
                    "group relative aspect-video overflow-hidden rounded-xl bg-white",
                    idx === 0
                      ? "ring-2 ring-blue-600"
                      : "ring-1 ring-slate-200"
                  )}
                >
                  <img
                    src={url}
                    alt={`Ảnh xem trước ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />

                  <span
                    className={cn(
                      "absolute left-1.5 top-1.5 rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider shadow-xs",
                      idx === 0
                        ? "bg-blue-600 text-white"
                        : "bg-slate-900/70 font-mono text-white tabular-nums"
                    )}
                  >
                    {idx === 0 ? "Ảnh bìa" : `#${idx + 1}`}
                  </span>

                  <button
                    type="button"
                    onClick={() => removePreviewImage(url)}
                    aria-label="Xóa ảnh"
                    className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-lg bg-slate-900/70 text-white transition hover:bg-rose-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>

                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={() => makeCoverImage(url)}
                      className="absolute bottom-1 left-1 rounded-md bg-white/95 px-1.5 py-0.5 text-[9px] font-bold text-blue-700 shadow-xs ring-1 ring-blue-500/20 transition hover:bg-blue-600 hover:text-white"
                    >
                      Đặt bìa
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={form.featured}
            onChange={(e) => setForm({ ...form, featured: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
          />
          Đánh dấu nổi bật
        </label>

        <button
          type="submit"
          disabled={saving}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/25 transition hover:from-blue-500 hover:to-blue-600 disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          {saving ? "Đang lưu..." : form.id ? "Lưu thay đổi" : "Đăng học liệu"}
        </button>
      </form>

      {/* Right List */}
      <div className="xl:col-span-7 space-y-4">
        <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-blue-900/[0.07]">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { k: "all", label: `Tất cả (${resources.length})` },
                { k: "thpt", label: `THPT (${thptCount})` },
                { k: "dai-hoc", label: `Đại học (${uniCount})` },
                { k: "khac", label: `Khác (${otherCount})` },
                { k: "free", label: "0đ" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.k}
                type="button"
                onClick={() => setFilterLevel(tab.k)}
                className={cn(
                  "min-h-[36px] shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition",
                  filterLevel === tab.k
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-slate-50 text-slate-600 hover:bg-blue-50"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Lọc nhanh theo tên học liệu, môn, phong cách..."
              className="min-h-[38px] w-full rounded-xl bg-slate-50 pl-9 pr-3 text-xs ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          {visibleResources.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-blue-900/[0.06] sm:flex-row sm:items-center sm:justify-between hover:ring-blue-500/25 transition"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={cn(
                      "rounded-md px-2 py-0.5 text-[10px] font-bold uppercase",
                      item.level === "thpt"
                        ? "bg-blue-50 text-blue-700"
                        : item.level === "dai-hoc"
                          ? "bg-sky-50 text-sky-700"
                          : "bg-emerald-50 text-emerald-700"
                    )}
                  >
                    {item.level === "thpt"
                      ? `THPT · Lớp ${item.grade || 12} · ${item.subjectName || "Môn chung"}`
                      : item.level === "dai-hoc"
                        ? `Đại học · ${item.styleTag || "Slide"}`
                        : `Khác · ${item.styleTag || "Tài liệu"}`}
                  </span>
                  {item.featured && (
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  )}
                  {item.filePath && (
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                      Có file gốc
                    </span>
                  )}
                  {(() => {
                    const imgCount =
                      (item.previewSlides || []).filter((s) =>
                        Boolean(s.imageUrl)
                      ).length || (item.coverImage ? 1 : 0);
                    return imgCount > 0 ? (
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-700 tabular-nums">
                        {imgCount} ảnh
                      </span>
                    ) : null;
                  })()}
                </div>
                <h3 className="mt-1 text-sm font-bold text-slate-900 line-clamp-1">
                  {item.title}
                </h3>
                <div className="mt-1 flex items-center gap-2.5 text-xs text-slate-500">
                  <span className="font-mono font-bold text-blue-600">
                    {formatVND(item.price)}
                  </span>
                  <span>· {item.formats.join(", ")}</span>
                  <span className="font-mono">{item.downloads} tải</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleEdit(item)}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Sửa
                </button>
                {confirmDeleteId === item.id ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="inline-flex min-h-[36px] items-center rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Xóa ngay
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(item.id)}
                    aria-label="Xóa"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
