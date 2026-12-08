"use client";

import React from "react";
import type { CoverTheme, SlidePreviewFrame } from "@/types/library";
import { cn } from "@/lib/utils";

const MODERN_BLUE_PALETTES: Record<
  CoverTheme,
  {
    bg: string;
    orbA: string;
    orbB: string;
    ink: string;
    muted: string;
    badge: string;
    accentHex: string;
    accentSoftHex: string;
    glassPanel: string;
    dark: boolean;
  }
> = {
  blue: {
    bg: "bg-gradient-to-br from-[#1E40AF] via-[#2563EB] to-[#0284C7]",
    orbA: "bg-sky-300/30",
    orbB: "bg-indigo-400/25",
    ink: "text-white",
    muted: "text-blue-100/85",
    badge: "bg-white/15 text-white ring-1 ring-white/25",
    accentHex: "#7DD3FC",
    accentSoftHex: "rgba(255,255,255,0.22)",
    glassPanel: "bg-white/12 ring-1 ring-white/20 backdrop-blur-md",
    dark: true,
  },
  navy: {
    bg: "bg-gradient-to-br from-[#071327] via-[#0D254C] to-[#153E75]",
    orbA: "bg-cyan-400/25",
    orbB: "bg-blue-500/25",
    ink: "text-white",
    muted: "text-sky-200/80",
    badge: "bg-sky-400/15 text-sky-200 ring-1 ring-sky-300/25",
    accentHex: "#38BDF8",
    accentSoftHex: "rgba(56,189,248,0.22)",
    glassPanel: "bg-white/[0.08] ring-1 ring-white/15 backdrop-blur-md",
    dark: true,
  },
  indigo: {
    bg: "bg-gradient-to-br from-[#172554] via-[#1D4ED8] to-[#4338CA]",
    orbA: "bg-blue-300/25",
    orbB: "bg-violet-400/25",
    ink: "text-white",
    muted: "text-indigo-100/85",
    badge: "bg-white/15 text-blue-50 ring-1 ring-white/25",
    accentHex: "#93C5FD",
    accentSoftHex: "rgba(147,197,253,0.24)",
    glassPanel: "bg-white/10 ring-1 ring-white/20 backdrop-blur-md",
    dark: true,
  },
  emerald: {
    bg: "bg-gradient-to-br from-[#0B3B49] via-[#0369A1] to-[#0D9488]",
    orbA: "bg-teal-300/25",
    orbB: "bg-sky-300/25",
    ink: "text-white",
    muted: "text-cyan-100/85",
    badge: "bg-white/15 text-cyan-50 ring-1 ring-white/25",
    accentHex: "#5EEAD4",
    accentSoftHex: "rgba(94,234,212,0.24)",
    glassPanel: "bg-white/12 ring-1 ring-white/20 backdrop-blur-md",
    dark: true,
  },
  amber: {
    bg: "bg-gradient-to-br from-[#EFF6FF] via-[#DBEAFE] to-[#E0F2FE]",
    orbA: "bg-blue-400/20",
    orbB: "bg-sky-400/25",
    ink: "text-[#0F172A]",
    muted: "text-[#334155]",
    badge: "bg-blue-600/10 text-blue-700 ring-1 ring-blue-600/20",
    accentHex: "#2563EB",
    accentSoftHex: "rgba(37,99,235,0.18)",
    glassPanel: "bg-white/80 ring-1 ring-blue-600/12 shadow-sm backdrop-blur-md",
    dark: false,
  },
  rose: {
    bg: "bg-gradient-to-br from-[#EEF2FF] via-[#E0E7FF] to-[#DBEAFE]",
    orbA: "bg-indigo-400/20",
    orbB: "bg-blue-400/20",
    ink: "text-[#0F172A]",
    muted: "text-[#334155]",
    badge: "bg-indigo-600/10 text-indigo-700 ring-1 ring-indigo-600/20",
    accentHex: "#3B82F6",
    accentSoftHex: "rgba(59,130,246,0.2)",
    glassPanel: "bg-white/80 ring-1 ring-indigo-600/12 shadow-sm backdrop-blur-md",
    dark: false,
  },
  slate: {
    bg: "bg-gradient-to-br from-[#F0F7FF] via-[#E6F0FD] to-[#D8E8FC]",
    orbA: "bg-blue-500/15",
    orbB: "bg-cyan-400/20",
    ink: "text-[#0F172A]",
    muted: "text-[#334155]",
    badge: "bg-blue-700/10 text-blue-800 ring-1 ring-blue-700/15",
    accentHex: "#1D4ED8",
    accentSoftHex: "rgba(29,78,216,0.18)",
    glassPanel: "bg-white/85 ring-1 ring-blue-900/10 shadow-sm backdrop-blur-md",
    dark: false,
  },
};

