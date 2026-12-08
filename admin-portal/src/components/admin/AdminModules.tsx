"use client";

import React, { useState } from "react";
import {
  Ban,
  Check,
  CheckCircle2,
  Copy,
  Layers,
  Loader2,
  Minus,
  Plus,
  QrCode,
  Receipt,
  Save,
  Shield,
  ShieldOff,
  Tag,
  Trash2,
  Users,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import type {
  OrderRecord,
  ResourceItem,
  ResourceRequestRecord,
  SiteConfig,
  ThptSubject,
  UserRecord,
  VoucherRecord,
} from "@/types/library";
import { useLibrary } from "@/context/LibraryContext";
import { cn, formatRevenueVND, formatVND } from "@/lib/utils";

type SafeUser = Omit<UserRecord, "passwordHash">;

// ================= 1. OVERVIEW PANEL =================
export function AdminOverviewPanel({
  resources,
  subjects,
  orders,
  users,
  requests,
  payosConfigured,
  googleOAuthConfigured,
}: {
  resources: ResourceItem[];
  subjects: ThptSubject[];
  orders: OrderRecord[];
  users: SafeUser[];
  requests: ResourceRequestRecord[];
  payosConfigured: boolean;
  googleOAuthConfigured: boolean;
}) {
  const thptCount = resources.filter((r) => r.level === "thpt").length;
  const uniCount = resources.filter((r) => r.level === "dai-hoc").length;
  const paidOrders = orders.filter((o) => o.status === "PAID");
  const totalRevenue = paidOrders.reduce((s, o) => s + o.totalAmount, 0);

  const subjectBars = subjects.map((s) => ({
    name: s.name,
    count: resources.filter((r) => r.subjectId === s.id).length,
  }));
  const maxBar = Math.max(1, ...subjectBars.map((b) => b.count), uniCount);

  return (
    <div className="space-y-6">
      {/* 4 Bento KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-3xl bg-gradient-to-br from-blue-600 to-sky-500 p-6 text-white shadow-lg shadow-blue-600/20">
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-100">
            Doanh thu PayOS
          </span>
          <div className="mt-3 font-mono text-3xl font-extrabold tabular-nums">
            {formatRevenueVND(totalRevenue)}
          </div>
          <p className="mt-1 text-xs text-blue-100/90">
            {paidOrders.length} đơn đã thanh toán
          </p>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-blue-900/[0.07]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Kho học liệu
            </span>
            <Layers className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-3 font-mono text-3xl font-extrabold text-slate-900 tabular-nums">
            {resources.length}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {thptCount} THPT KNTT · {uniCount} Slide ĐH
          </p>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-blue-900/[0.07]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Tài khoản
            </span>
            <Users className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-3 font-mono text-3xl font-extrabold text-slate-900 tabular-nums">
            {users.length}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {users.filter((u) => u.provider === "google").length} Google ·{" "}
            {users.filter((u) => u.provider === "email").length} Email
          </p>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-blue-900/[0.07]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Yêu cầu đặt bài
            </span>
            <Receipt className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-3 font-mono text-3xl font-extrabold text-slate-900 tabular-nums">
            {requests.length}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {requests.filter((r) => r.status === "NEW").length} yêu cầu mới
          </p>
        </div>
      </div>

      {/* Distribution + Integration Health */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-blue-900/[0.07]">
          <h2 className="font-display text-base font-bold text-slate-900">
            Phân bổ kho học liệu hiện tại
          </h2>
          <div className="mt-5 space-y-3">
            <div className="flex items-center gap-3 text-xs">
              <span className="w-28 shrink-0 font-semibold text-blue-700">
                Slide Đại học
              </span>
              <div className="flex-1 h-3 rounded-full bg-blue-50 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-400"
                  style={{ width: `${Math.max(8, (uniCount / maxBar) * 100)}%` }}
                />
              </div>
              <span className="w-8 text-right font-mono font-bold text-slate-800">
                {uniCount}
              </span>
            </div>
            {subjectBars.map((b) => (
              <div key={b.name} className="flex items-center gap-3 text-xs">
                <span className="w-28 shrink-0 text-slate-600 truncate">
                  {b.name}
                </span>
                <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-500/80"
                    style={{
                      width: `${b.count > 0 ? Math.max(8, (b.count / maxBar) * 100) : 0}%`,
                    }}
                  />
                </div>
                <span className="w-8 text-right font-mono font-semibold text-slate-700">
                  {b.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-blue-900/[0.07] space-y-3.5">
            <h2 className="font-display text-base font-bold text-slate-900">
              Trạng thái kết nối
            </h2>
            <div className="flex items-center justify-between rounded-2xl bg-blue-50/50 p-3.5 ring-1 ring-blue-500/10">
              <div>
                <p className="text-xs font-bold text-slate-900">Google OAuth 2.0</p>
                <p className="text-[11px] text-slate-500">Đăng nhập / Đăng ký Google</p>
              </div>
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-bold",
                  googleOAuthConfigured
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-800"
                )}
              >
                {googleOAuthConfigured ? "LIVE" : "Demo"}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-blue-50/50 p-3.5 ring-1 ring-blue-500/10">
              <div>
                <p className="text-xs font-bold text-slate-900">PayOS VietQR</p>
                <p className="text-[11px] text-slate-500">Thanh toán tự động 3 giây</p>
              </div>
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-bold",
                  payosConfigured
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-800"
                )}
              >
                {payosConfigured ? "LIVE" : "Demo"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ================= 2. CURRICULUM PANEL (THPT KNTT) =================
export function AdminCurriculumPanel({
  subjects,
  adminHeaders,
  onRefresh,
}: {
  subjects: ThptSubject[];
  adminHeaders: Record<string, string>;
  onRefresh: () => Promise<void>;
}) {
  const { pushToast } = useLibrary();
  const [newSubjectName, setNewSubjectName] = useState("");
  const [lesSubjectId, setLesSubjectId] = useState(subjects[0]?.id || "sub-toan");
  const [lesGrade, setLesGrade] = useState<10 | 11 | 12>(12);
  const [lesSemester, setLesSemester] = useState<"HK1" | "HK2" | "Chuyên đề">("HK1");
  const [lesChapterName, setLesChapterName] = useState("");
  const [lesCode, setLesCode] = useState("");
  const [lesName, setLesName] = useState("");

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    const res = await fetch("/api/subjects", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...adminHeaders },
      body: JSON.stringify({ mode: "subject", name: newSubjectName }),
    });
    if (res.ok) {
      setNewSubjectName("");
      pushToast({ title: "Đã thêm môn THPT mới", variant: "success" });
      await onRefresh();
    }
  };

  const handleAddLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/subjects", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...adminHeaders },
      body: JSON.stringify({
        subjectId: lesSubjectId,
        grade: lesGrade,
        semester: lesSemester,
        chapterName: lesChapterName,
        lessonCode: lesCode,
        lessonName: lesName,
      }),
    });
    if (res.ok) {
      setLesCode("");
      setLesName("");
      pushToast({ title: "Đã thêm bài học KNTT", variant: "success" });
      await onRefresh();
    }
  };

  const handleDeleteLesson = async (
    subjectId: string,
    chapterId: string,
    lessonId: string
  ) => {
    const res = await fetch(
      `/api/subjects?subjectId=${subjectId}&chapterId=${chapterId}&lessonId=${lessonId}`,
      { method: "DELETE", headers: adminHeaders }
    );
    if (res.ok) {
      pushToast({ title: "Đã xóa bài học", variant: "info" });
      await onRefresh();
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <div className="xl:col-span-5 space-y-5">
        <form
          onSubmit={handleAddSubject}
          className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-blue-900/[0.07] space-y-3"
        >
          <h2 className="font-display text-sm font-bold text-slate-900">
            Thêm Môn học THPT (KNTT)
          </h2>
          <div className="flex gap-2">
            <input
              type="text"
              required
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              placeholder="VD: Địa lý, Công nghệ, GDKT&PL..."
              className="min-h-[42px] flex-1 rounded-xl bg-slate-50 px-3 text-xs ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              className="min-h-[42px] shrink-0 rounded-xl bg-blue-600 px-4 text-xs font-bold text-white hover:bg-blue-700"
            >
              Thêm môn
            </button>
          </div>
        </form>

        <form
          onSubmit={handleAddLesson}
          className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-blue-900/[0.07] space-y-3.5"
        >
          <h2 className="font-display text-sm font-bold text-slate-900">
            Thêm Chương / Bài học KNTT
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={lesSubjectId}
              onChange={(e) => setLesSubjectId(e.target.value)}
              className="min-h-[40px] rounded-xl bg-slate-50 px-3 text-xs font-semibold ring-1 ring-slate-200"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <div className="flex gap-1.5">
              <select
                value={lesGrade}
                onChange={(e) => setLesGrade(Number(e.target.value) as 10 | 11 | 12)}
                className="min-h-[40px] w-1/2 rounded-xl bg-slate-50 px-2 text-xs font-semibold ring-1 ring-slate-200"
              >
                <option value={10}>Lớp 10</option>
                <option value={11}>Lớp 11</option>
                <option value={12}>Lớp 12</option>
              </select>
              <select
                value={lesSemester}
                onChange={(e) =>
                  setLesSemester(e.target.value as "HK1" | "HK2" | "Chuyên đề")
                }
                className="min-h-[40px] w-1/2 rounded-xl bg-slate-50 px-2 text-xs font-semibold ring-1 ring-slate-200"
              >
                <option value="HK1">HK1</option>
                <option value="HK2">HK2</option>
                <option value="Chuyên đề">CĐ</option>
              </select>
            </div>
          </div>
          <input
            type="text"
            required
            value={lesChapterName}
            onChange={(e) => setLesChapterName(e.target.value)}
            placeholder="Tên Chương / Chủ đề"
            className="min-h-[40px] w-full rounded-xl bg-slate-50 px-3 text-xs ring-1 ring-slate-200"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              value={lesCode}
              onChange={(e) => setLesCode(e.target.value)}
              placeholder="Bài 6"
              className="min-h-[40px] rounded-xl bg-slate-50 px-3 text-xs ring-1 ring-slate-200"
            />
            <input
              type="text"
              required
              value={lesName}
              onChange={(e) => setLesName(e.target.value)}
              placeholder="Tên bài học *"
              className="col-span-2 min-h-[40px] rounded-xl bg-slate-50 px-3 text-xs ring-1 ring-slate-200"
            />
          </div>
          <button
            type="submit"
            className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 text-xs font-bold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Lưu bài học
          </button>
        </form>
      </div>

      <div className="xl:col-span-7 space-y-3">
        {subjects.map((sub) => (
          <div
            key={sub.id}
            className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-blue-900/[0.07]"
          >
            <h3 className="font-display text-sm font-bold text-slate-900">
              {sub.name}{" "}
              <span className="font-mono text-xs font-normal text-slate-400">
                ({sub.chapters.length} chương)
              </span>
            </h3>
            <div className="mt-3 space-y-2">
              {sub.chapters.map((ch) => (
                <div key={ch.id} className="rounded-2xl bg-blue-50/40 p-3 text-xs">
                  <div className="font-bold text-slate-800">
                    <span className="mr-1.5 rounded bg-blue-600 px-1.5 py-0.5 font-mono text-[10px] text-white">
                      L{ch.grade}
                    </span>
                    {ch.name}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {ch.lessons.map((l) => (
                      <span
                        key={l.id}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 ring-1 ring-blue-900/10"
                      >
                        <span>
                          {l.code ? `${l.code}: ` : ""}
                          {l.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteLesson(sub.id, ch.id, l.id)}
                          className="text-slate-300 hover:text-rose-600"
                          title="Xóa bài"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ================= 3. ORDERS PANEL =================
export function AdminOrdersPanel({
  orders,
  adminHeaders,
  onRefresh,
}: {
  orders: OrderRecord[];
  adminHeaders: Record<string, string>;
  onRefresh: () => Promise<void>;
}) {
  const { pushToast } = useLibrary();
  const [statusFilter, setStatusFilter] = useState<"ALL" | OrderRecord["status"]>("ALL");

  const filtered = orders.filter(
    (o) => statusFilter === "ALL" || o.status === statusFilter
  );

  const actOrder = async (
    orderCode: number,
    action: "confirm_paid" | "cancel_order"
  ) => {
    const res = await fetch(`/api/orders/${orderCode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...adminHeaders },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      pushToast({
        title:
          action === "confirm_paid"
            ? `Đã duyệt đơn #${orderCode}`
            : `Đã hủy đơn #${orderCode}`,
        variant: "success",
      });
      await onRefresh();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(
          [
            { k: "ALL", label: `Tất cả (${orders.length})` },
            { k: "PAID", label: "Đã thanh toán" },
            { k: "PENDING", label: "Chờ thanh toán" },
            { k: "CANCELLED", label: "Đã hủy" },
          ] as const
        ).map((s) => (
          <button
            key={s.k}
            type="button"
            onClick={() => setStatusFilter(s.k)}
            className={cn(
              "min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-semibold transition",
              statusFilter === s.k
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-white text-slate-600 ring-1 ring-blue-900/[0.08]"
            )}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-blue-900/[0.07]">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Chưa có đơn hàng trong mục này.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-blue-50/50 text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Mã đơn</th>
                  <th className="px-5 py-3.5">Khách hàng</th>
                  <th className="px-5 py-3.5">Học liệu</th>
                  <th className="px-5 py-3.5">Trạng thái</th>
                  <th className="px-5 py-3.5 text-right">Tổng tiền</th>
                  <th className="px-5 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((o) => (
                  <tr key={o.orderCode} className="hover:bg-blue-50/30">
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-900">
                      #{o.orderCode}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-800">{o.customerName}</div>
                      <div className="font-mono text-[11px] text-slate-500">{o.customerEmail}</div>
                    </td>
                    <td className="px-5 py-3.5 max-w-xs truncate text-slate-600">
                      {o.items.map((i) => i.title).join(", ")}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={cn(
                          "inline-flex rounded-full px-2.5 py-0.5 font-semibold",
                          o.status === "PAID"
                            ? "bg-emerald-50 text-emerald-700"
                            : o.status === "CANCELLED"
                            ? "bg-rose-50 text-rose-700"
                            : "bg-amber-50 text-amber-800"
                        )}
                      >
                        {o.status === "PAID"
                          ? "Đã thanh toán"
                          : o.status === "CANCELLED"
                          ? "Đã hủy"
                          : "Chờ PayOS"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-bold text-blue-600 tabular-nums">
                      {formatVND(o.totalAmount)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {o.status === "PENDING" ? (
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => actOrder(o.orderCode, "confirm_paid")}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                          >
                            Duyệt
                          </button>
                          <button
                            type="button"
                            onClick={() => actOrder(o.orderCode, "cancel_order")}
                            className="rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-100"
                          >
                            Hủy
                          </button>
                        </div>
                      ) : o.status === "PAID" ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Đã mở khóa
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                          <XCircle className="h-3.5 w-3.5" />
                          Đã hủy
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ================= 4. VOUCHERS PANEL =================
export function AdminVouchersPanel({
  vouchers,
  adminHeaders,
  onRefresh,
}: {
  vouchers: VoucherRecord[];
  adminHeaders: Record<string, string>;
  onRefresh: () => Promise<void>;
}) {
  const { pushToast } = useLibrary();
  const [code, setCode] = useState("");
  const [type, setType] = useState<"percent" | "amount">("percent");
  const [value, setValue] = useState(10);
  const [minOrder, setMinOrder] = useState(0);
  const [description, setDescription] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/vouchers", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...adminHeaders },
      body: JSON.stringify({
        code,
        percent: type === "percent" ? value : undefined,
        amount: type === "amount" ? value : undefined,
        minOrder,
        active: true,
        description,
      }),
    });
    if (res.ok) {
      setCode("");
      setDescription("");
      pushToast({ title: "Đã lưu mã giảm giá", variant: "success" });
      await onRefresh();
    }
  };

  const toggleVoucher = async (v: VoucherRecord) => {
    await fetch("/api/admin/vouchers", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...adminHeaders },
      body: JSON.stringify({ ...v, active: !v.active }),
    });
    await onRefresh();
  };

  const removeVoucher = async (c: string) => {
    await fetch(`/api/admin/vouchers?code=${encodeURIComponent(c)}`, {
      method: "DELETE",
      headers: adminHeaders,
    });
    pushToast({ title: `Đã xóa mã ${c}`, variant: "info" });
    await onRefresh();
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <form
        onSubmit={handleCreate}
        className="xl:col-span-5 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-blue-900/[0.07] space-y-3.5 h-fit"
      >
        <h2 className="font-display text-base font-bold text-slate-900">
          Tạo mã giảm giá mới
        </h2>
        <input
          type="text"
          required
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Mã voucher (VD: GIAM20)"
          className="min-h-[42px] w-full rounded-xl bg-slate-50 px-3.5 font-mono text-sm uppercase ring-1 ring-slate-200"
        />
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Loại giảm giá
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as "percent" | "amount")}
              className="min-h-[42px] w-full rounded-xl bg-slate-50 px-3 text-xs font-semibold ring-1 ring-slate-200"
            >
              <option value="percent">Giảm theo %</option>
              <option value="amount">Giảm tiền mặt (VNĐ)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {type === "percent" ? "Phần trăm giảm (%)" : "Số tiền giảm (đ)"}
            </label>
            <input
              type="number"
              min={1}
              required
              value={value}
              onChange={(e) => setValue(Number(e.target.value))}
              className="min-h-[42px] w-full rounded-xl bg-slate-50 px-3 font-mono text-xs font-bold ring-1 ring-slate-200"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Đơn hàng tối thiểu (đ)
          </label>
          <input
            type="number"
            min={0}
            step={1000}
            value={minOrder}
            onChange={(e) => setMinOrder(Number(e.target.value))}
            placeholder="0 = không giới hạn"
            className="min-h-[42px] w-full rounded-xl bg-slate-50 px-3.5 font-mono text-xs ring-1 ring-slate-200"
          />
        </div>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Mô tả ngắn ưu đãi"
          className="min-h-[42px] w-full rounded-xl bg-slate-50 px-3.5 text-xs ring-1 ring-slate-200"
        />
        <button
          type="submit"
          className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 text-xs font-bold text-white hover:bg-blue-700"
        >
          <Tag className="h-4 w-4" />
          Lưu mã giảm giá
        </button>
      </form>

      <div className="xl:col-span-7 space-y-3">
        {vouchers.map((v) => (
          <div
            key={v.code}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-blue-900/[0.07]"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-mono text-xs font-extrabold text-blue-700 ring-1 ring-blue-200">
                  {v.code}
                </span>
                <span className="font-mono text-sm font-bold text-slate-900">
                  {v.percent ? `-${v.percent}%` : `-${formatVND(v.amount || 0)}`}
                </span>
                {v.minOrder ? (
                  <span className="text-[11px] text-slate-400">
                    Đơn từ {formatVND(v.minOrder)}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs text-slate-500">{v.description}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleVoucher(v)}
                className={cn(
                  "min-h-[34px] rounded-xl px-3 text-xs font-bold transition",
                  v.active
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                    : "bg-slate-100 text-slate-500"
                )}
              >
                {v.active ? "Đang bật" : "Đã tắt"}
              </button>
              <button
                type="button"
                onClick={() => removeVoucher(v.code)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ================= 5. USERS & ROLES PANEL =================
export function AdminUsersPanel({
  users,
  orders,
  adminHeaders,
  onRefresh,
}: {
  users: SafeUser[];
  orders: OrderRecord[];
  adminHeaders: Record<string, string>;
  onRefresh: () => Promise<void>;
}) {
  const { pushToast } = useLibrary();
  const [walletModalUser, setWalletModalUser] = useState<SafeUser | null>(null);
  const [walletMode, setWalletMode] = useState<"add" | "sub">("add");
  const [walletAmount, setWalletAmount] = useState("100000");
  const [walletNote, setWalletNote] = useState("");
  const [walletBusy, setWalletBusy] = useState(false);

  const updateUser = async (
    userId: string,
    patch: { role?: "ADMIN" | "USER"; blocked?: boolean }
  ) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...adminHeaders },
      body: JSON.stringify({ userId, ...patch }),
    });
    if (res.ok) {
      pushToast({ title: "Đã cập nhật quyền người dùng", variant: "success" });
      await onRefresh();
    }
  };

  const openWalletModal = (user: SafeUser) => {
    setWalletModalUser(user);
    setWalletMode("add");
    setWalletAmount("100000");
    setWalletNote("");
  };

  const submitWalletAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletModalUser) return;
    const rawAmount = Math.round(Number(walletAmount.replace(/[^\d]/g, "")));
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
      pushToast({
        title: "Số tiền không hợp lệ",
        description: "Vui lòng nhập số tiền lớn hơn 0đ.",
        variant: "error",
      });
      return;
    }

    const delta = walletMode === "add" ? rawAmount : -rawAmount;
    setWalletBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...adminHeaders },
        body: JSON.stringify({
          userId: walletModalUser.id,
          walletDelta: delta,
          walletNote:
            walletNote.trim() ||
            (walletMode === "add"
              ? "Admin cộng số dư ví"
              : "Admin điều chỉnh trừ số dư ví"),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast({
          title: "Không thể cập nhật số dư ví",
          description: data.error || "Vui lòng thử lại.",
          variant: "error",
        });
        return;
      }

      pushToast({
        title:
          walletMode === "add"
            ? `Đã cộng ${formatRevenueVND(rawAmount)}`
            : `Đã trừ ${formatRevenueVND(rawAmount)}`,
        description: `Số dư mới của ${walletModalUser.name}: ${formatRevenueVND(
          data.user?.walletBalance ?? 0
        )}`,
        variant: "success",
      });
      setWalletModalUser(null);
      await onRefresh();
    } finally {
      setWalletBusy(false);
    }
  };

  return (
    <>
      <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-blue-900/[0.07]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-blue-50/50 text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Người dùng</th>
                <th className="px-5 py-3.5">Phương thức</th>
                <th className="px-5 py-3.5">Vai trò</th>
                <th className="px-5 py-3.5 text-right">Số dư ví</th>
                <th className="px-5 py-3.5 text-right">Đơn đã mua</th>
                <th className="px-5 py-3.5 text-right">Quản lý</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const paidCount = orders.filter(
                  (o) =>
                    o.status === "PAID" &&
                    o.customerEmail.toLowerCase() === u.email.toLowerCase()
                ).length;
                const balance = u.walletBalance || 0;
                return (
                  <tr key={u.id} className="hover:bg-blue-50/30">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-sky-500 text-xs font-bold text-white">
                          {u.name.charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <p className="font-bold text-slate-900">{u.name}</p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {u.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          u.provider === "google"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-slate-100 text-slate-600"
                        )}
                      >
                        {u.provider === "google" ? "Google" : "Email"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            "rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                            u.role === "ADMIN"
                              ? "bg-blue-600 text-white"
                              : "bg-slate-100 text-slate-600"
                          )}
                        >
                          {u.role}
                        </span>
                        {u.blocked && (
                          <span className="rounded-md bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                            Đã khóa
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-lg px-2 py-0.5 font-mono text-xs font-bold tabular-nums",
                          balance > 0
                            ? "bg-emerald-50 text-emerald-700"
                            : "text-slate-500"
                        )}
                      >
                        {formatRevenueVND(balance)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-bold tabular-nums text-slate-800">
                      {paidCount}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openWalletModal(u)}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100 active:scale-[0.98]"
                        >
                          <Wallet className="h-3.5 w-3.5" />
                          Ví
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateUser(u.id, {
                              role: u.role === "ADMIN" ? "USER" : "ADMIN",
                            })
                          }
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 transition hover:bg-blue-100 active:scale-[0.98]"
                        >
                          {u.role === "ADMIN" ? (
                            <>
                              <ShieldOff className="h-3.5 w-3.5" />
                              Gỡ Admin
                            </>
                          ) : (
                            <>
                              <Shield className="h-3.5 w-3.5" />
                              Cấp Admin
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateUser(u.id, { blocked: !u.blocked })
                          }
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-600 active:scale-[0.98]"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          {u.blocked ? "Mở khóa" : "Khóa"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Wallet Adjustment Modal */}
      {walletModalUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm"
          onClick={() => !walletBusy && setWalletModalUser(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-blue-900/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                  Điều chỉnh ví số dư
                </p>
                <h3 className="mt-1 text-lg font-bold leading-tight text-slate-900">
                  {walletModalUser.name}
                </h3>
                <p className="font-mono text-xs text-slate-500">
                  {walletModalUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => !walletBusy && setWalletModalUser(null)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Đóng"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 ring-1 ring-slate-900/5">
              <span className="text-xs font-medium text-slate-500">
                Số dư hiện tại
              </span>
              <span className="font-mono text-base font-bold tabular-nums text-emerald-700">
                {formatRevenueVND(walletModalUser.walletBalance || 0)}
              </span>
            </div>

            <form onSubmit={submitWalletAdjust} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setWalletMode("add")}
                  className={cn(
                    "inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition",
                    walletMode === "add"
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Cộng số dư
                </button>
                <button
                  type="button"
                  onClick={() => setWalletMode("sub")}
                  className={cn(
                    "inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition",
                    walletMode === "sub"
                      ? "bg-rose-600 text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <Minus className="h-3.5 w-3.5" />
                  Trừ số dư
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Mức nhanh
                </label>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {[50000, 100000, 200000, 500000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setWalletAmount(String(preset))}
                      className={cn(
                        "min-h-[38px] rounded-xl font-mono text-xs font-bold tabular-nums transition ring-1",
                        Number(walletAmount) === preset
                          ? "bg-blue-600 text-white ring-blue-600"
                          : "bg-white text-slate-700 ring-slate-200 hover:bg-blue-50 hover:text-blue-700"
                      )}
                    >
                      {preset / 1000}k
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Số tiền (VNĐ)
                </label>
                <input
                  type="number"
                  min={1000}
                  step={1000}
                  value={walletAmount}
                  onChange={(e) => setWalletAmount(e.target.value)}
                  className="mt-1.5 w-full min-h-[44px] rounded-xl bg-slate-50 px-3.5 font-mono text-sm font-bold tabular-nums text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Ghi chú giao dịch
                </label>
                <input
                  type="text"
                  value={walletNote}
                  onChange={(e) => setWalletNote(e.target.value)}
                  placeholder="VD: Thưởng nạp lần đầu / Hoàn tiền đơn..."
                  className="mt-1.5 w-full min-h-[44px] rounded-xl bg-slate-50 px-3.5 text-sm text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={walletBusy}
                  onClick={() => setWalletModalUser(null)}
                  className="min-h-[44px] rounded-xl bg-slate-100 px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={walletBusy}
                  className={cn(
                    "inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-xs font-bold text-white shadow-sm transition active:scale-[0.98] disabled:opacity-60",
                    walletMode === "add"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-rose-600 hover:bg-rose-700"
                  )}
                >
                  {walletBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Wallet className="h-4 w-4" />
                  )}
                  {walletMode === "add" ? "Xác nhận cộng ví" : "Xác nhận trừ ví"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

// ================= 6. REQUESTS PANEL =================
export function AdminRequestsPanel({
  requests,
  adminHeaders,
  onRefresh,
}: {
  requests: ResourceRequestRecord[];
  adminHeaders: Record<string, string>;
  onRefresh: () => Promise<void>;
}) {
  const { pushToast } = useLibrary();

  const setStatus = async (id: string, status: ResourceRequestRecord["status"]) => {
    const res = await fetch("/api/admin/requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...adminHeaders },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      pushToast({ title: "Đã cập nhật trạng thái", variant: "success" });
      await onRefresh();
    }
  };

  const remove = async (id: string) => {
    await fetch(`/api/admin/requests?id=${id}`, {
      method: "DELETE",
      headers: adminHeaders,
    });
    pushToast({ title: "Đã xóa yêu cầu", variant: "info" });
    await onRefresh();
  };

  return (
    <div className="space-y-3">
      {requests.length === 0 ? (
        <div className="rounded-3xl bg-white p-12 text-center text-sm text-slate-500 ring-1 ring-blue-900/[0.07]">
          Chưa có yêu cầu đặt làm học liệu nào.
        </div>
      ) : (
        requests.map((r) => (
          <div
            key={r.id}
            className="flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-blue-900/[0.07] sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-700">
                  {r.level === "thpt" ? "THPT · KNTT" : "Slide Đại học"}
                </span>
                <span className="font-mono text-xs font-semibold text-slate-600">
                  {r.contact}
                </span>
              </div>
              <h3 className="mt-1.5 text-sm font-bold text-slate-900">{r.title}</h3>
              {r.details && (
                <p className="mt-0.5 text-xs text-slate-500">{r.details}</p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <select
                value={r.status}
                onChange={(e) =>
                  setStatus(r.id, e.target.value as ResourceRequestRecord["status"])
                }
                className="h-9 rounded-xl bg-blue-50/70 px-3 text-xs font-semibold text-blue-800 ring-1 ring-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="NEW">Mới nhận</option>
                <option value="IN_PROGRESS">Đang soạn</option>
                <option value="DONE">Đã xong</option>
              </select>
              <button
                type="button"
                onClick={() => remove(r.id)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

// ================= 7. SETTINGS & INTEGRATIONS PANEL =================
export function AdminSettingsPanel({
  siteConfig,
  payosConfigured,
  googleOAuthConfigured,
  adminHeaders,
  onRefresh,
}: {
  siteConfig: SiteConfig;
  payosConfigured: boolean;
  googleOAuthConfigured: boolean;
  adminHeaders: Record<string, string>;
  onRefresh: () => Promise<void>;
}) {
  const { pushToast } = useLibrary();
  const [cfg, setCfg] = useState<SiteConfig>(siteConfig);
  const [saving, setSaving] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...adminHeaders },
        body: JSON.stringify(cfg),
      });
      if (res.ok) {
        pushToast({ title: "Đã lưu cấu hình website", variant: "success" });
        await onRefresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const copyUrl = (key: string, suffix: string) => {
    navigator.clipboard.writeText(`${window.location.origin}${suffix}`);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <form
        onSubmit={handleSave}
        className="xl:col-span-5 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-blue-900/[0.07] space-y-4 h-fit"
      >
        <h2 className="font-display text-base font-bold text-slate-900">
          Thông tin thương hiệu & hỗ trợ
        </h2>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Tên thương hiệu
          </label>
          <input
            type="text"
            value={cfg.brandName}
            onChange={(e) => setCfg({ ...cfg, brandName: e.target.value })}
            className="min-h-[42px] w-full rounded-xl bg-slate-50 px-3.5 text-sm ring-1 ring-slate-200"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Email hỗ trợ
          </label>
          <input
            type="email"
            value={cfg.supportEmail}
            onChange={(e) => setCfg({ ...cfg, supportEmail: e.target.value })}
            className="min-h-[42px] w-full rounded-xl bg-slate-50 px-3.5 text-sm ring-1 ring-slate-200"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Số Zalo
            </label>
            <input
              type="text"
              value={cfg.supportZalo}
              onChange={(e) => setCfg({ ...cfg, supportZalo: e.target.value })}
              className="min-h-[42px] w-full rounded-xl bg-slate-50 px-3 text-sm ring-1 ring-slate-200"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Hotline
            </label>
            <input
              type="text"
              value={cfg.hotline}
              onChange={(e) => setCfg({ ...cfg, hotline: e.target.value })}
              className="min-h-[42px] w-full rounded-xl bg-slate-50 px-3 text-sm ring-1 ring-slate-200"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-xs font-bold text-white hover:bg-blue-700"
        >
          <Save className="h-4 w-4" />
          {saving ? "Đang lưu..." : "Lưu cài đặt"}
        </button>
      </form>

      <div className="xl:col-span-7 space-y-4">
        {/* Google OAuth 2.0 Setup Card */}
        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-blue-900/[0.07] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-blue-600" />
              <h3 className="font-display text-sm font-bold text-slate-900">
                Kết nối Google OAuth 2.0 (Đăng nhập bằng Gmail)
              </h3>
            </div>
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                googleOAuthConfigured
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-amber-100 text-amber-800"
              )}
            >
              {googleOAuthConfigured ? "Đang chạy LIVE" : "Đang chạy Demo"}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Tạo OAuth Client ID tại Google Cloud Console, dán Redirect URI bên dưới và điền{" "}
            <code className="font-mono text-slate-700">GOOGLE_CLIENT_ID</code>,{" "}
            <code className="font-mono text-slate-700">GOOGLE_CLIENT_SECRET</code> vào{" "}
            <code className="font-mono text-slate-700">.env.local</code>.
          </p>
          <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 ring-1 ring-slate-200">
            <code className="truncate font-mono text-xs text-slate-800">
              /api/auth/google/callback
            </code>
            <button
              type="button"
              onClick={() => copyUrl("google", "/api/auth/google/callback")}
              className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-blue-600"
            >
              {copiedKey === "google" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedKey === "google" ? "Đã chép" : "Chép URI"}
            </button>
          </div>
        </div>

        {/* PayOS Setup Card */}
        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-blue-900/[0.07] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-blue-600" />
              <h3 className="font-display text-sm font-bold text-slate-900">
                Kết nối Thanh toán PayOS (VietQR Tự động)
              </h3>
            </div>
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                payosConfigured
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-amber-100 text-amber-800"
              )}
            >
              {payosConfigured ? "Đang chạy LIVE" : "Đang chạy Demo"}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Dán 3 khóa <code className="font-mono text-slate-700">PAYOS_CLIENT_ID</code>,{" "}
            <code className="font-mono text-slate-700">PAYOS_API_KEY</code>,{" "}
            <code className="font-mono text-slate-700">PAYOS_CHECKSUM_KEY</code> từ{" "}
            <strong>my.payos.vn</strong> vào <code className="font-mono">.env.local</code>.
          </p>
          <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 ring-1 ring-slate-200">
            <code className="truncate font-mono text-xs text-slate-800">
              /api/payos/webhook
            </code>
            <button
              type="button"
              onClick={() => copyUrl("payos", "/api/payos/webhook")}
              className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-blue-600"
            >
              {copiedKey === "payos" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedKey === "payos" ? "Đã chép" : "Chép Webhook"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
