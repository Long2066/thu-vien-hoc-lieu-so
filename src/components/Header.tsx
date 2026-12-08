"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  FolderHeart,
  LogIn,
  LogOut,
  Menu,
  ShoppingBag,
  X,
} from "lucide-react";
import { useLibrary } from "@/context/LibraryContext";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Khám phá" },
  { href: "/thpt", label: "THPT · KNTT" },
  { href: "/dai-hoc", label: "Slide Đại học" },
  { href: "/thu-vien-cua-toi", label: "Thư viện" },
];

export function Header() {
  const pathname = usePathname();
  const {
    user,
    openAuthModal,
    logout,
    cart,
    owned,
    setCartOpen,
  } = useLibrary();
  const [mobileOpen, setMobileOpen] = useState(false);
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

  return (
    <header className="sticky top-0 z-40 border-b border-blue-100/80 bg-white/80 backdrop-blur-xl shadow-[0_4px_24px_-8px_rgba(37,99,235,0.08)]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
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

        {/* Center Floating Nav Dock */}
        <nav
          className="hidden lg:flex items-center gap-1 rounded-full bg-slate-100/85 p-1 ring-1 ring-slate-200/75"
          aria-label="Điều hướng chính"
        >
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex min-h-[36px] shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all",
                  active
                    ? "bg-white text-blue-600 shadow-xs ring-1 ring-blue-500/10"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <span>{item.label}</span>
                {item.href === "/thu-vien-cua-toi" && owned.length > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-100 px-1 font-mono text-[10px] font-bold text-blue-700">
                    {owned.length}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right: Auth + Cart */}
        <div className="flex items-center gap-2">
          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-50/80 px-2.5 py-1.5 text-xs font-semibold text-slate-800 ring-1 ring-blue-500/15 transition hover:bg-blue-100/70"
              >
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="h-6 w-6 rounded-lg object-cover"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-sky-500 text-[11px] font-bold text-white">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="hidden sm:inline max-w-[110px] truncate">
                  {user.name}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl bg-white p-1.5 shadow-xl ring-1 ring-blue-900/10 animate-fade-slide">
                  <div className="border-b border-slate-100 px-3 py-2.5">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {user.name}
                    </p>
                    <p className="truncate font-mono text-[11px] text-slate-500">
                      {user.email}
                    </p>
                  </div>

                  <div className="py-1 space-y-0.5">
                    <Link
                      href="/thu-vien-cua-toi"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                    >
                      <FolderHeart className="h-4 w-4 text-blue-600" />
                      Thư viện của tôi ({owned.length})
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        logout();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Đăng xuất
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal("login")}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs ring-1 ring-slate-200 transition hover:bg-blue-50 hover:text-blue-700 hover:ring-blue-200 active:scale-[0.98]"
            >
              <LogIn className="h-3.5 w-3.5 text-blue-600" />
              <span>Đăng nhập</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="Mở giỏ hàng"
            className="inline-flex min-h-[42px] shrink-0 whitespace-nowrap items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/25 transition-all hover:from-blue-500 hover:to-blue-600 active:scale-[0.98]"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Giỏ hàng</span>
            {cart.length > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 font-mono text-[10px] font-bold text-blue-700">
                {cart.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Menu"
            className="inline-flex lg:hidden h-11 w-11 items-center justify-center rounded-xl text-slate-700 hover:bg-blue-50 hover:text-blue-600"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-blue-100 bg-white px-4 pb-4 pt-2 lg:hidden animate-fade-slide">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex min-h-[44px] items-center rounded-xl px-3.5 py-2.5 text-sm font-semibold",
                    active
                      ? "bg-blue-50 text-blue-600"
                      : "text-slate-700 hover:bg-slate-50"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
