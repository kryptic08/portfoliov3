"use client";

import ImageWithFallback from "@/components/ImageWithFallback";
import type { Project } from "@/types/project";
import { cn } from "@/lib/utils";
import { Edit, ExternalLink, Github, Maximize, Trash2 } from "lucide-react";
import { useTheme } from "@/context/ThemeProvider";
import {
  fixUrl,
  getProjectImage,
  getProjectVideo,
  hasValidUrl,
} from "./project-utils";

interface ProjectCardProps {
  project: Project;
  isAdminMode?: boolean;
  isDeleting?: boolean;
  onOpen: (project: Project) => void;
  onEdit?: (project: Project) => void;
  onDelete?: (project: Project) => void;
}

export default function ProjectCard({
  project,
  isAdminMode = false,
  isDeleting = false,
  onOpen,
  onEdit,
  onDelete,
}: ProjectCardProps) {
  const { theme } = useTheme();
  const mediaImage = getProjectImage(project);
  const mediaVideo = getProjectVideo(project);
  const showDemo = hasValidUrl(project.liveDemo ?? project.live_demo);
  const showCode = hasValidUrl(project.github);

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onOpen(project)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(project);
        }
      }}
      className={cn(
        "group flex min-h-[460px] cursor-pointer flex-col overflow-hidden rounded-2xl border shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/70",
        theme === "light"
          ? "bg-white border-gray-200"
          : "bg-gray-950 border-white/10"
      )}
    >
      <div className="relative aspect-video overflow-hidden">
        {mediaVideo ? (
          <video
            src={mediaVideo}
            autoPlay={project.videoAutoplay !== false}
            muted
            loop
            playsInline
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : mediaImage ? (
          <ImageWithFallback
            src={mediaImage}
            alt={project.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div
            className={cn(
              "flex h-full w-full items-center justify-center",
              theme === "light"
                ? "bg-gradient-to-br from-gray-100 to-gray-200"
                : "bg-gradient-to-br from-gray-800 to-gray-950"
            )}
          >
            <span
              className={cn(
                "text-sm",
                theme === "light" ? "text-gray-500" : "text-gray-400"
              )}
            >
              No preview available
            </span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-black/10 to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-100" />
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <div className="rounded-full border border-white/30 bg-black/20 p-4 backdrop-blur-lg">
            <Maximize className="h-4 w-4 text-white" />
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="mb-3 flex items-start justify-between gap-3">
          <h3
            className={cn(
              "line-clamp-2 text-xl font-semibold font-inter-tight",
              theme === "light" ? "text-gray-900" : "text-white"
            )}
          >
            {project.title}
          </h3>

          {isAdminMode && (
            <div className="flex shrink-0 gap-1">
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  onEdit?.(project);
                }}
                className="rounded-full p-1.5 text-gray-400 transition-colors hover:text-blue-400"
                aria-label="Edit project"
              >
                <Edit className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  onDelete?.(project);
                }}
                disabled={isDeleting}
                className="rounded-full p-1.5 text-gray-400 transition-colors hover:text-red-400 disabled:opacity-50"
                aria-label="Delete project"
              >
                {isDeleting ? (
                  <div className="h-3.5 w-3.5 animate-spin rounded-full border border-red-400 border-t-transparent" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          )}
        </div>

        <p
          className={cn(
            "text-sm leading-6",
            theme === "light" ? "text-gray-600" : "text-gray-300",
            "line-clamp-3"
          )}
        >
          {project.description}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {project.technologies.slice(0, 3).map((tech) => (
            <span
              key={tech}
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs",
                theme === "light"
                  ? "border-gray-200 bg-gray-100 text-gray-700"
                  : "border-white/10 bg-white/5 text-gray-300"
              )}
            >
              {tech}
            </span>
          ))}
          {project.technologies.length > 3 && (
            <span
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs",
                theme === "light"
                  ? "border-gray-200 bg-gray-100 text-gray-600"
                  : "border-white/10 bg-white/5 text-gray-400"
              )}
            >
              +{project.technologies.length - 3} more
            </span>
          )}
        </div>

        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          {showDemo && (
            <a
              href={fixUrl(project.liveDemo || project.live_demo || "")}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium transition-colors",
                theme === "light"
                  ? "bg-blue-600 text-white hover:bg-blue-700"
                  : "bg-blue-500 text-white hover:bg-blue-400"
              )}
              onClick={(event) => event.stopPropagation()}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Demo
            </a>
          )}
          {showCode && (
            <a
              href={fixUrl(project.github || "")}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium transition-colors",
                theme === "light"
                  ? "bg-gray-800 text-white hover:bg-gray-700"
                  : "bg-gray-700 text-white hover:bg-gray-600"
              )}
              onClick={(event) => event.stopPropagation()}
            >
              <Github className="h-3.5 w-3.5" />
              Code
            </a>
          )}
          <button
            onClick={(event) => {
              event.stopPropagation();
              onOpen(project);
            }}
            className={cn(
              "ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium transition-colors",
              theme === "light"
                ? "border border-gray-200 text-gray-700 hover:bg-gray-100"
                : "border border-white/10 text-gray-200 hover:bg-white/5"
            )}
          >
            <Maximize className="h-3.5 w-3.5" />
            Open
          </button>
        </div>

      </div>
    </article>
  );
}