function ModernGlassGraphic({
  theme,
  layout,
}: {
  theme: CoverTheme;
  layout: SlidePreviewFrame["layout"];
}) {
  const p = MODERN_BLUE_PALETTES[theme] || MODERN_BLUE_PALETTES.blue;

  if (theme === "blue" || layout === "formula") {
    return (
      <div className={cn("relative h-full w-full rounded-2xl p-3 flex items-center justify-center overflow-hidden", p.glassPanel)}>
        <svg viewBox="0 0 200 130" fill="none" className="h-full w-full" aria-hidden="true">
          <line x1="16" y1="106" x2="186" y2="106" stroke={p.accentSoftHex} strokeWidth="1.2" />
          <line x1="36" y1="14" x2="36" y2="118" stroke={p.accentSoftHex} strokeWidth="1.2" />
          <path
            d="M22 98 C 54 98, 66 26, 102 58 C 138 90, 152 20, 184 18"
            stroke={p.accentHex}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="80" cy="48" r="5" fill={p.accentHex} />
          <circle cx="132" cy="70" r="4.5" fill="#FFFFFF" />
        </svg>
      </div>
    );
  }

  if (theme === "indigo" || layout === "chart") {
    return (
      <div className={cn("relative h-full w-full rounded-2xl p-3 flex items-center justify-center overflow-hidden", p.glassPanel)}>
        <svg viewBox="0 0 200 130" fill="none" className="h-full w-full" aria-hidden="true">
          <rect x="22" y="74" width="22" height="40" rx="6" fill={p.accentHex} fillOpacity="0.35" />
          <rect x="56" y="52" width="22" height="62" rx="6" fill={p.accentHex} fillOpacity="0.55" />
          <rect x="90" y="62" width="22" height="52" rx="6" fill={p.accentHex} fillOpacity="0.45" />
          <rect x="124" y="34" width="22" height="80" rx="6" fill={p.accentHex} fillOpacity="0.8" />
          <rect x="158" y="18" width="22" height="96" rx="6" fill={p.accentHex} />
        </svg>
      </div>
    );
  }

  if (theme === "emerald") {
    return (
      <div className={cn("relative h-full w-full rounded-2xl p-3 flex items-center justify-center overflow-hidden", p.glassPanel)}>
        <svg viewBox="0 0 200 130" fill="none" className="h-full w-full" aria-hidden="true">
          <circle cx="100" cy="65" r="44" stroke={p.accentSoftHex} strokeWidth="1.4" />
          <ellipse cx="100" cy="65" rx="62" ry="22" transform="rotate(-24 100 65)" stroke={p.accentHex} strokeWidth="2.2" />
          <ellipse cx="100" cy="65" rx="62" ry="22" transform="rotate(32 100 65)" stroke={p.accentHex} strokeOpacity="0.55" strokeWidth="1.6" />
          <circle cx="100" cy="65" r="8" fill={p.accentHex} />
        </svg>
      </div>
    );
  }

  // Modern Glass Bento UI Mockup inside slide
  return (
    <div className={cn("relative h-full w-full rounded-2xl p-3 flex items-center justify-center overflow-hidden", p.glassPanel)}>
      <svg viewBox="0 0 200 130" fill="none" className="h-full w-full" aria-hidden="true">
        <rect x="18" y="18" width="76" height="44" rx="10" fill={p.accentHex} fillOpacity="0.22" stroke={p.accentSoftHex} />
        <rect x="104" y="18" width="78" height="94" rx="10" fill={p.accentHex} fillOpacity="0.85" />
        <rect x="18" y="70" width="76" height="42" rx="10" fill={p.accentSoftHex} />
        <path d="M120 82 L138 62 L152 72 L168 46" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="168" cy="46" r="4" fill="#FFFFFF" />
      </svg>
    </div>
  );
}

