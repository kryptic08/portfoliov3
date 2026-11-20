"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import type { Project } from "@/types/project";
import { motion, AnimatePresence } from "framer-motion";
import {
  Palette,
  Code,
  Film,
  Layers,
  PlusCircle,
  Save,
  SortAsc,
  SortDesc,
  Clock,
  ChevronDown,
  Check,
  RotateCcw,
} from "lucide-react";
import {
  signInWithSupabase,
  signOutFromSupabase,
  getCurrentUser,
  checkAdminStatus,
} from "@/lib/auth";
import { updateProject, deleteProject } from "@/data/projects";
import dynamic from "next/dynamic";
import ProjectCard from "@/components/projects/ProjectCard";

const ProjectDetailModal = dynamic(
  () => import("@/components/projects/ProjectDetailModal"),
  { ssr: false }
);
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type ProjectCategory = "All" | "Design" | "Animation" | "Coding";
export type SortOption = "Recent" | "A-Z" | "Z-A";

interface FilteredProjectsGridProps {
  projects: Project[];
  initialSidebarState?: boolean;
  onSidebarStateChange?: (collapsed: boolean) => void;
}

interface EditFormType {
  title?: string;
  description?: string;
  image?: string;
  video?: string;
  videoAutoplay?: boolean;
  technologies?: string[] | string;
  github?: string;
  liveDemo?: string;
  featured?: boolean;
  tags?: ProjectCategory[];
  is_kirbycope_media?: boolean;
}

const CATEGORIES: Array<{
  id: ProjectCategory;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: "All", label: "All", icon: <Layers className="h-3.5 w-3.5" /> },
  { id: "Coding", label: "Coding", icon: <Code className="h-3.5 w-3.5" /> },
  { id: "Design", label: "Design", icon: <Palette className="h-3.5 w-3.5" /> },
  { id: "Animation", label: "Animation", icon: <Film className="h-3.5 w-3.5" /> },
];

