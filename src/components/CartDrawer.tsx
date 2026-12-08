"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingBag, Trash2, X } from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { formatVND } from "@/lib/utils";

export function CartDrawer() {
  const router = useRouter();
  const { cart, cartOpen, setCartOpen, removeFromCart, requireAuth } =
    useLibrary();

  if (!cartOpen) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.price, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-xs">
      <div
        className="fixed inset-0"
        onClick={() => setCartOpen(false)}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <ShoppingBag className="h-4 w-4" />
            </span>
            <h2 className="font-display text-base font-bold text-slate-900">
              Giỏ hàng ({cart.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Đóng"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-700">
                Giỏ hàng đang trống
              </p>
              <div className="mt-5 flex gap-2.5">
                <Link
                  href="/thpt"
                  onClick={() => setCartOpen(false)}
                  className="inline-flex min-h-[42px] items-center rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-blue-600/25 hover:bg-blue-700"
                >
                  THPT · KNTT
                </Link>
                <Link
                  href="/dai-hoc"
                  onClick={() => setCartOpen(false)}
                  className="inline-flex min-h-[42px] items-center rounded-xl bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                >
                  Slide Đại học
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-2xl bg-blue-50/45 p-3.5 ring-1 ring-blue-900/[0.06]"
                >
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/hoc-lieu/${item.slug}`}
                      onClick={() => setCartOpen(false)}
                      className="block text-sm font-semibold text-slate-900 hover:text-blue-600 line-clamp-2"
                    >
                      {item.title}
                    </Link>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-bold text-blue-600 tabular-nums">
                        {formatVND(item.price)}
                      </span>
                      <span>·</span>
                      <span>{item.formats.join(", ")}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.id)}
                    aria-label="Xóa"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-slate-100 bg-blue-50/30 px-6 py-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-600">Tổng cộng</span>
              <span className="font-mono text-xl font-bold text-blue-600 tabular-nums">
                {formatVND(subtotal)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setCartOpen(false);
                requireAuth(
                  () => router.push("/thanh-toan"),
                  "Đăng nhập bằng Google hoặc Email để thanh toán PayOS."
                );
              }}
              className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition hover:from-blue-500 hover:to-blue-600 active:scale-[0.98]"
            >
              Thanh toán PayOS VietQR
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
