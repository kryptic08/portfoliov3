"use client";

import { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import ImageWithFallback from "@/components/ImageWithFallback";
import { LnTopographyPattern } from "@/components/home/LnBrandPrimitives";
import { FullImageLightbox } from "@/components/ui/FullImageLightbox";
import type { Project } from "@/types/project";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Github,
  Layers,
  LayoutTemplate,
  X,
  ZoomIn,
} from "lucide-react";
import {
  fixUrl,
  getProjectImage,
  getProjectVideo,
  hasValidUrl,
} from "./project-utils";

const FULLSCREEN_SPRING = {
  type: "spring" as const,
  stiffness: 360,
  damping: 32,
  mass: 0.9,
};

const MICRO_BUTTON_SPRING = {
  type: "spring" as const,
  stiffness: 440,
  damping: 26,
};

const CONTENT_EASE: [number, number, number, number] = [0.2, 0, 0, 1];

interface ProjectDetailModalProps {
  project: Project | null;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  positionLabel?: string;
}

/**
 * Full-screen Material 3 project showcase with DOM-safe critically damped entrance,
 * editorial Instrument Serif + Inter Tight pairing, full uncropped media stage,
 * and click-to-zoom full-viewport image inspection.
 */
export default function ProjectDetailModal({
  project,
  onClose,
  onPrev,
  onNext,
  positionLabel,
}: ProjectDetailModalProps) {
  const [isImageZoomOpen, setIsImageZoomOpen] = useState(false);

  const mediaImage = project ? getProjectImage(project) : null;
  const mediaVideo = project ? getProjectVideo(project) : null;

  const validTags = (project?.tags || []).filter(
    (t) => t && t.trim().length > 0,
  );
  const validTech = (project?.technologies || []).filter(
    (t) => t && t.trim().length > 0,
  );

  // Close image zoom if project changes or modal closes
  useEffect(() => {
    setIsImageZoomOpen(false);
  }, [project]);

  useEffect(() => {
    if (!project || isImageZoomOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" && onPrev) {
        e.preventDefault();
        onPrev();
      } else if (e.key === "ArrowRight" && onNext) {
        e.preventDefault();
        onNext();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [project, isImageZoomOpen, onPrev, onNext]);

  return (
    <>
      <DialogPrimitive.Root
        open={Boolean(project)}
        onOpenChange={(open) => {
          if (!open && !isImageZoomOpen) {
            onClose();
          }
        }}
      >
        <AnimatePresence>
          {project && (
            <DialogPrimitive.Portal forceMount>
              <DialogPrimitive.Overlay forceMount asChild>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: CONTENT_EASE }}
                  className="fixed inset-0 z-[9998] bg-[var(--md-sys-color-surface)]/85 backdrop-blur-md"
                />
              </DialogPrimitive.Overlay>

              <DialogPrimitive.Content
                forceMount
                asChild
                onEscapeKeyDown={(e) => {
                  if (isImageZoomOpen) {
                    e.preventDefault();
                    setIsImageZoomOpen(false);
                  }
                }}
                onPointerDownOutside={(e) => {
                  if (isImageZoomOpen) {
                    e.preventDefault();
                  }
                }}
                onInteractOutside={(e) => {
                  if (isImageZoomOpen) {
                    e.preventDefault();
                  }
                }}
              >
                <motion.div
                  initial={{ opacity: 0, y: 18, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 12, scale: 0.99 }}
                  transition={FULLSCREEN_SPRING}
                  className="fixed inset-0 z-[9999] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[var(--md-sys-color-surface)] font-inter-tight text-[var(--md-sys-color-on-surface)] focus:outline-none"
                >
                  {/* Clean crisp vector topography matching main page */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
                  >
                    <LnTopographyPattern
                      stroke="#0B4B84"
                      className="h-full w-full opacity-[0.05] dark:hidden"
                    />
                    <LnTopographyPattern
                      stroke="#A3C9FF"
                      className="hidden h-full w-full opacity-[0.07] dark:block"
                    />
                  </div>

                  {/* Sticky Frosted Top App Bar */}
                  <header className="relative z-20 shrink-0 border-b border-[var(--md-glass-border)] bg-[var(--md-glass-card)] backdrop-blur-xl">
                    <div className="mx-auto flex h-16 sm:h-[72px] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
                      <div className="flex items-center gap-3 min-w-0">
                        <motion.button
                          type="button"
                          onClick={onClose}
                          whileTap={{ scale: 0.96 }}
                          transition={MICRO_BUTTON_SPRING}
                          className="group/back md3-glass-pill inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-xs sm:text-sm font-semibold text-[var(--md-sys-color-on-surface)] transition-[border-radius,background-color] duration-200 hover:rounded-[14px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
                        >
                          <ArrowLeft className="h-4 w-4 text-[var(--md-sys-color-primary)] transition-transform duration-200 group-hover/back:-translate-x-0.5" />
                          <span>Back</span>
                        </motion.button>

                        {positionLabel && (
                          <span className="hidden sm:inline-flex h-7 items-center rounded-full bg-[var(--md-sys-color-surface-container-high)] px-3 text-xs font-semibold tabular-nums text-[var(--md-sys-color-on-surface-variant)]">
                            {positionLabel}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {(onPrev || onNext) && (
                          <div className="flex items-center gap-1.5">
                            <motion.button
                              type="button"
                              onClick={onPrev}
                              disabled={!onPrev}
                              aria-label="Previous project"
                              whileTap={{ scale: 0.94 }}
                              transition={MICRO_BUTTON_SPRING}
                              className="md3-glass-pill inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--md-sys-color-on-surface)] transition-[border-radius,background-color] duration-200 hover:rounded-[14px] disabled:opacity-35 disabled:pointer-events-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
                            >
                              <ChevronLeft className="h-4 w-4" />
                            </motion.button>
                            <motion.button
                              type="button"
                              onClick={onNext}
                              disabled={!onNext}
                              aria-label="Next project"
                              whileTap={{ scale: 0.94 }}
                              transition={MICRO_BUTTON_SPRING}
                              className="md3-glass-pill inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--md-sys-color-on-surface)] transition-[border-radius,background-color] duration-200 hover:rounded-[14px] disabled:opacity-35 disabled:pointer-events-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
                            >
                              <ChevronRight className="h-4 w-4" />
                            </motion.button>
                          </div>
                        )}

                        <DialogPrimitive.Close asChild>
                          <motion.button
                            type="button"
                            aria-label="Close full-screen project view"
                            whileHover={{ rotate: 90 }}
                            whileTap={{ scale: 0.92 }}
                            transition={MICRO_BUTTON_SPRING}
                            className="md3-glass-pill inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--md-sys-color-on-surface)] transition-[border-radius,background-color] duration-200 hover:rounded-[14px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
                          >
                            <X className="h-4 w-4" />
                          </motion.button>
                        </DialogPrimitive.Close>
                      </div>
                    </div>
                  </header>

                  {/* Scrollable Showcase Body */}
                  <div className="relative z-10 flex-1 overflow-y-auto">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={project.id || project.title}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.22, ease: CONTENT_EASE }}
                        className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-9 space-y-8 pb-16"
                      >
                        {/* Full Uncropped Media Stage + Click-to-Zoom for Images */}
                        <div className="md3-glass-card overflow-hidden rounded-[28px] sm:rounded-[32px] p-2.5 sm:p-4">
                          <div className="relative flex w-full items-center justify-center overflow-hidden rounded-[20px] sm:rounded-[24px] bg-[var(--md-sys-color-surface-container-lowest)] dark:bg-[#000D1A]">
                            {mediaVideo ? (
                              <video
                                src={mediaVideo}
                                autoPlay={project.videoAutoplay !== false}
                                muted
                                loop
                                controls
                                playsInline
                                className="block max-h-[70dvh] w-full object-contain"
                              />
                            ) : mediaImage ? (
                              <button
                                type="button"
                                onClick={() => setIsImageZoomOpen(true)}
                                aria-label={`Zoom ${project.title} image full screen`}
                                className="group/media relative flex w-full items-center justify-center cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--md-sys-color-primary)]"
                              >
                                <ImageWithFallback
                                  src={mediaImage}
                                  alt={project.title}
                                  className="block max-h-[70dvh] w-full object-contain transition-transform duration-500 ease-[cubic-bezier(0.2,0,0,1)] group-hover/media:scale-[1.015]"
                                />
                                <span className="md3-glass-badge pointer-events-none absolute right-3.5 bottom-3.5 inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-[var(--md-sys-color-on-surface)] shadow-md transition-transform duration-200 group-hover/media:-translate-y-0.5">
                                  <ZoomIn className="h-3.5 w-3.5 text-[var(--md-sys-color-primary)]" />
                                  <span>Full zoom</span>
                                </span>
                              </button>
                            ) : (
                              <div className="flex aspect-video w-full max-h-[54dvh] items-center justify-center text-[var(--md-sys-color-on-surface-variant)]">
                                <LayoutTemplate className="h-14 w-14 opacity-40" />
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Main Content & Frosted Metadata Sidebar */}
                        <div className="grid gap-8 lg:grid-cols-[1.45fr_320px] items-start">
                          <div className="space-y-5">
                            {validTags.length > 0 && (
                              <div className="flex flex-wrap items-center gap-2">
                                {validTags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="inline-flex h-7 items-center rounded-full bg-[var(--md-sys-color-secondary-container)] px-3.5 text-xs font-semibold text-[var(--md-sys-color-on-secondary-container)]"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}

                            <DialogPrimitive.Title className="font-instrument-serif text-4xl sm:text-5xl lg:text-[52px] font-normal tracking-[-0.015em] leading-[1.06] text-[var(--md-sys-color-on-surface)]">
                              {project.title}
                            </DialogPrimitive.Title>

                            <DialogPrimitive.Description className="sr-only">
                              {project.description}
                            </DialogPrimitive.Description>

                            <div className="space-y-2.5 pt-1">
                              <h4 className="font-inter-tight text-xs font-semibold uppercase tracking-[0.08em] text-[var(--md-sys-color-on-surface-variant)]">
                                Overview
                              </h4>
                              <div className="font-inter-tight text-[15px] sm:text-base leading-relaxed text-[var(--md-sys-color-on-surface-variant)] whitespace-pre-line">
                                {project.description}
                              </div>
                            </div>
                          </div>

                          <aside className="md3-glass-card rounded-[28px] p-5 sm:p-6 space-y-5">
                            {(hasValidUrl(
                              project.liveDemo || project.live_demo,
                            ) ||
                              hasValidUrl(project.github)) && (
                              <div className="flex flex-col gap-2.5">
                                {hasValidUrl(
                                  project.liveDemo || project.live_demo,
                                ) && (
                                  <motion.a
                                    href={fixUrl(
                                      project.liveDemo ||
                                        project.live_demo ||
                                        "",
                                    )}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    whileHover={{ y: -1 }}
                                    whileTap={{ scale: 0.96 }}
                                    transition={MICRO_BUTTON_SPRING}
                                    className="group/cta inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--md-sys-color-primary)] px-6 text-sm font-semibold text-[var(--md-sys-color-on-primary)] transition-[border-radius,opacity] duration-200 hover:rounded-[16px] hover:opacity-95"
                                  >
                                    <ExternalLink className="h-4 w-4 transition-transform duration-200 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5" />
                                    <span>Visit live website</span>
                                  </motion.a>
                                )}

                                {hasValidUrl(project.github) && (
                                  <motion.a
                                    href={fixUrl(project.github || "")}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    whileHover={{ y: -1 }}
                                    whileTap={{ scale: 0.96 }}
                                    transition={MICRO_BUTTON_SPRING}
                                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--md-sys-color-secondary-container)] px-6 text-sm font-semibold text-[var(--md-sys-color-on-secondary-container)] transition-[border-radius,filter] duration-200 hover:rounded-[16px] hover:brightness-95 dark:hover:brightness-110"
                                  >
                                    <Github className="h-4 w-4" />
                                    <span>View source code</span>
                                  </motion.a>
                                )}
                              </div>
                            )}

                            <div className="space-y-3">
                              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--md-sys-color-on-surface-variant)]">
                                <Layers className="h-4 w-4 text-[var(--md-sys-color-primary)]" />
                                <span>Stack &amp; tools</span>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {validTech.length ? (
                                  validTech.map((tech) => (
                                    <span
                                      key={tech}
                                      className="inline-flex h-7 items-center rounded-full bg-[var(--md-sys-color-surface-container-high)] dark:bg-[var(--md-sys-color-surface-container-highest)] px-3 text-xs font-medium text-[var(--md-sys-color-on-surface)]"
                                    >
                                      {tech}
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-sm italic text-[var(--md-sys-color-on-surface-variant)]">
                                    No technologies listed
                                  </span>
                                )}
                              </div>
                            </div>
                          </aside>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </motion.div>
              </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
          )}
        </AnimatePresence>
      </DialogPrimitive.Root>

      {/* Full-Viewport Zoom Lightbox for Project Image */}
      {mediaImage && !mediaVideo && project && (
        <FullImageLightbox
          open={isImageZoomOpen}
          images={[mediaImage]}
          title={project.title}
          onClose={() => setIsImageZoomOpen(false)}
        />
      )}
    </>
  );
}
