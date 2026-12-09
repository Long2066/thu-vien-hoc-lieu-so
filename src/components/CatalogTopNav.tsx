"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { StorefrontTabs, type StorefrontTabKey } from "./StorefrontTabs";

/** Hàng điều hướng đầu trang: nút Quay lại + 3 tab. */
export function CatalogTopNav({ active }: { active: StorefrontTabKey }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <Link
        href="/"
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white/90 px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-xs ring-1 ring-slate-900/10 transition hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 active:scale-[0.98]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Quay lại
      </Link>
      <StorefrontTabs active={active} className="bg-white/80" />
    </div>
  );
}