interface SlideVisualProps {
  frame: SlidePreviewFrame;
  compact?: boolean;
  watermark?: boolean;
  className?: string;
}

export function SlideVisual({
  frame,
  compact = false,
  watermark = false,
  className,
}: SlideVisualProps) {
  if (frame.imageUrl) {
    return (
      <div
        className={cn(
          "relative aspect-video w-full overflow-hidden bg-blue-50 select-none",
          className
        )}
      >
        <img
          src={frame.imageUrl}
          alt={frame.title}
          className="h-full w-full object-cover"
        />
        {watermark && (
          <span className="pointer-events-none absolute right-4 bottom-4 rounded-lg bg-slate-900/45 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-white/90 uppercase backdrop-blur-md">
            Học Liệu Số · Preview
          </span>
        )}
      </div>
    );
  }

  const p = MODERN_BLUE_PALETTES[frame.theme] || MODERN_BLUE_PALETTES.blue;

  // COMPACT CARD ARTWORK — High-Modern Glass Keynote Look
  if (compact) {
    const shortTag = frame.tag ? frame.tag.split("·")[0].trim() : "SLIDE HD";
    return (
      <div
        className={cn(
          "relative aspect-video w-full overflow-hidden select-none p-4 sm:p-5 flex flex-col justify-between",
          p.bg,
          className
        )}
      >
        {/* Ambient luminous orbs */}
        <div
          className={cn(
            "pointer-events-none absolute -top-12 -right-10 h-36 w-36 rounded-full blur-2xl",
            p.orbA
          )}
        />
        <div
          className={cn(
            "pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full blur-2xl",
            p.orbB
          )}
        />

        {/* Top micro pill */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider uppercase",
              p.badge
            )}
          >
            {shortTag}
          </span>
          <div className="flex items-center gap-1 opacity-75">
            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
            <span
              className="h-1.5 w-4 rounded-full"
              style={{ backgroundColor: p.accentHex }}
            />
          </div>
        </div>

        {/* Centerpiece: Bold Modern Title + 3D Glass Visual Widget */}
        <div className="relative z-10 grid grid-cols-12 items-center gap-3 flex-1 py-1">
          <div className="col-span-7 pr-1">
            <h4
              className={cn(
                "font-display text-[15px] sm:text-[17px] font-bold leading-[1.18] tracking-tight line-clamp-3",
                p.ink
              )}
            >
              {frame.title}
            </h4>
          </div>
          <div className="col-span-5 h-24 sm:h-28">
            <ModernGlassGraphic theme={frame.theme} layout={frame.layout} />
          </div>
        </div>

        {/* Subtle bottom chrome line */}
        <div className="relative z-10 h-1 w-10 rounded-full opacity-60" style={{ backgroundColor: p.accentHex }} />
      </div>
    );
  }

  // FULL INTERACTIVE STAGE PREVIEW
  return (
    <div
      className={cn(
        "relative aspect-video w-full overflow-hidden select-none px-14 py-8 sm:px-16 sm:py-10 flex flex-col justify-between",
        p.bg,
        className
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full blur-3xl",
          p.orbA
        )}
      />
      <div
        className={cn(
          "pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full blur-3xl",
          p.orbB
        )}
      />

      {/* Top Stage Header */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <span
          className={cn(
            "inline-flex items-center rounded-full px-3 py-1 font-mono text-[10px] font-semibold tracking-wider uppercase",
            p.badge
          )}
        >
          {frame.tag || "SLIDE PREVIEW"}
        </span>
      </div>

      {/* Main Slide Body */}
      <div className="relative z-10 flex-1 flex flex-col justify-center py-4">
        {frame.layout === "cover" ? (
          <div className="grid grid-cols-12 items-center gap-6">
            <div className="col-span-7 space-y-3">
              <h4
                className={cn(
                  "font-display text-2xl sm:text-4xl font-bold leading-[1.12] tracking-tight",
                  p.ink
                )}
              >
                {frame.title}
              </h4>
              {frame.subtitle && (
                <p className={cn("text-xs sm:text-sm leading-relaxed max-w-md", p.muted)}>
                  {frame.subtitle}
                </p>
              )}
              {frame.highlight && (
                <span className={cn("inline-block rounded-xl px-3 py-1.5 font-mono text-xs font-semibold", p.badge)}>
                  {frame.highlight}
                </span>
              )}
            </div>
            <div className="col-span-5 h-44 sm:h-52">
              <ModernGlassGraphic theme={frame.theme} layout={frame.layout} />
            </div>
          </div>
        ) : frame.layout === "chart" ? (
          <div className="space-y-6">
            <h4 className={cn("font-display text-xl sm:text-3xl font-bold tracking-tight", p.ink)}>
              {frame.title}
            </h4>
            <div className="grid grid-cols-3 gap-4">
              {(frame.metrics || [
                { label: "Mẫu khảo sát", value: "n = 420" },
                { label: "Độ tin cậy", value: "0.89" },
                { label: "Hiệu quả", value: "+68%" },
              ]).map((m, i) => (
                <div key={i} className={cn("rounded-2xl p-4 sm:p-5", p.glassPanel)}>
                  <div className={cn("text-[11px] font-medium", p.muted)}>
                    {m.label}
                  </div>
                  <div className={cn("mt-2 font-mono text-xl sm:text-3xl font-bold tabular-nums", p.ink)}>
                    {m.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : frame.layout === "formula" ? (
          <div className="space-y-5">
            <h4 className={cn("font-display text-xl sm:text-3xl font-bold tracking-tight", p.ink)}>
              {frame.title}
            </h4>
            {frame.highlight && (
              <div className={cn("rounded-2xl px-6 py-4 font-mono text-sm sm:text-lg font-semibold text-center", p.glassPanel, p.ink)}>
                {frame.highlight}
              </div>
            )}
            {frame.points && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {frame.points.slice(0, 2).map((pt, i) => (
                  <div key={i} className={cn("rounded-xl p-3.5 text-xs sm:text-sm leading-relaxed", p.glassPanel, p.muted)}>
                    {pt}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-12 items-center gap-6">
            <div className="col-span-8 space-y-3.5">
              <h4 className={cn("font-display text-xl sm:text-3xl font-bold tracking-tight", p.ink)}>
                {frame.title}
              </h4>
              <div className="space-y-2.5">
                {(frame.points || []).slice(0, 3).map((pt, i) => (
                  <div
                    key={i}
                    className={cn("flex items-baseline gap-3 rounded-xl px-4 py-2.5 text-xs sm:text-sm", p.glassPanel, p.ink)}
                  >
                    <span className="font-mono text-xs font-bold opacity-75">
                      0{i + 1}
                    </span>
                    <span className="leading-snug">{pt}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="col-span-4 h-40">
              <ModernGlassGraphic theme={frame.theme} layout={frame.layout} />
            </div>
          </div>
        )}
      </div>

      {/* Bottom Watermark */}
      <div className="relative z-10 flex items-center justify-between text-[10px]">
        <span className={cn("font-mono opacity-70", p.muted)}>16:9 FULL HD</span>
        {watermark && (
          <span className={cn("font-mono tracking-[0.16em] uppercase opacity-65", p.muted)}>
            Học Liệu Số · Xem trước
          </span>
        )}
      </div>
    </div>
  );
}
