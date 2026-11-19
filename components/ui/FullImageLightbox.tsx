"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

interface FullImageLightboxProps {
  open: boolean;
  images: string[];
  initialIndex?: number;
  title?: string;
  onClose: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3.5;

/**
 * Full-viewport image viewer with crisp fit-to-screen presentation,
 * interactive click/wheel/button zoom up to 350%, drag-to-pan, and keyboard controls.
 */
export function FullImageLightbox({
  open,
  images,
  initialIndex = 0,
  title = "Image preview",
  onClose,
}: FullImageLightboxProps) {
  const [mounted, setMounted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const offsetStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const movedDuringDragRef = useRef(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (open) {
      const safeIndex = Math.max(0, Math.min(initialIndex, images.length - 1));
      setCurrentIndex(safeIndex);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setIsDragging(false);
    }
  }, [open, initialIndex, images.length]);

  const resetZoom = useCallback(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  const zoomIn = useCallback(() => {
    setZoom((prev) => Math.min(MAX_ZOOM, Number((prev + 0.5).toFixed(2))));
  }, []);

  const zoomOut = useCallback(() => {
    setZoom((prev) => {
      const next = Math.max(MIN_ZOOM, Number((prev - 0.5).toFixed(2)));
      if (next <= 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const goToNext = useCallback(() => {
    if (images.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % images.length);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }, [images.length]);

  const goToPrev = useCallback(() => {
    if (images.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }, [images.length]);

  // Capture-phase keyboard controls so Escape / Arrows affect only this lightbox
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClose();
      } else if (e.key === "ArrowRight" && images.length > 1) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        goToNext();
      } else if (e.key === "ArrowLeft" && images.length > 1) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        goToPrev();
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        zoomIn();
      } else if (e.key === "-") {
        e.preventDefault();
        zoomOut();
      } else if (e.key === "0") {
        e.preventDefault();
        resetZoom();
      }
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
    };
  }, [open, images.length, onClose, goToNext, goToPrev, zoomIn, zoomOut, resetZoom]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    setZoom((prev) => {
      const next = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, Number((prev + delta).toFixed(2))),
      );
      if (next <= 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    if ((e.target as HTMLElement | null)?.closest("button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    movedDuringDragRef.current = false;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    offsetStartRef.current = { ...offset };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      movedDuringDragRef.current = true;
    }
    setOffset({
      x: offsetStartRef.current.x + dx,
      y: offsetStartRef.current.y + dy,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleImageClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (movedDuringDragRef.current) {
      movedDuringDragRef.current = false;
      return;
    }
    if (zoom > 1) {
      resetZoom();
    } else {
      setZoom(2);
    }
  };

  if (!mounted || !open || images.length === 0) return null;

  const activeSrc = images[currentIndex] || images[0];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Full-screen image viewer: ${title}`}
      className="pointer-events-auto fixed inset-0 z-[10050] flex h-[100dvh] w-screen flex-col bg-[#000C18]/94 text-white backdrop-blur-xl font-inter-tight animate-in fade-in-0 duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Top Floating Glass Control Bar */}
      <div
        className="relative z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#001427]/75 px-4 sm:px-6 backdrop-blur-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="truncate text-sm font-medium text-white/90">
            {title}
          </span>
          {images.length > 1 && (
            <span className="inline-flex h-6 shrink-0 items-center rounded-full bg-white/10 px-2.5 text-xs font-medium tabular-nums text-white/80">
              {currentIndex + 1} / {images.length}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={zoomOut}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Zoom out"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-[border-radius,background-color,transform] duration-200 hover:rounded-[12px] hover:bg-white/20 active:scale-95 disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
          >
            <ZoomOut className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={resetZoom}
            aria-label="Reset zoom"
            className="inline-flex h-9 min-w-[58px] items-center justify-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 text-xs font-semibold tabular-nums text-white transition-[border-radius,background-color,transform] duration-200 hover:rounded-[12px] hover:bg-white/20 active:scale-95 cursor-pointer"
          >
            {Math.round(zoom * 100)}%
            {zoom > 1 && <RotateCcw className="h-3 w-3 opacity-75" />}
          </button>

          <button
            type="button"
            onClick={zoomIn}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Zoom in"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-[border-radius,background-color,transform] duration-200 hover:rounded-[12px] hover:bg-white/20 active:scale-95 disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
          >
            <ZoomIn className="h-4 w-4" />
          </button>

          <div className="mx-1 h-5 w-px bg-white/15" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close full-screen image"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-[border-radius,background-color,transform] duration-200 hover:rounded-[12px] hover:bg-white/20 active:scale-95 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Full-Viewport Interactive Stage Container */}
      <div className="relative flex flex-1 overflow-hidden">
        {/* Pan & Wheel Surface */}
        <div
          className="relative flex flex-1 items-center justify-center overflow-hidden p-3 sm:p-6 select-none touch-none"
          onClick={(e) => {
            if (e.target === e.currentTarget && !movedDuringDragRef.current) {
              onClose();
            }
          }}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <img
            src={activeSrc}
            alt={title}
            draggable={false}
            onClick={handleImageClick}
            onDragStart={(e) => e.preventDefault()}
            style={{
              transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoom})`,
              transition: isDragging
                ? "none"
                : "transform 220ms cubic-bezier(0.2, 0, 0, 1)",
              cursor:
                zoom > 1 ? (isDragging ? "grabbing" : "grab") : "zoom-in",
            }}
            className="h-[calc(100dvh-96px)] w-[calc(100vw-24px)] sm:w-[calc(100vw-64px)] object-contain will-change-transform"
          />
        </div>

        {/* Floating Prev/Next Controls (sibling to pan surface so pointer capture never retargets clicks) */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                goToPrev();
              }}
              aria-label="Previous image"
              className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-30 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#001427]/85 text-white shadow-lg backdrop-blur-md transition-[border-radius,background-color,transform] duration-200 hover:rounded-[14px] hover:bg-[#001427] active:scale-95 cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                goToNext();
              }}
              aria-label="Next image"
              className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-30 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#001427]/85 text-white shadow-lg backdrop-blur-md transition-[border-radius,background-color,transform] duration-200 hover:rounded-[14px] hover:bg-[#001427] active:scale-95 cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        {/* Unobtrusive bottom hint pill */}
        <div className="pointer-events-none absolute bottom-4 left-1/2 z-20 -translate-x-1/2 rounded-full border border-white/10 bg-[#001427]/75 px-3.5 py-1 text-[11px] font-medium text-white/75 backdrop-blur-md">
          {zoom > 1
            ? "Drag to pan • Click image to reset"
            : "Click image or scroll to zoom"}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default FullImageLightbox;
