import React from "react";
import Link from "next/link";
import { BookMarked, Compass, GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";

export type StorefrontTabKey = "all" | "thpt" | "dai-hoc";

const TABS: {
  key: StorefrontTabKey;
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "all", href: "/", label: "Khám phá", icon: Compass },
  { key: "thpt", href: "/thpt", label: "THPT", icon: BookMarked },
  { key: "dai-hoc", href: "/dai-hoc", label: "Slide Đại học", icon: GraduationCap },
];

/** 3-tab switcher; mỗi tab là một đường dẫn thật (/, /thpt, /dai-hoc). */
export function StorefrontTabs({
  active,
  className,
}: {
  active: StorefrontTabKey;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn(
        "grid shrink-0 grid-cols-3 gap-1 rounded-xl bg-blue-50/80 p-1 ring-1 ring-blue-500/10",
        className
      )}
    >
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = tab.key === active;
        return (
          <Link
            key={tab.key}
            href={tab.href}
            role="tab"
            aria-selected={isActive}
            className={cn(
              "inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 active:scale-[0.98]",
              isActive
                ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md shadow-blue-600/25"
                : "text-slate-600 hover:text-blue-700"
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