export default function FilteredProjectsGrid({
  projects,
}: FilteredProjectsGridProps) {
  const [localProjects, setLocalProjects] = useState<Project[]>(projects);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [showAdminForm, setShowAdminForm] = useState(false);
  const [adminUsername, setAdminUsername] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminError, setAdminError] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [adminLongPress, setAdminLongPress] = useState(false);
  const [adminPressProgress, setAdminPressProgress] = useState(0);

  const [selectedCategory, setSelectedCategory] =
    useState<ProjectCategory>("All");
  const [sortOption, setSortOption] = useState<SortOption>("Recent");

  const [isDeleting, setIsDeleting] = useState<Record<string, boolean>>({});
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [editingProject, setEditingProject] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditFormType>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const pressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const pressStartRef = useRef<number>(0);

  useEffect(() => {
    setLocalProjects(projects);
  }, [projects]);

  useEffect(() => {
    if (projects && projects.length >= 0) {
      setIsLoading(false);
    }
  }, [projects]);

  const categoryCounts = useMemo(() => {
    const counts: Record<ProjectCategory, number> = {
      All: localProjects.length,
      Design: 0,
      Animation: 0,
      Coding: 0,
    };
    for (const p of localProjects) {
      if (p.tags?.includes("Design")) counts.Design++;
      if (p.tags?.includes("Animation")) counts.Animation++;
      if (p.tags?.includes("Coding")) counts.Coding++;
    }
    return counts;
  }, [localProjects]);

  const filteredProjects = useMemo(() => {
    const filtered = localProjects.filter((project) => {
      if (
        selectedCategory !== "All" &&
        !(project.tags?.includes(selectedCategory) || false)
      ) {
        return false;
      }

      return true;
    });

    if (sortOption === "A-Z") {
      return [...filtered].sort((a, b) =>
        a.title.toLowerCase().localeCompare(b.title.toLowerCase()),
      );
    }

    if (sortOption === "Z-A") {
      return [...filtered].sort((a, b) =>
        b.title.toLowerCase().localeCompare(a.title.toLowerCase()),
      );
    }

    return [...filtered].sort((a, b) => {
      const aTime = a.created_at ? Date.parse(a.created_at) : NaN;
      const bTime = b.created_at ? Date.parse(b.created_at) : NaN;
      if (!Number.isNaN(aTime) && !Number.isNaN(bTime) && aTime !== bTime) {
        return bTime - aTime;
      }
      const aId = Number(a.id) || 0;
      const bId = Number(b.id) || 0;
      if (aId && bId && aId !== bId) {
        return bId - aId;
      }
      return 0;
    });
  }, [localProjects, selectedCategory, sortOption]);

  const hasActiveFilters = selectedCategory !== "All";

  const resetFilters = () => {
    setSelectedCategory("All");
  };

  // Hidden 5s long-press on "All" segment opens admin login dialog
  const clearAllLongPress = useCallback(() => {
    if (pressTimerRef.current) {
      clearInterval(pressTimerRef.current);
      pressTimerRef.current = null;
    }
    setAdminPressProgress(0);
    setAdminLongPress(false);
  }, []);

  const startAllLongPress = useCallback(() => {
    if (isAdminMode || showAdminForm) return;
    pressStartRef.current = Date.now();
    clearAllLongPress();
    pressTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - pressStartRef.current;
      if (elapsed >= 5000) {
        clearAllLongPress();
        setAdminLongPress(true);
        setShowAdminForm(true);
      } else {
        setAdminPressProgress(Math.min((elapsed / 5000) * 100, 100));
      }
    }, 50);
  }, [clearAllLongPress, isAdminMode, showAdminForm]);

  useEffect(() => {
    return () => clearAllLongPress();
  }, [clearAllLongPress]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthenticating(true);
    setAdminError(null);

    try {
      const { user } = await signInWithSupabase(adminUsername, adminPassword);
      setIsAdminMode(true);
      try {
        sessionStorage.setItem("isAdminMode", "true");
        sessionStorage.setItem("adminUserId", user.id);
      } catch (err) {
        console.error("Failed to save admin status:", err);
      }
      setAdminError(null);
      setShowAdminForm(false);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to authenticate";
      if (message.includes("Access denied")) {
        setAdminError("Access denied. Only the original admin can log in.");
      } else if (message.includes("Invalid login credentials")) {
        setAdminError("Invalid email or password.");
      } else if (message.includes("Email not confirmed")) {
        setAdminError("Please confirm your email before logging in.");
      } else {
        setAdminError(message);
      }
      console.error(error);
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleDeleteProject = async (id?: number) => {
    if (!id) {
      setDeleteError("Cannot delete project without ID");
      return;
    }

    if (!isAdminMode) {
      setDeleteError("You must be in admin mode to delete projects");
      return;
    }

    if (!confirm("Are you sure you want to delete this project?")) {
      return;
    }

    try {
      setIsDeleting((prev) => ({ ...prev, [id]: true }));
      setDeleteError(null);

      const success = await deleteProject(id);

      if (success) {
        setLocalProjects((prev) => prev.filter((p) => p.id !== id));
      } else {
        throw new Error(`Failed to delete project with ID ${id}`);
      }
    } catch (error) {
      console.error("Error deleting project:", error);
      setDeleteError(
        error instanceof Error ? error.message : "An unknown error occurred",
      );
    } finally {
      setIsDeleting((prev) => ({ ...prev, [id]: false }));
    }
  };

  const handleSaveProject = async () => {
    if (!editingProject) return;

    setIsSaving(true);
    setSaveError(null);

    try {
      const originalProject = localProjects.find(
        (p) => (p.id?.toString() || p.title) === editingProject,
      );

      if (!originalProject || !originalProject.id) {
        throw new Error("Original project not found or missing ID");
      }

      const updatedProject: Partial<Project> = {
        id: originalProject.id,
      };

      if (
        editForm.title !== undefined &&
        editForm.title !== originalProject.title
      ) {
        updatedProject.title = editForm.title;
      }
      if (
        editForm.description !== undefined &&
        editForm.description !== originalProject.description
      ) {
        updatedProject.description = editForm.description;
      }
      if (
        editForm.image !== undefined &&
        editForm.image !== originalProject.image
      ) {
        updatedProject.image = editForm.image || undefined;
      }
      if (
        editForm.video !== undefined &&
        editForm.video !== originalProject.video
      ) {
        updatedProject.video = editForm.video || undefined;
      }
      if (
        editForm.videoAutoplay !== undefined &&
        editForm.videoAutoplay !== originalProject.videoAutoplay
      ) {
        updatedProject.videoAutoplay = editForm.videoAutoplay;
      }
      if (editForm.technologies !== undefined) {
        const newTech = Array.isArray(editForm.technologies)
          ? editForm.technologies
          : editForm.technologies
            ? editForm.technologies.split(",").map((t: string) => t.trim())
            : [];
        if (
          JSON.stringify(newTech) !==
          JSON.stringify(originalProject.technologies)
        ) {
          updatedProject.technologies = newTech;
        }
      }
      if (
        editForm.github !== undefined &&
        editForm.github !== originalProject.github
      ) {
        updatedProject.github = editForm.github || undefined;
      }
      if (
        editForm.liveDemo !== undefined &&
        editForm.liveDemo !== originalProject.liveDemo
      ) {
        updatedProject.liveDemo = editForm.liveDemo || undefined;
      }
      if (
        editForm.featured !== undefined &&
        editForm.featured !== originalProject.featured
      ) {
        updatedProject.featured = editForm.featured;
      }
      if (
        editForm.tags !== undefined &&
        JSON.stringify(editForm.tags) !== JSON.stringify(originalProject.tags)
      ) {
        updatedProject.tags = editForm.tags;
      }
      if (
        editForm.is_kirbycope_media !== undefined &&
        editForm.is_kirbycope_media !== originalProject.is_kirbycope_media
      ) {
        updatedProject.is_kirbycope_media = editForm.is_kirbycope_media;
      }

      const success = await updateProject(
        Number(originalProject.id),
        updatedProject,
      );

      if (!success) {
        throw new Error("Failed to update project in database");
      }

      const fullyUpdatedProject = {
        ...originalProject,
        ...updatedProject,
      };

      setLocalProjects((prev) =>
        prev.map((p) =>
          p.id === originalProject.id ? fullyUpdatedProject : p,
        ),
      );

      setEditingProject(null);
      setEditForm({});
    } catch (error) {
      console.error("Error saving project:", error);
      setSaveError(
        error instanceof Error ? error.message : "An unknown error occurred",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleAdminLogout = async () => {
    try {
      await signOutFromSupabase();
      setIsAdminMode(false);
      setAdminUsername("");
      setAdminPassword("");
      try {
        sessionStorage.removeItem("isAdminMode");
        sessionStorage.removeItem("adminUserId");
      } catch (e) {
        console.error("Failed to clear admin status:", e);
      }
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const handleStartEdit = (projectId: string | number) => {
    const project = localProjects.find(
      (p) => (p.id?.toString() || p.title) === projectId.toString(),
    );

    if (project) {
      setEditForm({
        title: project.title,
        description: project.description,
        image: project.image || "",
        video: project.video || "",
        videoAutoplay: project.videoAutoplay,
        technologies: Array.isArray(project.technologies)
          ? project.technologies.join(", ")
          : project.technologies,
        github: project.github || "",
        liveDemo: project.liveDemo || "",
        featured: project.featured || false,
        tags: project.tags as ProjectCategory[],
        is_kirbycope_media: project.is_kirbycope_media || false,
      });
      setEditingProject(projectId.toString());
      setSaveError(null);
    }
  };

  useEffect(() => {
    const checkExistingSession = async () => {
      try {
        const user = await getCurrentUser();
        if (user) {
          const isAdmin = await checkAdminStatus(user.id);
          if (isAdmin) {
            setIsAdminMode(true);
          } else {
            await signOutFromSupabase();
          }
        }
      } catch (error) {
        console.error("Error checking existing session:", error);
        try {
          await signOutFromSupabase();
        } catch (signOutError) {
          console.error("Error signing out:", signOutError);
        }
      }
    };

    checkExistingSession();
  }, []);

  const selectedIndex = selectedProject
    ? filteredProjects.findIndex(
        (p) =>
          (p.id || p.title) === (selectedProject.id || selectedProject.title),
      )
    : -1;

  return (
    <div className="flex flex-col w-full space-y-7">
      {/* Material 3 Expressive Connected Category Bar + Sort Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Project category filter"
          className="inline-flex flex-nowrap max-w-full overflow-x-auto scrollbar-hide items-center gap-1"
        >
          {CATEGORIES.map((category, idx) => {
            const isSelected = selectedCategory === category.id;
            const isFirst = idx === 0;
            const isLast = idx === CATEGORIES.length - 1;
            return (
              <motion.button
                key={category.id}
                type="button"
                aria-pressed={isSelected}
                whileTap={{ scale: 0.96 }}
                transition={{ type: "spring", stiffness: 440, damping: 28 }}
                onClick={() => {
                  if (!adminLongPress) {
                    setSelectedCategory(category.id);
                  }
                }}
                onMouseDown={
                  category.id === "All" ? startAllLongPress : undefined
                }
                onMouseUp={
                  category.id === "All" ? clearAllLongPress : undefined
                }
                onMouseLeave={
                  category.id === "All" ? clearAllLongPress : undefined
                }
                onTouchStart={
                  category.id === "All" ? startAllLongPress : undefined
                }
                onTouchEnd={
                  category.id === "All" ? clearAllLongPress : undefined
                }
                className={cn(
                  "relative inline-flex h-10 shrink-0 items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 text-xs sm:text-[13px] font-semibold transition-[border-radius,color,padding] duration-250 ease-[cubic-bezier(0.2,0,0,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]",
                  isSelected
                    ? "rounded-full text-[var(--md-sys-color-on-primary)] px-3 sm:px-5"
                    : cn(
                        "md3-glass-pill text-[var(--md-sys-color-on-surface)]",
                        isFirst && "rounded-l-full rounded-r-[10px]",
                        isLast && "rounded-r-full rounded-l-[10px]",
                        !isFirst && !isLast && "rounded-[10px]",
                      ),
                )}
              >
                {isSelected && (
                  <motion.span
                    layoutId="project-category-active"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[var(--md-sys-color-primary)] shadow-sm"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {isSelected ? (
                    <Check className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <span className="hidden sm:inline opacity-75">
                      {category.icon}
                    </span>
                  )}
                  <span>{category.label}</span>
                  <span className="text-[11px] opacity-75 tabular-nums">
                    {categoryCounts[category.id]}
                  </span>
                </span>
                {category.id === "All" && adminPressProgress > 0 && (
                  <span
                    className="absolute bottom-0 left-0 z-20 h-0.5 bg-[var(--md-sys-color-tertiary)] transition-all"
                    style={{ width: `${adminPressProgress}%` }}
                  />
                )}
              </motion.button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasActiveFilters && (
            <motion.button
              type="button"
              onClick={resetFilters}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: "spring", stiffness: 440, damping: 26 }}
              className="md3-glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-[var(--md-sys-color-primary)] transition-[border-radius] duration-200 hover:rounded-[14px] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </motion.button>
          )}

          {/* M3 Expressive Sort Menu Pill */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.96 }}
                transition={{ type: "spring", stiffness: 440, damping: 26 }}
                className="md3-glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-[var(--md-sys-color-on-surface)] transition-[border-radius,background-color] duration-200 hover:rounded-[14px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
              >
                {sortOption === "A-Z" ? (
                  <>
                    <SortAsc className="h-3.5 w-3.5 text-[var(--md-sys-color-primary)]" />
                    <span>Title A–Z</span>
                  </>
                ) : sortOption === "Z-A" ? (
                  <>
                    <SortDesc className="h-3.5 w-3.5 text-[var(--md-sys-color-primary)]" />
                    <span>Title Z–A</span>
                  </>
                ) : (
                  <>
                    <Clock className="h-3.5 w-3.5 text-[var(--md-sys-color-primary)]" />
                    <span>Recent</span>
                  </>
                )}
                <ChevronDown className="h-3.5 w-3.5 opacity-60" />
              </motion.button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-44 rounded-[16px] border-0 bg-[var(--md-sys-color-surface-container)] p-1.5 shadow-lg"
            >
              <DropdownMenuRadioGroup
                value={sortOption}
                onValueChange={(value) => setSortOption(value as SortOption)}
              >
                <DropdownMenuRadioItem
                  value="Recent"
                  className="gap-2 rounded-[10px] text-xs cursor-pointer"
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>Recent</span>
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem
                  value="A-Z"
                  className="gap-2 rounded-[10px] text-xs cursor-pointer"
                >
                  <SortAsc className="h-3.5 w-3.5" />
                  <span>Title A–Z</span>
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem
                  value="Z-A"
                  className="gap-2 rounded-[10px] text-xs cursor-pointer"
                >
                  <SortDesc className="h-3.5 w-3.5" />
                  <span>Title Z–A</span>
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          {isAdminMode && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-tertiary-container)] px-3 text-xs font-medium text-[var(--md-sys-color-on-tertiary-container)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--md-sys-color-tertiary)]" />
                Admin
              </span>
              <Button size="sm" asChild className="h-9 rounded-full">
                <a href="/admin/upload">
                  <PlusCircle className="h-3.5 w-3.5" />
                  Add project
                </a>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleAdminLogout}
                className="h-9 rounded-full cursor-pointer"
              >
                Exit
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Operation Errors */}
      {deleteError && (
        <Alert
          variant="destructive"
          className="rounded-[16px] border-0 bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)]"
        >
          <AlertDescription>{deleteError}</AlertDescription>
        </Alert>
      )}
      {saveError && (
        <Alert
          variant="destructive"
          className="rounded-[16px] border-0 bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)]"
        >
          <AlertDescription>{saveError}</AlertDescription>
        </Alert>
      )}

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-[20px] bg-[var(--md-sys-color-surface-container-low)] p-3"
            >
              <Skeleton className="aspect-video w-full rounded-[14px]" />
              <div className="p-3 pt-4 space-y-3">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <div className="flex gap-2 pt-2">
                  <Skeleton className="h-7 w-16 rounded-[8px]" />
                  <Skeleton className="h-7 w-16 rounded-[8px]" />
                </div>
              </div>
              <div className="flex gap-2 px-3 pt-2 pb-2">
                <Skeleton className="h-9 w-24 rounded-full" />
                <Skeleton className="h-9 w-20 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[24px] bg-[var(--md-sys-color-surface-container-low)] px-6 py-16 text-center">
          <h3 className="font-inter-tight text-xl font-semibold text-[var(--md-sys-color-on-surface)]">
            No projects match your filters
          </h3>
          <p className="mt-2 max-w-md text-sm text-[var(--md-sys-color-on-surface-variant)]">
            Try switching back to all project categories.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-[var(--md-sys-color-primary)] px-6 text-sm font-medium text-[var(--md-sys-color-on-primary)] transition-opacity hover:opacity-90 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${selectedCategory}-${sortOption}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.14 } }}
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filteredProjects.map((project, idx) => (
              <motion.div
                key={project.id || project.title}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  ease: [0.2, 0, 0, 1],
                  delay: Math.min(idx * 0.03, 0.24),
                }}
              >
                <ProjectCard
                  project={project}
                  isAdminMode={isAdminMode}
                  isDeleting={Boolean(
                    isDeleting[project.id?.toString() || ""],
                  )}
                  onOpen={setSelectedProject}
                  onEdit={(item) => handleStartEdit(item.id || item.title)}
                  onDelete={(item) =>
                    handleDeleteProject(
                      typeof item.id === "number"
                        ? item.id
                        : Number(item.id || 0) || undefined,
                    )
                  }
                />
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Admin Login Dialog */}
      <Dialog
        open={!isAdminMode && showAdminForm}
        onOpenChange={(open) => {
          setShowAdminForm(open);
          if (!open) setAdminLongPress(false);
        }}
      >
        <DialogContent className="max-w-md rounded-[28px] border-0 bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)]">
          <DialogHeader>
            <DialogTitle className="font-semibold">Admin access</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="admin-email">Email</Label>
              <Input
                id="admin-email"
                type="email"
                placeholder="Email"
                value={adminUsername}
                onChange={(e) => setAdminUsername(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-password">Password</Label>
              <Input
                id="admin-password"
                type="password"
                placeholder="Password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                required
              />
            </div>
            {adminError && (
              <p className="text-xs text-[#C1121F]">{adminError}</p>
            )}
            <Button
              type="submit"
              disabled={isAuthenticating}
              className="w-full rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] cursor-pointer"
            >
              {isAuthenticating ? "Authenticating..." : "Login"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Project Dialog */}
      <Dialog
        open={Boolean(editingProject)}
        onOpenChange={(open) => {
          if (!open) {
            setEditingProject(null);
            setEditForm({});
            setSaveError(null);
          }
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto rounded-[28px] border-0 bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)]">
          <DialogHeader>
            <DialogTitle className="font-semibold">Edit project</DialogTitle>
          </DialogHeader>

          {saveError && (
            <Alert variant="destructive">
              <AlertDescription>{saveError}</AlertDescription>
            </Alert>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveProject();
            }}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="edit-title">Title</Label>
              <Input
                id="edit-title"
                type="text"
                value={editForm.title || ""}
                onChange={(e) =>
                  setEditForm({ ...editForm, title: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                rows={4}
                value={editForm.description || ""}
                onChange={(e) =>
                  setEditForm({ ...editForm, description: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-image">
                Image URL (full URL or /filename for public folder)
              </Label>
              <Input
                id="edit-image"
                type="text"
                value={editForm.image || ""}
                onChange={(e) =>
                  setEditForm({ ...editForm, image: e.target.value })
                }
                placeholder="https://example.com/image.jpg or /image.jpg"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-video">
                Video URL (full URL or /filename for public folder)
              </Label>
              <Input
                id="edit-video"
                type="text"
                value={editForm.video || ""}
                onChange={(e) =>
                  setEditForm({ ...editForm, video: e.target.value })
                }
                placeholder="https://example.com/video.mp4 or /video.mp4"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="videoAutoplay"
                checked={editForm.videoAutoplay || false}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    videoAutoplay: e.target.checked,
                  })
                }
                className="h-4 w-4 rounded border-input accent-primary"
              />
              <Label htmlFor="videoAutoplay">Video Autoplay</Label>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-tech">Technologies (comma-separated)</Label>
              <Input
                id="edit-tech"
                type="text"
                value={editForm.technologies || ""}
                onChange={(e) =>
                  setEditForm({ ...editForm, technologies: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-github">GitHub URL</Label>
              <Input
                id="edit-github"
                type="text"
                value={editForm.github || ""}
                onChange={(e) =>
                  setEditForm({ ...editForm, github: e.target.value })
                }
                placeholder="https://github.com/user/repo or /repo-link"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-demo">Live Demo URL</Label>
              <Input
                id="edit-demo"
                type="text"
                value={editForm.liveDemo || ""}
                onChange={(e) =>
                  setEditForm({ ...editForm, liveDemo: e.target.value })
                }
                placeholder="https://demo.com or /demo-page"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="featured"
                checked={editForm.featured || false}
                onChange={(e) =>
                  setEditForm({ ...editForm, featured: e.target.checked })
                }
                className="h-4 w-4 rounded border-input accent-primary"
              />
              <Label htmlFor="featured">Featured Project</Label>
            </div>
            <div className="space-y-2">
              <Label>Categories</Label>
              <div className="flex flex-wrap gap-4 pt-1">
                {(["Design", "Animation", "Coding"] as ProjectCategory[]).map(
                  (tag) => (
                    <label
                      key={tag}
                      className="flex items-center gap-2 text-sm cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={editForm.tags?.includes(tag) || false}
                        onChange={(e) => {
                          const currentTags = editForm.tags || [];
                          if (e.target.checked) {
                            setEditForm({
                              ...editForm,
                              tags: [...currentTags, tag],
                            });
                          } else {
                            setEditForm({
                              ...editForm,
                              tags: currentTags.filter((t) => t !== tag),
                            });
                          }
                        }}
                        className="h-4 w-4 rounded border-input accent-primary"
                      />
                      <span>{tag}</span>
                    </label>
                  ),
                )}
              </div>
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-full cursor-pointer"
                onClick={() => {
                  setEditingProject(null);
                  setEditForm({});
                  setSaveError(null);
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                className="rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Save changes
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ProjectDetailModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        positionLabel={
          selectedIndex >= 0
            ? `${selectedIndex + 1} / ${filteredProjects.length}`
            : undefined
        }
        onPrev={
          selectedIndex > 0
            ? () => setSelectedProject(filteredProjects[selectedIndex - 1])
            : undefined
        }
        onNext={
          selectedIndex >= 0 && selectedIndex < filteredProjects.length - 1
            ? () => setSelectedProject(filteredProjects[selectedIndex + 1])
            : undefined
        }
      />
    </div>
  );
}
