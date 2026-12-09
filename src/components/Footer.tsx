import React from "react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-blue-100/80 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <img
            src="/brand/logo-mark.png"
            alt="Thư viện học liệu số"
            className="h-9 w-9 object-contain"
          />
          <span className="font-display text-sm font-extrabold text-[#0A3D8F]">
            Thư viện <span className="text-blue-600">học liệu số</span>
          </span>
          <span className="hidden sm:inline text-slate-300">·</span>
          <span className="hidden sm:inline text-xs text-slate-500">
            hotro@hoclieuso.vn
          </span>
        </div>

        <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-slate-500">
          <Link href="/thpt" className="hover:text-blue-600 transition-colors">
            Kho THPT
          </Link>
          <Link href="/dai-hoc" className="hover:text-blue-600 transition-colors">
            Slide Đại học
          </Link>
          <Link href="/khac" className="hover:text-blue-600 transition-colors">
            Mục Khác
          </Link>
          <Link href="/tai-khoan/vi" className="hover:text-blue-600 transition-colors">
            Ví & Tài khoản
          </Link>
        </nav>

        <span className="text-xs text-slate-400">© 2026 Thư viện học liệu số</span>
      </div>
    </footer>
  );
}
