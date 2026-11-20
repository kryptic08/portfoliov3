"use client";

import { useEffect, useRef, useState } from "react";
import ImageWithFallback from "@/components/ImageWithFallback";
import type { Project } from "@/types/project";
import { motion } from "framer-motion";
import { Edit, ExternalLink, Github, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  fixUrl,
  getProjectImage,
  getProjectVideo,
  hasValidUrl,
} from "./project-utils";

const CARD_LIFT_SPRING = {
  type: "spring" as const,
  stiffness: 380,
  damping: 30,
  mass: 0.9,
};

const MICRO_PILL_SPRING = {
  type: "spring" as const,
  stiffness: 440,
  damping: 25,
};

interface ProjectCardProps {
  project: Project;
  isAdminMode?: boolean;
  isDeleting?: boolean;
  onOpen: (project: Project) => void;
  onEdit?: (project: Project) => void;
  onDelete?: (project: Project) => void;
}

/**
 * Material 3 Card with 28dp rounded geometry, grounded professional hover lift,
 * tonal hierarchy, and subtle bubbly micro-interactions on action pills.
 */
export default function ProjectCard({
  project,
  isAdminMode = false,
  isDeleting = false,
  onOpen,
  onEdit,
  onDelete,
}: ProjectCardProps) {
  const mediaImage = getProjectImage(project);
  const mediaVideo = getProjectVideo(project);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);

  useEffect(() => {
    const el = videoRef.current;
    if (!mediaVideo || !el || typeof IntersectionObserver === "undefined") {
      if (mediaVideo) setShouldLoadVideo(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          setShouldLoadVideo(true);
          if (project.videoAutoplay !== false) {
            el.play().catch(() => {});
          }
        } else {
          el.pause();
        }
      },
      { rootMargin: "200px 0px", threshold: 0.05 },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      el.pause();
    };
  }, [mediaVideo, project.videoAutoplay]);

  const showDemo = hasValidUrl(project.liveDemo ?? project.live_demo);
  const showCode = hasValidUrl(project.github);
  const hasActions = showDemo || showCode;
  const validTech = (project.technologies || []).filter(
    (t) => t && t.trim().length > 0,
  );
  const primaryTag = (project.tags || []).find(
    (t) => t && t.trim().length > 0,
  );

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={CARD_LIFT_SPRING}
      className="md3-glass-card group relative flex h-full flex-col overflow-hidden rounded-[28px] text-[var(--md-sys-color-on-surface)]"
    >
      {isAdminMode && (
        <div className="absolute top-5 right-5 z-20 flex items-center gap-1 rounded-full bg-[var(--md-sys-color-surface)] p-1 shadow-md">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full text-[var(--md-sys-color-on-surface)] cursor-pointer"
            onClick={() => onEdit?.(project)}
            aria-label={`Edit ${project.title}`}
          >
            <Edit className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full text-[var(--md-sys-color-on-surface-variant)] hover:text-[#C1121F] cursor-pointer"
            disabled={isDeleting}
            onClick={() => onDelete?.(project)}
            aria-label={`Delete ${project.title}`}
          >
            {isDeleting ? (
              <div className="h-3.5 w-3.5 animate-spin rounded-full border border-[#C1121F] border-t-transparent" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>
      )}

      {/* Primary Interactive Card Region */}
      <button
        type="button"
        onClick={() => onOpen(project)}
        className="flex flex-1 flex-col text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--md-sys-color-primary)] rounded-[28px]"
      >
        <div className="w-full p-3 pb-0">
          <div className="relative aspect-video w-full overflow-hidden rounded-[20px] bg-[var(--md-sys-color-surface-container-high)] transition-[border-radius] duration-300 group-hover:rounded-[24px]">
            {mediaVideo ? (
              <video
                ref={videoRef}
                src={shouldLoadVideo ? mediaVideo : undefined}
                poster={mediaImage || undefined}
                muted
                loop
                playsInline
                preload={shouldLoadVideo ? "metadata" : "none"}
                className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.2,0,0,1)] group-hover:scale-[1.03]"
              />
            ) : mediaImage ? (
              <ImageWithFallback
                src={mediaImage}
                alt={project.title}
                className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.2,0,0,1)] group-hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <span className="text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
                  No preview available
                </span>
              </div>
            )}

            {primaryTag && (
              <div className="pointer-events-none absolute top-2.5 left-2.5">
                <span className="md3-glass-badge inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold text-[var(--md-sys-color-on-surface)] shadow-sm">
                  {primaryTag}
                </span>
              </div>
            )}
          </div>
        </div>

        <div
          className={`flex flex-1 flex-col px-5 pt-4 ${hasActions ? "pb-2" : "pb-5"}`}
        >
          <h2 className="line-clamp-2 font-inter-tight text-[19px] font-semibold leading-snug tracking-[-0.02em] text-[var(--md-sys-color-on-surface)] transition-colors group-hover:text-[var(--md-sys-color-primary)]">
            {project.title}
          </h2>

          <p className="mt-1.5 line-clamp-2 font-inter-tight text-sm leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
            {project.description}
          </p>

          {validTech.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {validTech.slice(0, 3).map((tech) => (
                <span
                  key={tech}
                  className="inline-flex h-7 items-center rounded-full bg-[var(--md-sys-color-surface-container-high)] dark:bg-[var(--md-sys-color-surface-container-highest)] px-3 text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]"
                >
                  {tech}
                </span>
              ))}
              {validTech.length > 3 && (
                <span className="inline-flex h-7 items-center rounded-full border border-[var(--md-sys-color-outline-variant)] px-2.5 text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
                  +{validTech.length - 3}
                </span>
              )}
            </div>
          )}
        </div>
      </button>

      {hasActions && (
        <div className="mt-auto flex flex-wrap items-center gap-2 px-5 pt-2 pb-5">
          {showDemo && (
            <motion.a
              href={fixUrl(project.liveDemo || project.live_demo || "")}
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.95 }}
              transition={MICRO_PILL_SPRING}
              className="group/btn inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-primary)] px-4 text-xs font-semibold text-[var(--md-sys-color-on-primary)] transition-[border-radius,opacity] duration-200 hover:rounded-[14px] hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] focus-visible:ring-offset-2"
            >
              <ExternalLink className="h-3.5 w-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
              <span>Live demo</span>
            </motion.a>
          )}

          {showCode && (
            <motion.a
              href={fixUrl(project.github || "")}
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.95 }}
              transition={MICRO_PILL_SPRING}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-secondary-container)] px-4 text-xs font-semibold text-[var(--md-sys-color-on-secondary-container)] transition-[border-radius,filter] duration-200 hover:rounded-[14px] hover:brightness-95 dark:hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
            >
              <Github className="h-3.5 w-3.5" />
              <span>Code</span>
            </motion.a>
          )}
        </div>
      )}
    </motion.article>
  );
}
