import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ResourceKind } from "@/types/library";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatVND(amount: number): string {
  if (amount <= 0) return "Miễn phí";
  return new Intl.NumberFormat("vi-VN").format(amount) + "đ";
}

export function formatRevenueVND(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(Math.max(0, amount)) + "đ";
}

export function normalizeVietnamese(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function slugifyVietnamese(input: string): string {
  return normalizeVietnamese(input).replace(/\s+/g, "-");
}

export const RESOURCE_KIND_LABELS: Record<ResourceKind, string> = {
  slide: "Slide bài giảng",
  "giao-an": "Giáo án Word",
  "phieu-bai-tap": "Phiếu bài tập",
  "de-kiem-tra": "Đề kiểm tra",
  combo: "Combo trọn bộ",
};

export function getDiscountPercent(price: number, originalPrice?: number): number {
  if (!originalPrice || originalPrice <= price || price <= 0) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}
