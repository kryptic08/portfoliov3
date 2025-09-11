"use client";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { Project } from "@/components/projects-grid";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  Palette,
  Code,
  Film,
  Home,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Github,
  Menu,
  Trash2,
  Settings,
  PlusCircle,
  Edit,
  Save,
  X,
  Lock,
  SortAsc,
  Clock,
  Link,
  Maximize,
} from "lucide-react";
import NavBar, { NavCategory } from "@/components/ui/NavBar";
import {
  signInWithSupabase,
  signOutFromSupabase,
  getCurrentUser,
  initializeAdminUser,
  checkAdminStatus,
} from "@/lib/auth";
import {
  getProjects,
  getProjectsByTag,
  getFeaturedProjects,
  addProject,
  updateProject,
  deleteProject,
} from "@/data/projects";
import ImageWithFallback from "@/components/ImageWithFallback";
import { useTheme } from "@/context/ThemeProvider";

// Create the browser client lazily at runtime to avoid bundlers inlining
// environment variable values into compiled source maps.
function getEnv(key: string) {
  const _proc: any =
    (globalThis as any).process ??
    (typeof process !== "undefined" ? process : undefined);
  return (_proc && _proc.env ? _proc.env[key] : undefined) ?? "";
}

function getSupabase() {
  const { createBrowserClient } = require("@supabase/ssr");
  const supabaseUrl = getEnv("NEXT_PUBLIC_SUPABASE_URL");
  const supabaseAnonKey = getEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");

  // It's OK for the browser to have NEXT_PUBLIC values, but creating the
  // client at module init risks build-time inlining. Build client here.
  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}

// Define possible categories for filtering
export type ProjectCategory = "All" | "Design" | "Animation" | "Coding";
export type SortOption = "A-Z" | "Recent";

interface FilteredProjectsGridProps {
  projects: Project[];
  initialSidebarState?: boolean;
  onSidebarStateChange?: (collapsed: boolean) => void;
}

// Define an interface for the edit form to properly type technologies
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
  is_kirbycope_media?: boolean; // Add this field to the edit form
}

// Super-lenient URL validation - will accept anything that's not strictly empty
const hasValidUrl = (url: any): boolean => {
  // Accept any non-empty string, even without http://
  if (!url) return false;
  if (typeof url !== "string") return false;

  // More robust check for valid URLs
  const trimmedUrl = url.trim();
  if (trimmedUrl.length === 0) return false;

  // Accept data URLs too
  if (trimmedUrl.startsWith("data:")) return true;

  // Accept relative paths starting with /
  if (trimmedUrl.startsWith("/")) return true;

  return true;
};

// Fix URL to ensure it has proper protocol
const fixUrl = (url: string): string => {
  if (!url) return url;

  // Leave data URLs as they are
  if (url.startsWith("data:")) return url;

  // Leave relative paths as they are (for public folder files)
  if (url.startsWith("/")) return url;

  // Add https if protocol is missing
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    if (url.startsWith("//")) {
      return `https:${url}`;
    }
    return `https://${url}`;
  }

  return url;
};

// Debug function for seeing all links
const logAllLinks = (projects: Project[]) => {
  console.table(
    projects.map((p) => ({
      id: p.id,
      title: p.title.substring(0, 20) + "...",
      liveDemo: p.liveDemo || "empty",
      live_demo: p.live_demo || "empty",
      hasLiveDemo: Boolean(p.liveDemo),
      hasLiveDemoSnake: Boolean(p.live_demo),
      hasValidUrl: hasValidUrl(p.liveDemo || p.live_demo),
    }))
  );
};

// Add missing ProjectsList component
const ProjectsList = ({ projects }: { projects: Project[] }) => {
  const { theme } = useTheme();

  return (
    <div className="space-y-4">
      {projects.map((project) => (
        <div
          key={project.id}
          className={`p-4 rounded-lg border ${
            theme === "light"
              ? "bg-white border-gray-200"
              : "bg-gray-800 border-gray-700"
          } transition-colors duration-300`}
        >
          <h3
            className={`text-lg font-semibold ${
              theme === "light" ? "text-gray-800" : "text-white"
            }`}
          >
            {project.title}
          </h3>
          <p
            className={`text-sm mt-2 ${
              theme === "light" ? "text-gray-600" : "text-gray-300"
            }`}
          >
            {project.description}
          </p>
        </div>
      ))}
    </div>
  );
};

