"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Heart,
  LogIn,
  LogOut,
  Plus,
  Receipt,
  ShieldCheck,
  UserCircle2,
  Wallet,
} from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { cn, formatRevenueVND } from "@/lib/utils";

export function Header() {
  const { user, openAuthModal, logout, savedIds } = useLibrary();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const balance = user?.walletBalance || 0;

  return (
    <header className="sticky top-0 z-40 border-b border-blue-100/80 bg-white/85 backdrop-blur-xl shadow-[0_4px_24px_-8px_rgba(37,99,235,0.08)]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Official Brand Logo */}
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <img
            src="/brand/logo-mark.png"
            alt="Thư viện học liệu số"
            className="h-10 w-10 object-contain transition-transform duration-200 group-hover:scale-105"
          />
          <span className="font-display text-[15px] sm:text-base font-extrabold tracking-tight text-[#0A3D8F]">
            Thư viện <span className="text-blue-600">học liệu số</span>
          </span>
        </Link>

        {/* Right: Wallet + User Menu */}
        <div className="flex items-center gap-2">
          {user ? (
            <>
              {/* Quick Wallet Balance Pill */}
              <Link
                href="/tai-khoan?tab=wallet"
                title="Ví số dư & Nạp tiền"
                className="inline-flex min-h-[40px] sm:min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-emerald-50/90 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-600/15 transition hover:bg-emerald-100/80 active:scale-[0.98]"
              >
                <Wallet className="h-3.5 w-3.5 text-emerald-600" />
                <span className="font-mono tabular-nums">
                  {formatRevenueVND(balance)}
                </span>
                <span className="flex h-4 w-4 items-center justify-center rounded-md bg-emerald-600 text-white">
                  <Plus className="h-3 w-3" />
                </span>
              </Link>

              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  className="inline-flex min-h-[40px] sm:min-h-[42px] items-center gap-2 rounded-xl bg-blue-50/80 px-2.5 py-1.5 text-xs font-semibold text-slate-800 ring-1 ring-blue-500/15 transition hover:bg-blue-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="h-6 w-6 rounded-lg object-cover ring-1 ring-blue-900/10"
                    />
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-sky-500 text-[11px] font-bold text-white">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden sm:inline max-w-[120px] truncate">
                    {user.name}
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 text-slate-400 transition-transform",
                      menuOpen && "rotate-180"
                    )}
                  />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-68 overflow-hidden rounded-2xl bg-white p-1.5 shadow-xl ring-1 ring-blue-900/10 animate-fade-slide">
                    {/* User Identity + Live Balance Header */}
                    <div className="rounded-xl bg-gradient-to-br from-blue-50/90 to-sky-50/70 px-3.5 py-3 ring-1 ring-blue-500/10">
                      <p className="truncate text-xs font-bold text-slate-900">
                        {user.name}
                      </p>
                      <p className="truncate font-mono text-[11px] text-slate-500">
                        {user.email}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between border-t border-blue-200/50 pt-2">
                        <span className="text-[11px] font-medium text-slate-600">
                          Số dư ví
                        </span>
                        <span className="font-mono text-xs font-extrabold text-blue-700 tabular-nums">
                          {formatRevenueVND(balance)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-1.5 space-y-0.5">
                      <Link
                        href="/tai-khoan?tab=wallet"
                        onClick={() => setMenuOpen(false)}
                        className="flex min-h-[38px] items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                      >
                        <span className="flex items-center gap-2.5">
                          <Wallet className="h-4 w-4 text-emerald-600" />
                          Ví & Nạp số dư
                        </span>
                        <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          + Nạp
                        </span>
                      </Link>

                      <Link
                        href="/tai-khoan?tab=profile"
                        onClick={() => setMenuOpen(false)}
                        className="flex min-h-[38px] items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                      >
                        <UserCircle2 className="h-4 w-4 text-blue-600" />
                        Hồ sơ cá nhân
                      </Link>

                      <Link
                        href="/tai-khoan?tab=library"
                        onClick={() => setMenuOpen(false)}
                        className="flex min-h-[38px] items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                      >
                        <span className="flex items-center gap-2.5">
                          <Heart className="h-4 w-4 text-rose-500" />
                          Học liệu đã lưu
                        </span>
                        <span className="font-mono text-[11px] font-bold text-slate-400 tabular-nums">
                          {savedIds.length}
                        </span>
                      </Link>

                      <Link
                        href="/tai-khoan?tab=orders"
                        onClick={() => setMenuOpen(false)}
                        className="flex min-h-[38px] items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                      >
                        <Receipt className="h-4 w-4 text-blue-600" />
                        Lịch sử tải & Giao dịch
                      </Link>

                      <Link
                        href="/tai-khoan?tab=security"
                        onClick={() => setMenuOpen(false)}
                        className="flex min-h-[38px] items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                      >
                        <ShieldCheck className="h-4 w-4 text-blue-600" />
                        Bảo mật & Mật khẩu
                      </Link>

                      <div className="my-1 border-t border-slate-100" />

                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          logout();
                        }}
                        className="flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                      >
                        <LogOut className="h-4 w-4" />
                        Đăng xuất
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal("login")}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/25 transition hover:from-blue-500 hover:to-blue-600 active:scale-[0.98]"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Đăng nhập</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
