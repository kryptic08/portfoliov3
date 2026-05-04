"use client";

import ImageWithFallback from "@/components/ImageWithFallback";
import { useTheme } from "@/context/ThemeProvider";
import type { Project } from "@/types/project";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, Github, X, LayoutTemplate, Layers } from "lucide-react";
import {
  fixUrl,
  getProjectImage,
  getProjectVideo,
  hasValidUrl,
} from "./project-utils";

interface ProjectDetailModalProps {
  project: Project | null;
  onClose: () => void;
}

// Subtle animation variants for a smooth, staggered entrance
const fadeUp = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 20 },
};

const transition = { type: "spring", stiffness: 300, damping: 30 };

export default function ProjectDetailModal({
  project,
  onClose,
}: ProjectDetailModalProps) {
  const { theme } = useTheme();
  const mediaImage = project ? getProjectImage(project) : null;
  const mediaVideo = project ? getProjectVideo(project) : null;

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
          animate={{ opacity: 1, backdropFilter: "blur(24px)" }}
          exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            "fixed inset-0 z-[9999] h-[100dvh] w-screen overflow-hidden",
            theme === "light"
              ? "bg-slate-50/80 text-slate-900"
              : "bg-gray-950/80 text-white",
          )}
        >
          {/* Fixed Ambient Background Glows */}
          <div className="pointer-events-none fixed inset-0 overflow-hidden">
            <div className="absolute -left-[10%] -top-[10%] h-[40vw] w-[40vw] rounded-full bg-blue-500/10 blur-[120px]" />
            <div className="absolute -bottom-[10%] -right-[10%] h-[40vw] w-[40vw] rounded-full bg-purple-500/10 blur-[120px]" />
          </div>

          {/* Sticky Header */}
          <header className="absolute left-0 right-0 top-0 z-50">
            <div
              className={cn(
                "mx-auto flex w-full max-w-6xl items-center justify-between p-4 sm:p-6 lg:p-8",
                "bg-gradient-to-b from-inherit to-transparent",
              )}
            >
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] backdrop-blur-md",
                    theme === "light"
                      ? "bg-slate-200/50 text-slate-600"
                      : "bg-white/10 text-gray-300",
                  )}
                >
                  Project Details
                </span>
              </div>

              <button
                onClick={onClose}
                className={cn(
                  "group relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full overflow-hidden transition-all duration-300 backdrop-blur-xl",
                  theme === "light"
                    ? "bg-white/60 text-slate-600 hover:bg-white hover:text-slate-900 shadow-sm border border-white/60"
                    : "bg-white/10 text-gray-300 hover:bg-white/20 hover:text-white border border-white/10",
                )}
                aria-label="Close article"
              >
                <X className="relative z-10 h-5 w-5 transition-transform duration-300 group-hover:rotate-90" />
              </button>
            </div>
          </header>

          {/* Main Scrollable Content */}
          <div className="relative z-10 h-full w-full overflow-y-auto overflow-x-hidden pt-24 pb-32 sm:pt-32 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            <article className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
              {/* Blog Header: Title & Tags */}
              <motion.div
                variants={fadeUp}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{ ...transition, delay: 0.1 }}
                className="mx-auto mb-10 max-w-4xl text-center"
              >
                <h1
                  className={cn(
                    "text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl lg:leading-[1.1]",
                    theme === "light" ? "text-slate-900" : "text-white",
                  )}
                >
                  {project.title}
                </h1>

                <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
                  {project.tags?.map((tag) => (
                    <span
                      key={tag}
                      className={cn(
                        "rounded-full border px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.15em] backdrop-blur-md",
                        theme === "light"
                          ? "border-slate-200 bg-white/60 text-slate-700"
                          : "border-white/10 bg-white/5 text-gray-300",
                      )}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </motion.div>

              {/* Hero Media */}
              <motion.div
                variants={fadeUp}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{ ...transition, delay: 0.2 }}
                className={cn(
                  "relative mx-auto mb-16 aspect-[16/9] w-full max-w-5xl overflow-hidden rounded-[2rem] border shadow-2xl backdrop-blur-sm",
                  theme === "light"
                    ? "border-white/60 bg-white/50 shadow-slate-300/50"
                    : "border-white/10 bg-black/40 shadow-black/50",
                )}
              >
                {mediaVideo ? (
                  <video
                    src={mediaVideo}
                    autoPlay={project.videoAutoplay !== false}
                    muted
                    loop
                    controls
                    playsInline
                    className="h-full w-full object-cover"
                  />
                ) : mediaImage ? (
                  <ImageWithFallback
                    src={mediaImage}
                    alt={project.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-gradient-to-br from-gray-900 to-black text-sm text-gray-500">
                    <LayoutTemplate className="h-12 w-12 opacity-20" />
                  </div>
                )}
              </motion.div>

              {/* Grid Layout for Prose & Sidebar */}
              <div className="mx-auto grid max-w-5xl gap-12 lg:grid-cols-[1fr_320px] lg:gap-16">
                {/* Main Prose (Description) */}
                <motion.div
                  variants={fadeUp}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  transition={{ ...transition, delay: 0.3 }}
                  className="prose prose-lg w-full max-w-none"
                >
                  <p
                    className={cn(
                      "text-[17px] leading-relaxed sm:text-[19px] sm:leading-[1.8]",
                      theme === "light" ? "text-slate-700" : "text-gray-300",
                    )}
                  >
                    {project.description}
                  </p>
                </motion.div>

                {/* Sidebar (Actions & Tech Stack) */}
                <motion.aside
                  variants={fadeUp}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  transition={{ ...transition, delay: 0.4 }}
                  className="flex flex-col gap-6"
                >
                  {/* Action Buttons */}
                  {(hasValidUrl(project.liveDemo || project.live_demo) ||
                    hasValidUrl(project.github)) && (
                    <div className="flex flex-col gap-3">
                      {hasValidUrl(project.liveDemo || project.live_demo) && (
                        <a
                          href={fixUrl(
                            project.liveDemo || project.live_demo || "",
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cn(
                            "group flex w-full items-center justify-center gap-3 rounded-2xl border px-6 py-4 text-sm font-semibold transition-all duration-300 hover:-translate-y-1 hover:shadow-lg backdrop-blur-xl",
                            theme === "light"
                              ? "border-slate-200 bg-slate-900 text-white hover:bg-slate-800 shadow-slate-300/50"
                              : "border-white/10 bg-white text-gray-950 hover:bg-gray-100 shadow-black/50",
                          )}
                        >
                          <ExternalLink className="h-4 w-4" />
                          Visit Live Website
                        </a>
                      )}

                      {hasValidUrl(project.github) && (
                        <a
                          href={fixUrl(project.github || "")}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cn(
                            "group flex w-full items-center justify-center gap-3 rounded-2xl border px-6 py-4 text-sm font-semibold transition-all duration-300 hover:-translate-y-1 hover:shadow-lg backdrop-blur-xl",
                            theme === "light"
                              ? "border-white/80 bg-white/60 text-slate-900 hover:bg-white shadow-sm"
                              : "border-white/10 bg-white/5 text-white hover:bg-white/10 hover:border-white/20",
                          )}
                        >
                          <Github className="h-4 w-4" />
                          View Source Code
                        </a>
                      )}
                    </div>
                  )}

                  {/* Tech Stack Glass Card */}
                  <div
                    className={cn(
                      "rounded-3xl border p-6 backdrop-blur-xl transition-colors",
                      theme === "light"
                        ? "border-white/60 bg-white/40 shadow-sm"
                        : "border-white/10 bg-white/5",
                    )}
                  >
                    <div className="flex items-center gap-2 mb-5">
                      <Layers
                        className={cn(
                          "h-4 w-4",
                          theme === "light"
                            ? "text-slate-400"
                            : "text-gray-500",
                        )}
                      />
                      <h3
                        className={cn(
                          "text-[11px] font-bold uppercase tracking-[0.2em]",
                          theme === "light"
                            ? "text-slate-500"
                            : "text-gray-400",
                        )}
                      >
                        Technologies Built With
                      </h3>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {project.technologies?.length ? (
                        project.technologies.map((tech) => (
                          <span
                            key={tech}
                            className={cn(
                              "rounded-xl border px-3 py-1.5 text-[13px] font-medium transition-colors",
                              theme === "light"
                                ? "border-white/60 bg-white/80 text-slate-700 hover:bg-white"
                                : "border-white/10 bg-white/5 text-gray-200 hover:bg-white/10",
                            )}
                          >
                            {tech}
                          </span>
                        ))
                      ) : (
                        <span
                          className={cn(
                            "text-sm italic",
                            theme === "light"
                              ? "text-slate-400"
                              : "text-gray-500",
                          )}
                        >
                          No technologies listed
                        </span>
                      )}
                    </div>
                  </div>
                </motion.aside>
              </div>
            </article>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