export default function FilteredProjectsGrid({
  projects,
  initialSidebarState = false,
  onSidebarStateChange,
}: FilteredProjectsGridProps) {
  const { theme } = useTheme();
  const [collapsed, setSidebarCollapsed] = useState(initialSidebarState);
  const [filteredProjects, setFilteredProjects] = useState<Project[]>(projects);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTechnologies, setSelectedTechnologies] = useState<string[]>(
    []
  );
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Add missing state variables
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [showAdminForm, setShowAdminForm] = useState(false);
  const [adminUsername, setAdminUsername] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminError, setAdminError] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [adminLongPress, setAdminLongPress] = useState(false);

  // Add missing state variables for the old implementation
  const [selectedCategory, setSelectedCategory] =
    useState<ProjectCategory>("All");
  const [expandedDescriptions, setExpandedDescriptions] = useState<
    Record<string, boolean>
  >({});
  const [expandedTechnologies, setExpandedTechnologies] = useState<
    Record<string, boolean>
  >({});
  const [isDeleting, setIsDeleting] = useState<Record<string, boolean>>({});
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [editingProject, setEditingProject] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditFormType>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sortOption, setSortOption] = useState<SortOption>("Recent");
  const [adminPressProgress, setAdminPressProgress] = useState(0);
  const longPressTimer = useRef<NodeJS.Timeout | null>(null);
  const longPressStartTime = useRef<number>(0);
  const LONG_PRESS_DURATION = 5000;
  const [fullscreenVideo, setFullscreenVideo] = useState<string | null>(null);
  const [isFullscreenOpen, setIsFullscreenOpen] = useState(false);
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);

  // Update filtered projects when projects prop changes
  useEffect(() => {
    setFilteredProjects(projects);
  }, [projects]);

  // Set loading to false when projects are received
  useEffect(() => {
    if (projects && projects.length >= 0) {
      setIsLoading(false);
    }
  }, [projects]);

  // Filter projects based on search and technologies
  useEffect(() => {
    let filtered = projects;

    // Apply category filter first
    if (selectedCategory !== "All") {
      filtered = filtered.filter((project) => {
        // Check if project has tags and if selectedCategory is in the tags
        return (
          project.tags?.includes(selectedCategory as ProjectCategory) || false
        );
      });
    }

    if (searchTerm) {
      filtered = filtered.filter(
        (project) =>
          project.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          project.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (selectedTechnologies.length > 0) {
      filtered = filtered.filter((project) =>
        project.technologies?.some((tech) =>
          selectedTechnologies.includes(tech)
        )
      );
    }

    // Apply sorting
    if (sortOption === "A-Z") {
      filtered = [...filtered].sort((a, b) =>
        a.title.toLowerCase().localeCompare(b.title.toLowerCase())
      );
    } else if (sortOption === "Recent") {
      // Sort by ID (assuming higher IDs are more recent)
      // If ID is not available, fall back to title length or reverse alphabetical
      filtered = [...filtered].sort((a, b) => {
        const aId = a.id || 0;
        const bId = b.id || 0;
        if (aId && bId) {
          return bId - aId; // Higher ID first (more recent)
        }
        // Fallback: sort by title length (shorter titles first, assuming newer)
        return a.title.length - b.title.length;
      });
    }

    setFilteredProjects(filtered);
  }, [
    projects,
    searchTerm,
    selectedTechnologies,
    sortOption,
    selectedCategory,
  ]);

  const toggleSidebar = () => {
    const newState = !collapsed;
    setSidebarCollapsed(newState);
    onSidebarStateChange?.(newState);
  };

  const toggleTechnology = (tech: string) => {
    setSelectedTechnologies((prev) =>
      prev.includes(tech) ? prev.filter((t) => t !== tech) : [...prev, tech]
    );
  };

  const getTechnologyCount = (tech: string) => {
    return projects.filter((project) => project.technologies?.includes(tech))
      .length;
  };

  const clearAllFilters = () => {
    setSearchTerm("");
    setSelectedTechnologies([]);
  };

  const toggleDescription = (projectId: string | number) => {
    const key = projectId.toString();
    setExpandedDescriptions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const toggleTechnologies = (projectId: string | number) => {
    const key = projectId.toString();
    setExpandedTechnologies((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Add missing handler function
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthenticating(true);
    setAdminError(null);

    try {
      const { user } = await signInWithSupabase(adminUsername, adminPassword);

      // If we get here, the user is successfully authenticated and is the admin
      setIsAdminMode(true);
      try {
        sessionStorage.setItem("isAdminMode", "true");
        sessionStorage.setItem("adminUserId", user.id);
      } catch (e) {
        console.error("Failed to save admin status:", e);
      }
      setAdminError(null);
      setShowAdminForm(false);
    } catch (error: any) {
      // Handle different error cases
      if (error.message?.includes("Access denied")) {
        setAdminError("Access denied. Only the original admin can log in.");
      } else if (error.message?.includes("Invalid login credentials")) {
        setAdminError("Invalid email or password.");
      } else if (error.message?.includes("Email not confirmed")) {
        setAdminError("Please confirm your email before logging in.");
      } else {
        setAdminError(error.message || "Failed to authenticate");
      }
      console.error(error);
    } finally {
      setIsAuthenticating(false);
    }
  };

  // Add missing handler functions
  const handleSidebarToggle = () => {
    // On mobile: toggle visibility
    if (window.innerWidth < 768) {
      setIsMobileNavOpen(!isMobileNavOpen);
    }
    // On desktop: toggle collapse
    else {
      const newState = !collapsed;
      setSidebarCollapsed(newState);
      onSidebarStateChange?.(newState);
    }
  };

  const handleCategoryLongPressStart = useCallback(() => {
    if (adminLongPress || showAdminForm) return;
    setAdminLongPress(true);
    setShowAdminForm(true);
    setAdminPressProgress(0);

    setTimeout(() => {
      const loginForm = document.querySelector(".admin-login-form");
      if (loginForm) {
        loginForm.classList.add("scale-100", "opacity-100");
      }
    }, 100);
  }, [adminLongPress, showAdminForm]);

  const handleLongPressProgress = useCallback((progress: number) => {
    setAdminPressProgress(progress);
  }, []);

  const handleCategoryLongPressEnd = () => {
    if (longPressTimer.current) {
      clearInterval(longPressTimer.current);
      longPressTimer.current = null;
    }
    setAdminLongPress(false);
    setAdminPressProgress(0);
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

    if (!confirm(`Are you sure you want to delete this project?`)) {
      return;
    }

    try {
      setIsDeleting((prev) => ({ ...prev, [id]: true }));
      setDeleteError(null);

      const success = await deleteProject(id);

      if (success) {
        setFilteredProjects((prev) => prev.filter((p) => p.id !== id));
        console.log(`Project with ID ${id} deleted successfully`);
      } else {
        throw new Error(`Failed to delete project with ID ${id}`);
      }
    } catch (error) {
      console.error("Error deleting project:", error);
      setDeleteError(
        error instanceof Error ? error.message : "An unknown error occurred"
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
      // Find the original project
      const originalProject = filteredProjects.find(
        (p) => (p.id?.toString() || p.title) === editingProject
      );

      if (!originalProject || !originalProject.id) {
        throw new Error("Original project not found or missing ID");
      }

      // Prepare the updated project data - only include changed fields
      const updatedProject: Partial<Project> = {
        id: originalProject.id,
      };

      // Only include fields that have been modified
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
        updatedProject.image = editForm.image || null;
      }
      if (
        editForm.video !== undefined &&
        editForm.video !== originalProject.video
      ) {
        updatedProject.video = editForm.video || null;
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
        updatedProject.github = editForm.github || null;
      }
      if (
        editForm.liveDemo !== undefined &&
        editForm.liveDemo !== originalProject.liveDemo
      ) {
        updatedProject.liveDemo = editForm.liveDemo || null;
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

      console.log("Updating project with data:", updatedProject);

      // Use the updateProject function from the data layer
      const success = await updateProject(originalProject.id, updatedProject);

      if (!success) {
        throw new Error("Failed to update project in database");
      }

      console.log("Project updated successfully");

      // Create the fully updated project for local state
      const fullyUpdatedProject = {
        ...originalProject,
        ...updatedProject,
      };

      // Update the local state
      setFilteredProjects((prev) =>
        prev.map((p) => (p.id === originalProject.id ? fullyUpdatedProject : p))
      );

      // Close the edit form
      setEditingProject(null);
      setEditForm({});
    } catch (error) {
      console.error("Error saving project:", error);
      setSaveError(
        error instanceof Error ? error.message : "An unknown error occurred"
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

  // Handle starting edit mode
  const handleStartEdit = (projectId: string | number) => {
    const project = filteredProjects.find(
      (p) => (p.id?.toString() || p.title) === projectId.toString()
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
  const categories: NavCategory[] = [
    {
      id: "All",
      label: "All",
      icon: <Home className="h-4 w-4" />,
      onLongPressStart: handleCategoryLongPressStart,
      onLongPressEnd: handleCategoryLongPressEnd,
      onLongPressProgress: handleLongPressProgress,
      longPressActive: adminLongPress,
      longPressProgress: adminPressProgress,
    },
    { id: "Design", label: "Design", icon: <Palette className="h-4 w-4" /> },
    { id: "Animation", label: "Animation", icon: <Film className="h-4 w-4" /> },
    { id: "Coding", label: "Coding", icon: <Code className="h-4 w-4" /> },
  ];

  // Debug fullscreen state
  useEffect(() => {
    if (isFullscreenOpen) {
      console.log("Fullscreen opened with video:", fullscreenVideo);
    }
  }, [isFullscreenOpen, fullscreenVideo]);

  // Check for existing admin session on mount
  useEffect(() => {
    const checkExistingSession = async () => {
      try {
        const user = await getCurrentUser();
        if (user) {
          // Check if this user is the original admin
          const isAdmin = await checkAdminStatus(user.id);
          if (isAdmin) {
            setIsAdminMode(true);
          } else {
            // This user is authenticated but not the admin - sign them out
            console.log("User authenticated but not admin - signing out");
            await signOutFromSupabase();
          }
        }
      } catch (error) {
        console.error("Error checking existing session:", error);
        // If there's an error, make sure we're signed out
        try {
          await signOutFromSupabase();
        } catch (signOutError) {
          console.error("Error signing out:", signOutError);
        }
      }
    };

    checkExistingSession();
  }, []);

  return (
    <div className="flex w-full">
      {/* Mobile Nav Toggle Button */}
      {!isMobileNavOpen && (
        <button
          onClick={handleSidebarToggle}
          className={cn(
            `md:hidden fixed top-[74px] right-4 z-40 p-2.5 rounded-lg transition-colors duration-300`,
            theme === "light"
              ? "bg-gray-100 border-gray-300/50 text-gray-700 hover:text-gray-900 shadow-md"
              : "bg-gray-900 border border-white/10 text-white/70 hover:text-white shadow-md"
          )}
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
      )}

      {/* Sidebar with improved mobile layout - Make it full viewport height */}
      <div
        className={cn(
          "fixed top-0 h-screen backdrop-blur-sm border-r transition-all duration-300 z-30",
          // Light/dark mode styling
          theme === "light"
            ? "bg-gray-50/95 border-gray-300/30"
            : "bg-gray-950/95 border-white/10",
          // Mobile: full width when open, hidden when closed
          "md:left-0 md:w-auto",
          isMobileNavOpen ? "left-0 w-full" : "-left-full",
          // Desktop: controlled width based on collapse state
          "md:translate-x-0",
          collapsed ? "md:w-16" : "md:w-56"
        )}
      >
        <div className="flex flex-col h-full pt-16">
          {/* Mobile close button */}
          {isMobileNavOpen && (
            <button
              className={cn(
                "md:hidden fixed top-4 right-4 p-2.5 z-40 rounded-lg shadow-md",
                theme === "light"
                  ? "bg-gray-100 border-gray-300/50 text-gray-700 hover:text-gray-900"
                  : "bg-gray-900 border border-white/10 text-gray-300 hover:text-white"
              )}
              onClick={handleSidebarToggle}
              aria-label="Close menu"
            >
              <span>✕</span>
            </button>
          )}

          {/* Desktop collapse button */}
          <button
            className={cn(
              "hidden md:flex self-start p-4 -mt-12",
              theme === "light"
                ? "text-black hover:text-black/55"
                : "text-gray-300 hover:text-white"
            )}
            onClick={handleSidebarToggle}
            aria-label="Toggle sidebar"
          >
            <span>{collapsed ? "→" : "←"}</span>
          </button>

          <NavBar
            categories={categories}
            selectedCategory={selectedCategory}
            onCategoryChange={(categoryId) => {
              if (!adminLongPress) {
                setSelectedCategory(categoryId as ProjectCategory);
                if (window.innerWidth < 768) {
                  setIsMobileNavOpen(false);
                }
              }
            }}
            orientation="vertical"
            className="px-4"
            collapsed={collapsed && !isMobileNavOpen}
          />

          {/* Admin section */}
          <div
            className={cn(
              "mt-auto border-t",
              theme === "light" ? "border-gray-200" : "border-white/5",
              "p-4 mb-16",
              collapsed && !isMobileNavOpen ? "hidden md:block" : "",
              !showAdminForm && !isAdminMode ? "hidden" : ""
            )}
          >
            {!isAdminMode ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  {!collapsed && (
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Lock className="h-3 w-3" />
                      <span>Admin Access</span>
                    </div>
                  )}
                  <button
                    onClick={() => {
                      setShowAdminForm(false);
                      setAdminLongPress(false);
                    }}
                    className="text-gray-500 hover:text-gray-400 text-xs"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>

                <AnimatePresence>
                  {showAdminForm && !collapsed && (
                    <motion.form
                      onSubmit={handleAdminLogin}
                      className="space-y-2"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <input
                        type="email"
                        placeholder="Email"
                        value={adminUsername}
                        onChange={(e) => setAdminUsername(e.target.value)}
                        className={cn(
                          "w-full rounded px-2 py-1 text-xs",
                          theme === "light"
                            ? "bg-gray-100 text-gray-900 border border-gray-300"
                            : "bg-gray-900 text-white border border-gray-800"
                        )}
                        required
                      />
                      <input
                        type="password"
                        placeholder="Password"
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        className={cn(
                          "w-full rounded px-2 py-1 text-xs",
                          theme === "light"
                            ? "bg-gray-100 text-gray-900 border border-gray-300"
                            : "bg-gray-900 text-white border border-gray-800"
                        )}
                        required
                      />
                      {adminError && (
                        <p className="text-red-400 text-xs">{adminError}</p>
                      )}
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={isAuthenticating}
                          className="flex-1 bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs py-1 px-2 rounded"
                        >
                          {isAuthenticating ? "..." : "Login"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowAdminForm(false)}
                          className="bg-gray-900 text-gray-400 text-xs py-1 px-2 rounded"
                        >
                          Cancel
                        </button>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="space-y-3">
                <div
                  className={cn(
                    "flex items-center gap-2 text-xs mb-2",
                    theme === "light" ? "text-green-600" : "text-green-500/70",
                    collapsed && "justify-center"
                  )}
                >
                  <div
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      theme === "light" ? "bg-green-600" : "bg-green-500/70"
                    )}
                  ></div>
                  {!collapsed && <span>Admin Active</span>}
                </div>

                {!collapsed && (
                  <>
                    <a
                      href="/admin/upload"
                      className={cn(
                        "flex items-center gap-2 w-full text-xs transition-colors",
                        theme === "light"
                          ? "text-gray-600 hover:text-gray-900"
                          : "text-gray-400 hover:text-gray-300"
                      )}
                    >
                      <PlusCircle className="h-3 w-3" />
                      <span>Add Project</span>
                    </a>
                    <button
                      onClick={handleAdminLogout}
                      className={cn(
                        "w-full text-xs py-1 px-2 rounded mt-2 transition-colors",
                        theme === "light"
                          ? "bg-gray-100 hover:bg-gray-200 text-gray-600 border border-gray-300"
                          : "bg-gray-900 hover:bg-gray-800 text-gray-400"
                      )}
                    >
                      Exit Admin Mode
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main content area with improved mobile spacing */}
      <div
        className={cn(
          "flex-1 min-h-screen transition-all duration-300 mt-0",
          "md:ml-0",
          collapsed ? "md:ml-16" : "md:ml-56"
        )}
      >
        <div className="px-4 sm:px-4 py-1 sm:py-3">
          {/* Error display for operations */}
          {deleteError && (
            <div
              className={cn(
                "p-3 mb-6 rounded-md",
                theme === "light"
                  ? "bg-red-100/70 border-red-300 text-red-800"
                  : "bg-red-900/30 border-red-500 text-red-200",
                "transition-colors duration-300"
              )}
            >
              {deleteError}
            </div>
          )}
          {saveError && (
            <div
              className={cn(
                "p-3 mb-6 rounded-md",
                theme === "light"
                  ? "bg-red-100/70 border-red-300 text-red-800"
                  : "bg-red-900/30 border-red-500 text-red-200",
                "transition-colors duration-300"
              )}
            >
              {saveError}
            </div>
          )}
          {/* Enhanced loading spinner animation with better visibility */}
          {isLoading && (
            <div className="flex flex-col justify-center items-center py-16">
              <div className="relative">
                <div
                  className={cn(
                    "animate-spin rounded-full h-14 w-14 border-4 transition-colors duration-300",
                    theme === "light"
                      ? "border-gray-300 border-t-blue-500 border-r-blue-500"
                      : "border-gray-700 border-t-blue-500 border-r-blue-500"
                  )}
                ></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div
                    className={cn(
                      "h-8 w-8 rounded-full",
                      theme === "light" ? "bg-gray-50" : "bg-gray-950"
                    )}
                  ></div>
                </div>
              </div>
              <p
                className={cn(
                  "mt-4 text-sm animate-pulse",
                  theme === "light" ? "text-gray-600" : "text-gray-400"
                )}
              >
                Loading{" "}
                {selectedCategory === "All"
                  ? "all"
                  : selectedCategory.toLowerCase()}{" "}
                projects...
              </p>
            </div>
          )}
          {/* Projects Grid with improved mobile layout */}
          {!isLoading && (
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedCategory}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4, ease: "easeInOut" }}
                className="max-w-7xl mx-auto"
              >
                {/* Improved header for mobile with better spacing */}
                <div
                  className="flex flex-col sm:flex-row sm:justify-between items-start sm:items-center mb-2 sm:mb-1 border-b pb-0 sm:pb-1 gap-2 sm:gap-3 pt-16 md:pt-4"
                  style={{
                    borderColor:
                      theme === "light"
                        ? "#e5e7eb"
                        : "rgba(255, 255, 255, 0.1)",
                  }}
                >
                  <h1
                    className={cn(
                      "text-xl sm:text-2xl font-bold",
                      theme === "light" ? "text-gray-900" : "text-white"
                    )}
                  >
                    {selectedCategory} Projects
                  </h1>

                  {/* Repositioned sort selector for mobile */}
                  <div className="flex items-center self-end ml-auto py-0">
                    <span
                      className={cn(
                        "hidden sm:inline text-sm mr-2",
                        theme === "light" ? "text-gray-600" : "text-gray-400"
                      )}
                    >
                      Sort:
                    </span>
                    <div className="relative group z-10">
                      <button
                        className={cn(
                          "flex items-center gap-1.5 text-xs sm:text-sm px-1.5 py-1 sm:px-2 sm:py-1 rounded-md border transition-colors",
                          theme === "light"
                            ? "bg-gray-50 border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-100"
                            : "bg-gray-900/80 border-white/10 text-gray-300 hover:border-white/20"
                        )}
                      >
                        {sortOption === "A-Z" ? (
                          <>
                            <SortAsc className="h-3 w-3" />
                            <span className="hidden sm:inline">A-Z</span>
                          </>
                        ) : (
                          <>
                            <Clock className="h-3 w-3" />
                            <span className="hidden sm:inline">Recent</span>
                          </>
                        )}
                      </button>
                      <div
                        className={cn(
                          "absolute right-0 top-full mt-1 backdrop-blur-sm rounded-md overflow-hidden shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all",
                          theme === "light"
                            ? "bg-white border border-gray-200"
                            : "bg-gray-900/95 border border-white/10"
                        )}
                      >
                        <button
                          onClick={() => setSortOption("A-Z")}
                          className={cn(
                            "flex items-center gap-2 w-full px-2 py-1.5 text-xs text-left",
                            theme === "light"
                              ? sortOption === "A-Z"
                                ? "bg-gray-100"
                                : "hover:bg-gray-50"
                              : sortOption === "A-Z"
                              ? "bg-gray-800/80"
                              : "hover:bg-gray-800/80",
                            theme === "light"
                              ? "text-gray-700"
                              : "text-gray-300"
                          )}
                        >
                          <SortAsc className="h-3 w-3" />
                          <span>A-Z</span>
                        </button>
                        <button
                          onClick={() => setSortOption("Recent")}
                          className={cn(
                            "flex items-center gap-2 w-full px-2 py-1.5 text-xs text-left",
                            theme === "light"
                              ? sortOption === "Recent"
                                ? "bg-gray-100"
                                : "hover:bg-gray-50"
                              : sortOption === "Recent"
                              ? "bg-gray-800/80"
                              : "hover:bg-gray-800/80",
                            theme === "light"
                              ? "text-gray-700"
                              : "text-gray-300"
                          )}
                        >
                          <Clock className="h-3 w-3" />
                          <span>Recent</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Optimized mobile grid layout with less wasted space */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                  {filteredProjects.map((project) => (
                    <div
                      key={project.id || project.title}
                      className={cn(
                        "rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02] flex flex-col min-h-[500px]",
                        theme === "light"
                          ? "bg-gray-50 border border-gray-200"
                          : "bg-gray-950 border border-white/10"
                      )}
                    >
                      {/* Media section */}
                      <div
                        className="relative aspect-video overflow-hidden group"
                        onClick={() => {
                          if (project.video) {
                            console.log(
                              "Container clicked for video:",
                              project.video
                            );
                            setFullscreenVideo(project.video);
                            setIsFullscreenOpen(true);
                          }
                        }}
                      >
                        {project.video ? (
                          <>
                            <video
                              src={project.video}
                              autoPlay={project.videoAutoplay !== false}
                              muted
                              loop
                              playsInline
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 cursor-pointer"
                              onClick={(e) => {
                                e.stopPropagation();
                                console.log("Video clicked:", project.video);
                                if (project.video) {
                                  setFullscreenVideo(project.video);
                                  setIsFullscreenOpen(true);
                                }
                              }}
                              onError={(e) => {
                                console.error(
                                  "Video failed to load:",
                                  project.video,
                                  e
                                );
                              }}
                            />
                            {/* Fullscreen indicator */}
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-events-none">
                              <div className=" backdrop-blur-lg rounded-full p-4 border border-white/30">
                                <Maximize className="w-4 h-4 text-white" />
                              </div>
                            </div>
                          </>
                        ) : project.image ? (
                          <div
                            className="relative w-full h-full cursor-pointer group"
                            onClick={() => {
                              console.log(
                                "Image clicked for fullscreen:",
                                project.image
                              );
                              if (project.image) {
                                setFullscreenImage(project.image);
                                setIsFullscreenOpen(true);
                              }
                            }}
                          >
                            <ImageWithFallback
                              src={project.image}
                              alt={project.title}
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 pointer-events-none"
                            />
                            {/* Fullscreen indicator */}
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-events-none">
                              <div className="backdrop-blur-lg rounded-full p-4 border border-white/30">
                                <Maximize className="w-4 h-4 text-white" />
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div
                            className={cn(
                              "w-full h-full flex items-center justify-center",
                              theme === "light" ? "bg-gray-200" : "bg-gray-800"
                            )}
                          >
                            <span
                              className={cn(
                                "text-sm",
                                theme === "light"
                                  ? "text-gray-500"
                                  : "text-gray-400"
                              )}
                            >
                              No preview available
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Content section */}
                      <div className="p-6">
                        <div className="flex items-start justify-between mb-3">
                          <h3
                            className={cn(
                              "text-2xl font-semibold font-inter-tight line-clamp-2",
                              theme === "light" ? "text-gray-900" : "text-white"
                            )}
                          >
                            {project.title}
                          </h3>
                          {isAdminMode && (
                            <div className="flex gap-1 ml-2">
                              <button
                                onClick={() =>
                                  handleStartEdit(project.id || project.title)
                                }
                                className="p-1 text-gray-400 hover:text-blue-400 transition-colors"
                                aria-label="Edit project"
                              >
                                <Edit className="h-3 w-3" />
                              </button>
                              <button
                                onClick={() => handleDeleteProject(project.id)}
                                disabled={isDeleting[project.id || 0]}
                                className="p-1 text-gray-400 hover:text-red-400 transition-colors disabled:opacity-50"
                                aria-label="Delete project"
                              >
                                {isDeleting[project.id || 0] ? (
                                  <div className="animate-spin h-3 w-3 border border-red-400 border-t-transparent rounded-full"></div>
                                ) : (
                                  <Trash2 className="h-3 w-3" />
                                )}
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="mb-4">
                          <p
                            className={cn(
                              "text-sm leading-relaxed",
                              theme === "light"
                                ? "text-gray-600"
                                : "text-gray-300",
                              !expandedDescriptions[
                                project.id?.toString() || project.title
                              ] && "line-clamp-3"
                            )}
                          >
                            {project.description}
                          </p>
                          {project.description &&
                            project.description.length > 150 && (
                              <button
                                onClick={() =>
                                  toggleDescription(project.id || project.title)
                                }
                                className={cn(
                                  "mt-2 text-xs font-medium transition-colors",
                                  theme === "light"
                                    ? "text-blue-600 hover:text-blue-700"
                                    : "text-blue-400 hover:text-blue-300"
                                )}
                              >
                                {expandedDescriptions[
                                  project.id?.toString() || project.title
                                ]
                                  ? "Read Less"
                                  : "Read More"}
                              </button>
                            )}
                        </div>

                        {/* Technologies */}
                        {project.technologies &&
                          project.technologies.length > 0 && (
                            <div className="mb-4">
                              <div className="flex flex-wrap gap-1">
                                {(expandedTechnologies[
                                  project.id?.toString() || project.title
                                ]
                                  ? project.technologies
                                  : project.technologies.slice(0, 2)
                                ).map((tech, techIndex) => (
                                  <span
                                    key={techIndex}
                                    className={cn(
                                      "px-2 py-1 text-xs rounded-full border transition-colors",
                                      theme === "light"
                                        ? "bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200"
                                        : "bg-blue-900/30 text-blue-300 border-blue-800/50 hover:bg-blue-800/50"
                                    )}
                                  >
                                    {tech}
                                  </span>
                                ))}
                                {!expandedTechnologies[
                                  project.id?.toString() || project.title
                                ] &&
                                  project.technologies.length > 2 && (
                                    <span
                                      className={cn(
                                        "px-2 py-1 text-xs rounded-full border",
                                        theme === "light"
                                          ? "bg-gray-100 text-gray-600 border-gray-200"
                                          : "bg-gray-800 text-gray-400 border-gray-700"
                                      )}
                                    >
                                      +{project.technologies.length - 2}
                                    </span>
                                  )}
                              </div>
                              {project.technologies.length > 2 && (
                                <button
                                  onClick={() =>
                                    toggleTechnologies(
                                      project.id || project.title
                                    )
                                  }
                                  className={cn(
                                    "mt-2 text-xs font-medium transition-all duration-200 hover:scale-105",
                                    theme === "light"
                                      ? "text-blue-600 hover:text-blue-700"
                                      : "text-blue-400 hover:text-blue-300"
                                  )}
                                >
                                  {expandedTechnologies[
                                    project.id?.toString() || project.title
                                  ]
                                    ? "Show Less"
                                    : "Show More"}
                                </button>
                              )}
                            </div>
                          )}

                        {/* Action buttons */}
                        <div className="flex gap-2 mt-auto">
                          {hasValidUrl(
                            editingProject ===
                              (project.id?.toString() || project.title)
                              ? editForm.liveDemo
                              : project.liveDemo || project.live_demo
                          ) && (
                            <a
                              href={fixUrl(
                                editingProject ===
                                  (project.id?.toString() || project.title)
                                  ? editForm.liveDemo || ""
                                  : project.liveDemo || project.live_demo || ""
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={cn(
                                "flex items-center gap-1 px-3 py-1.5 text-xs rounded-md transition-colors",
                                theme === "light"
                                  ? "bg-blue-600 text-white hover:bg-blue-700"
                                  : "bg-blue-600 text-white hover:bg-blue-500"
                              )}
                            >
                              <ExternalLink className="h-3 w-3" />
                              <span>Demo</span>
                            </a>
                          )}
                          {hasValidUrl(
                            editingProject ===
                              (project.id?.toString() || project.title)
                              ? editForm.github
                              : project.github
                          ) && (
                            <a
                              href={fixUrl(
                                editingProject ===
                                  (project.id?.toString() || project.title)
                                  ? editForm.github || ""
                                  : project.github || ""
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={cn(
                                "flex items-center gap-1 px-3 py-1.5 text-xs rounded-md transition-colors",
                                theme === "light"
                                  ? "bg-gray-800 text-white hover:bg-gray-700"
                                  : "bg-gray-700 text-white hover:bg-gray-600"
                              )}
                            >
                              <Github className="h-3 w-3" />
                              <span>Code</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* Mobile nav backdrop */}
      {isMobileNavOpen && (
        <div
          onClick={() => setIsMobileNavOpen(false)}
          className="md:hidden fixed inset-0 bg-black/50 z-20"
        />
      )}

      {/* Admin login modal */}
      {!isAdminMode && showAdminForm && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowAdminForm(false);
              setAdminLongPress(false);
            }
          }}
        >
          <motion.div
            className={cn(
              "p-6 rounded-lg shadow-xl max-w-md w-full admin-login-form",
              theme === "light" ? "bg-gray-100" : "bg-gray-900",
              theme === "light"
                ? "border border-gray-300"
                : "border border-white/10"
            )}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h2
                className={cn(
                  "text-lg font-medium",
                  theme === "light" ? "text-gray-900" : "text-white"
                )}
              >
                Admin Access
              </h2>
              <button
                onClick={() => {
                  setShowAdminForm(false);
                  setAdminLongPress(false);
                }}
                className="text-gray-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <input
                  type="email"
                  placeholder="Email"
                  value={adminUsername}
                  onChange={(e) => setAdminUsername(e.target.value)}
                  className={cn(
                    "w-full rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500",
                    theme === "light"
                      ? "bg-gray-50 border border-gray-300 text-gray-900"
                      : "bg-gray-800 border border-gray-700 text-white"
                  )}
                  required
                />
              </div>
              <div>
                <input
                  type="password"
                  placeholder="Password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className={cn(
                    "w-full rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500",
                    theme === "light"
                      ? "bg-gray-50 border border-gray-300 text-gray-900"
                      : "bg-gray-800 border border-gray-700 text-white"
                  )}
                  required
                />
              </div>
              {adminError && (
                <p className="text-red-400 text-sm">{adminError}</p>
              )}
              <button
                type="submit"
                disabled={isAuthenticating}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2 px-4 rounded-lg transition-colors disabled:opacity-50"
              >
                {isAuthenticating ? "Authenticating..." : "Login"}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}

      {/* Edit Project Modal */}
      {editingProject && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => {
            setEditingProject(null);
            setEditForm({});
            setSaveError(null);
          }}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className={cn(
              "p-6 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto",
              theme === "light" ? "bg-gray-100" : "bg-gray-900",
              theme === "light"
                ? "border border-gray-300"
                : "border border-white/10"
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-6">
              <h2
                className={cn(
                  "text-xl font-bold",
                  theme === "light" ? "text-gray-900" : "text-white"
                )}
              >
                Edit Project
              </h2>
              <button
                onClick={() => {
                  setEditingProject(null);
                  setEditForm({});
                  setSaveError(null);
                }}
                className="text-gray-400 hover:text-white"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {saveError && (
              <div className="mb-4 p-3 bg-red-900/30 border border-red-500/30 rounded-md text-red-300 text-sm">
                {saveError}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveProject();
              }}
              className="space-y-4"
            >
              {/* Title */}
              <div>
                <label className="block text-sm font-medium mb-2">Title</label>
                <input
                  type="text"
                  value={editForm.title || ""}
                  onChange={(e) =>
                    setEditForm({ ...editForm, title: e.target.value })
                  }
                  className={cn(
                    "w-full rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500",
                    theme === "light"
                      ? "bg-gray-50 border border-gray-300 text-gray-900"
                      : "bg-gray-800 border border-gray-700 text-white"
                  )}
                />
              </div>
              {/* Description */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Description
                </label>
                <textarea
                  value={editForm.description || ""}
                  onChange={(e) =>
                    setEditForm({ ...editForm, description: e.target.value })
                  }
                  rows={4}
                  className={cn(
                    "w-full rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500",
                    theme === "light"
                      ? "bg-gray-50 border border-gray-300 text-gray-900"
                      : "bg-gray-800 border border-gray-700 text-white"
                  )}
                />
              </div>
              {/* Image URL */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Image URL (full URL or /filename for public folder)
                </label>
                <input
                  type="text"
                  value={editForm.image || ""}
                  onChange={(e) =>
                    setEditForm({ ...editForm, image: e.target.value })
                  }
                  placeholder="https://example.com/image.jpg or /image.jpg"
                  className={cn(
                    "w-full rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500",
                    theme === "light"
                      ? "bg-gray-50 border border-gray-300 text-gray-900"
                      : "bg-gray-800 border border-gray-700 text-white"
                  )}
                />
              </div>
              {/* Video URL */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Video URL (full URL or /filename for public folder)
                </label>
                <input
                  type="text"
                  value={editForm.video || ""}
                  onChange={(e) =>
                    setEditForm({ ...editForm, video: e.target.value })
                  }
                  placeholder="https://example.com/video.mp4 or /video.mp4"
                  className={cn(
                    "w-full rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500",
                    theme === "light"
                      ? "bg-gray-50 border border-gray-300 text-gray-900"
                      : "bg-gray-800 border border-gray-700 text-white"
                  )}
                />
              </div>
              {/* Video Autoplay */}
              <div className="flex items-center">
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
                  className="mr-2"
                />
                <label htmlFor="videoAutoplay" className="text-sm font-medium">
                  Video Autoplay
                </label>
              </div>
              {/* Technologies */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Technologies (comma-separated)
                </label>
                <input
                  type="text"
                  value={editForm.technologies || ""}
                  onChange={(e) =>
                    setEditForm({ ...editForm, technologies: e.target.value })
                  }
                  className={cn(
                    "w-full rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500",
                    theme === "light"
                      ? "bg-gray-50 border border-gray-300 text-gray-900"
                      : "bg-gray-800 border border-gray-700 text-white"
                  )}
                />
              </div>
              {/* GitHub URL */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  GitHub URL
                </label>
                <input
                  type="text"
                  value={editForm.github || ""}
                  onChange={(e) =>
                    setEditForm({ ...editForm, github: e.target.value })
                  }
                  placeholder="https://github.com/user/repo or /repo-link"
                  className={cn(
                    "w-full rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500",
                    theme === "light"
                      ? "bg-gray-50 border border-gray-300 text-gray-900"
                      : "bg-gray-800 border border-gray-700 text-white"
                  )}
                />
              </div>
              {/* Live Demo URL */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Live Demo URL
                </label>
                <input
                  type="text"
                  value={editForm.liveDemo || ""}
                  onChange={(e) =>
                    setEditForm({ ...editForm, liveDemo: e.target.value })
                  }
                  placeholder="https://demo.com or /demo-page"
                  className={cn(
                    "w-full rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500",
                    theme === "light"
                      ? "bg-gray-50 border border-gray-300 text-gray-900"
                      : "bg-gray-800 border border-gray-700 text-white"
                  )}
                />
              </div>{" "}
              {/* Featured */}
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="featured"
                  checked={editForm.featured || false}
                  onChange={(e) =>
                    setEditForm({ ...editForm, featured: e.target.checked })
                  }
                  className="mr-2"
                />
                <label htmlFor="featured" className="text-sm font-medium">
                  Featured Project
                </label>
              </div>
              {/* Tags */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Categories
                </label>
                <div className="flex flex-wrap gap-2">
                  {["Design", "Animation", "Coding"].map((tag) => (
                    <label key={tag} className="flex items-center">
                      <input
                        type="checkbox"
                        checked={
                          editForm.tags?.includes(tag as ProjectCategory) ||
                          false
                        }
                        onChange={(e) => {
                          const currentTags = editForm.tags || [];
                          if (e.target.checked) {
                            setEditForm({
                              ...editForm,
                              tags: [...currentTags, tag as ProjectCategory],
                            });
                          } else {
                            setEditForm({
                              ...editForm,
                              tags: currentTags.filter((t) => t !== tag),
                            });
                          }
                        }}
                        className="mr-2"
                      />
                      <span className="text-sm">{tag}</span>
                    </label>
                  ))}
                </div>
              </div>
              {/* Action buttons */}
              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-2 px-4 rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSaving ? (
                    <>
                      <div className="animate-spin h-4 w-4 border border-white border-t-transparent rounded-full"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Save Changes
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProject(null);
                    setEditForm({});
                    setSaveError(null);
                  }}
                  className="px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}

      {/* Fullscreen Media Modal */}
      <AnimatePresence>
        {isFullscreenOpen && (fullscreenVideo || fullscreenImage) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-4"
            onClick={() => setIsFullscreenOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="relative max-w-4xl max-h-[90vh] w-full bg-white dark:bg-gray-900 rounded-2xl overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close button */}
              <button
                onClick={() => {
                  console.log("Closing fullscreen");
                  setIsFullscreenOpen(false);
                  setFullscreenVideo(null);
                  setFullscreenImage(null);
                }}
                className="absolute top-4 right-4 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors z-10 bg-white/90 dark:bg-black/50 rounded-full p-2 shadow-lg"
                aria-label="Close fullscreen"
              >
                <X className="h-6 w-6" />
              </button>

              {/* Fullscreen content */}
              {fullscreenVideo ? (
                <video
                  src={fullscreenVideo}
                  autoPlay
                  controls
                  className="w-full h-auto max-h-[85vh] object-contain"
                  onClick={(e) => e.stopPropagation()}
                />
              ) : fullscreenImage ? (
                <img
                  src={fullscreenImage}
                  alt="Fullscreen view"
                  className="w-full h-auto max-h-[85vh] object-contain pointer-events-none"
                  onClick={(e) => e.stopPropagation()}
                />
              ) : null}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
