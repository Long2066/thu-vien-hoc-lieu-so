"use client";

import React, { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Maximize2,
  Minimize2,
} from "lucide-react";
import type { ResourceItem } from "@/types/library";
import { SlideVisual } from "./SlideVisual";
import { cn } from "@/lib/utils";

interface InteractiveDeckPreviewProps {
  resource: ResourceItem;
}

export function InteractiveDeckPreview({ resource }: InteractiveDeckPreviewProps) {
  const slides = resource.previewSlides;
  const [index, setIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);

  const goPrev = () => setIndex((i) => (i > 0 ? i - 1 : slides.length - 1));
  const goNext = () => setIndex((i) => (i < slides.length - 1 ? i + 1 : 0));

  useEffect(() => {
    setIndex(0);
  }, [resource.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        setIndex((i) => (i > 0 ? i - 1 : slides.length - 1));
      }
      if (e.key === "ArrowRight") {
        setIndex((i) => (i < slides.length - 1 ? i + 1 : 0));
      }
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [slides.length]);

  const current = slides[index] || slides[0];
  if (!current) return null;

  const viewerContent = (
    <div className="space-y-3.5">
      {/* Main Interactive Slide Frame */}
      <div className="group relative overflow-hidden rounded-2xl bg-slate-900 shadow-lg shadow-blue-900/10 ring-1 ring-blue-900/10">
        <SlideVisual frame={current} watermark />

        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Slide trước"
              className="absolute left-3 top-1/2 z-30 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl bg-white/90 text-blue-700 shadow-md ring-1 ring-slate-900/10 backdrop-blur-md transition hover:bg-white hover:scale-105 active:scale-95"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Slide tiếp theo"
              className="absolute right-3 top-1/2 z-30 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl bg-white/90 text-blue-700 shadow-md ring-1 ring-slate-900/10 backdrop-blur-md transition hover:bg-white hover:scale-105 active:scale-95"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        <div className="absolute right-3 top-3 z-30 flex items-center gap-1.5">
          <span className="rounded-xl bg-slate-900/75 px-2.5 py-1 font-mono text-[11px] font-semibold text-white backdrop-blur-md tabular-nums">
            {index + 1}/{slides.length}
          </span>
          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            aria-label={fullscreen ? "Thu nhỏ" : "Phóng to"}
            className="flex h-7 w-7 items-center justify-center rounded-xl bg-slate-900/75 text-white backdrop-blur-md transition hover:bg-blue-600"
          >
            {fullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Filmstrip Thumbnails */}
      <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
        {slides.map((s, idx) => {
          const isDarkThumb =
            s.theme === "blue" ||
            s.theme === "navy" ||
            s.theme === "indigo" ||
            s.theme === "emerald";
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setIndex(idx)}
              className={cn(
                "relative flex aspect-video w-32 shrink-0 flex-col justify-between overflow-hidden rounded-xl p-2.5 text-left transition-all",
                isDarkThumb
                  ? "bg-gradient-to-br from-[#172554] to-[#2563EB] text-white"
                  : "bg-gradient-to-br from-blue-50 to-sky-100 text-slate-900",
                idx === index
                  ? "ring-2 ring-blue-600 ring-offset-2 shadow-sm"
                  : "opacity-70 hover:opacity-100 ring-1 ring-blue-900/10"
              )}
            >
              {s.imageUrl ? (
                <img
                  src={s.imageUrl}
                  alt={s.title}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <>
                  <span className="font-mono text-[9px] font-semibold opacity-75">
                    0{idx + 1}
                  </span>
                  <span className="text-[10px] font-semibold leading-tight line-clamp-2">
                    {s.title}
                  </span>
                </>
              )}
            </button>
          );
        })}

        {resource.slideCount && resource.slideCount > slides.length && (
          <div className="flex aspect-video w-28 shrink-0 flex-col items-center justify-center rounded-xl border border-dashed border-blue-200 bg-blue-50/50 px-2 text-center">
            <Lock className="h-3.5 w-3.5 text-blue-500" />
            <span className="mt-1 font-mono text-[11px] font-bold text-blue-700">
              +{resource.slideCount - slides.length}
            </span>
          </div>
        )}
      </div>
    </div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 sm:p-8 backdrop-blur-sm">
        <div className="w-full max-w-5xl rounded-3xl bg-white p-4 sm:p-6 shadow-2xl">
          {viewerContent}
        </div>
      </div>
    );
  }

  return viewerContent;
}
