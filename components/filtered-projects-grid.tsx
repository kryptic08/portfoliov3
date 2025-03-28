"use client";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { Project } from "@/components/projects-grid";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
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
} from "lucide-react";
import NavBar, { NavCategory } from "@/components/ui/NavBar";
import { AUTH_CREDENTIALS } from "@/lib/constants";
import {
  supabase,
  getProjects,
  getProjectsByTag,
  getFeaturedProjects,
  addProject,
  updateProject,
  deleteProject,
} from "@/data/projects";
import ImageWithFallback from "@/components/ImageWithFallback";
import { useTheme } from "@/context/ThemeProvider";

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

  return true;
};

// Fix URL to ensure it has proper protocol
const fixUrl = (url: string): string => {
  if (!url) return url;

  // Leave data URLs as they are
  if (url.startsWith("data:")) return url;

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

export default function FilteredProjectsGrid({
  projects,
  initialSidebarState = false,
  onSidebarStateChange,
}: FilteredProjectsGridProps) {
  const { theme } = useTheme(); // Add this hook to get current theme
  const [selectedCategory, setSelectedCategory] =
    useState<ProjectCategory>("All");
  const [filteredProjects, setFilteredProjects] = useState<Project[]>(projects);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(initialSidebarState);
  const [expandedDescriptions, setExpandedDescriptions] = useState<
    Record<string, boolean>
  >({});
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState<Record<string, boolean>>({});
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [adminUsername, setAdminUsername] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminError, setAdminError] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [showAdminForm, setShowAdminForm] = useState(false);
  const [editingProject, setEditingProject] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditFormType>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // New state for sorting
  const [sortOption, setSortOption] = useState<SortOption>("A-Z");

  // Improved Admin long-press state
  const [adminLongPress, setAdminLongPress] = useState(false);
  const [adminPressProgress, setAdminPressProgress] = useState(0);
  const longPressTimer = useRef<NodeJS.Timeout | null>(null);
  const longPressStartTime = useRef<number>(0);
  const LONG_PRESS_DURATION = 5000; // 5 seconds

  // Enhanced long press detection with better event handling
  const handleCategoryLongPressStart = useCallback(() => {
    if (adminLongPress || showAdminForm) return;
    setAdminLongPress(true);

    // Show the login form
    setShowAdminForm(true);

    // Reset the progress
    setAdminPressProgress(0);

    // Create a popup effect for the login form
    setTimeout(() => {
      const loginForm = document.querySelector(".admin-login-form");
      if (loginForm) {
        loginForm.classList.add("scale-100", "opacity-100");
      }
    }, 100);
  }, [adminLongPress, showAdminForm]);

  // Add progress handler
  const handleLongPressProgress = useCallback((progress: number) => {
    setAdminPressProgress(progress);
  }, []);

  // Clear the long press timer
  const clearLongPressTimer = () => {
    if (longPressTimer.current) {
      clearInterval(longPressTimer.current);
      longPressTimer.current = null;
    }
    setAdminLongPress(false);
    setAdminPressProgress(0);
  };

  // Handle long press end
  const handleCategoryLongPressEnd = () => {
    clearLongPressTimer();
  };

  // Toggle description expansion
  const toggleDescription = (projectTitle: string) => {
    setExpandedDescriptions((prev) => ({
      ...prev,
      [projectTitle]: !prev[projectTitle],
    }));
  };

  // Add a debug function to check all project links
  const debugAllProjectLinks = (projects: Project[]) => {
    if (!projects || projects.length === 0) return;
    console.log("=== Debugging All Project Links ===");
    projects.forEach((project) => {
      console.log(`Project: ${project.title} (ID: ${project.id})`);
      console.log(`- liveDemo: ${project.liveDemo || "N/A"}`);
      console.log(`- live_demo: ${project.live_demo || "N/A"}`);
      console.log(`- github: ${project.github || "N/A"}`);
      console.log(`- Has valid liveDemo? ${hasValidUrl(project.liveDemo)}`);
      console.log(`- Has valid live_demo? ${hasValidUrl(project.live_demo)}`);
      console.log("------------------------");
    });
  };

  // Initial load of projects from Supabase
  useEffect(() => {
    async function loadInitialProjects() {
      setIsLoading(true);
      try {
        let data: Project[];

        if (selectedCategory === "All") {
          data = await getProjects();
        } else {
          data = await getProjectsByTag(selectedCategory);
        }

        // ALWAYS log all links on initial load - this helps debugging
        console.log("🔍 Checking all project links on initial load:");
        logAllLinks(data);

        // Debug all links in admin mode
        if (isAdminMode) {
          debugAllProjectLinks(data);
        }

        // Apply sorting to the loaded data
        sortProjects(data, sortOption);
      } catch (error) {
        console.error("Failed to load projects:", error);
      } finally {
        setIsLoading(false);
      }
    }

    loadInitialProjects();
  }, [isAdminMode]); // Add isAdminMode as a dependency

  // Filter projects when category changes
  useEffect(() => {
    async function fetchProjectsByCategory() {
      setIsLoading(true);
      try {
        // Add a small delay to make the loading state more noticeable
        // when switching between categories (better UX feedback)
        await new Promise((resolve) => setTimeout(resolve, 600));

        let data: Project[];

        if (selectedCategory === "All") {
          data = await getProjects();
        } else {
          data = await getProjectsByTag(selectedCategory);
        }

        // Apply sorting to the filtered data
        sortProjects(data, sortOption);
      } catch (error) {
        console.error(`Error fetching ${selectedCategory} projects:`, error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchProjectsByCategory();
  }, [selectedCategory]);

  // Apply sorting when sort option changes - with added safety checks
  useEffect(() => {
    // Make sure filteredProjects is a valid array before attempting to sort
    if (
      filteredProjects &&
      Array.isArray(filteredProjects) &&
      filteredProjects.length > 0
    ) {
      const sortedProjects = [...filteredProjects];
      sortProjects(sortedProjects, sortOption);
    }
  }, [sortOption]);

  // Sort projects helper function
  const sortProjects = (projects: Project[], option: SortOption) => {
    let sortedData = [...projects];

    if (option === "A-Z") {
      sortedData.sort((a, b) => a.title.localeCompare(b.title));
    } else if (option === "Recent") {
      // Sort by ID in descending order (assuming higher ID means more recent)
      sortedData.sort((a, b) => {
        const idA = a.id || 0;
        const idB = b.id || 0;
        return idB - idA;
      });
    }

    setFilteredProjects(sortedData);
  };

  // Handle project deletion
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
        // Remove from local state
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

  // Handle admin login
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthenticating(true);
    setAdminError(null);

    try {
      if (
        adminUsername === AUTH_CREDENTIALS.username &&
        adminPassword === AUTH_CREDENTIALS.password
      ) {
        setIsAdminMode(true);
        try {
          sessionStorage.setItem("isAdminMode", "true");
        } catch (e) {
          console.error("Failed to save admin status:", e);
        }
        setAdminError(null);
        setShowAdminForm(false);
      } else {
        setAdminError("Invalid credentials");
      }
    } catch (error) {
      setAdminError("Failed to authenticate");
      console.error(error);
    } finally {
      setIsAuthenticating(false);
    }
  };

  // Handle admin logout
  const handleAdminLogout = () => {
    setIsAdminMode(false);
    setAdminUsername("");
    setAdminPassword("");
    // Clear admin status from sessionStorage
    try {
      sessionStorage.removeItem("isAdminMode");
    } catch (e) {
      console.error("Failed to clear admin status:", e);
    }
  };

  // Toggle admin form visibility
  const toggleAdminForm = () => {
    setShowAdminForm(!showAdminForm);
    // Clear form when hiding
    if (showAdminForm) {
      setAdminUsername("");
      setAdminPassword("");
      setAdminError(null);
    }
  };

  // Start editing a project - Fix the live demo field loading
  const handleEditProject = (project: Project) => {
    console.log("📝 Loading project for editing:", project);

    // Determine which live demo field to use (handle both camelCase and snake_case)
    const liveDemoValue = project.liveDemo || project.live_demo || "";
    console.log("🔗 Live demo value being loaded:", liveDemoValue);

    // For image/video URLs, detect kirbycope links to show in the UI
    let imageValue = project.image || "";
    let videoValue = project.video || "";

    // Flag if this is a kirbycope media
    const isKirbycopeMedia =
      project.is_kirbycope_media ||
      (imageValue && imageValue.includes("video.kirbycope.com")) ||
      (videoValue && videoValue.includes("video.kirbycope.com"));

    // For kirbycope URLs, you might want to extract just the filename for editing
    if (isKirbycopeMedia) {
      console.log("🎬 Detected kirbycope media");
    }

    setEditingProject(project.title);
    setEditForm({
      title: project.title,
      description: project.description,
      technologies: project.technologies,
      github: project.github || "",
      liveDemo: liveDemoValue,
      image: imageValue,
      video: videoValue,
      featured: project.featured || false,
      tags: (project.tags || []) as ProjectCategory[],
      is_kirbycope_media: isKirbycopeMedia, // Add this field to the edit form
    });
    setSaveError(null);
  };

  // Cancel editing
  const handleCancelEdit = () => {
    setEditingProject(null);
    setEditForm({});
    setSaveError(null);
  };

  // Handle form field changes
  const handleEditFormChange = (
    field: string,
    value: string | boolean | string[] | ProjectCategory[]
  ) => {
    setEditForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Improved save function to avoid live demo field issues
  const handleSaveProject = async (originalProject: Project) => {
    if (!originalProject.id) {
      setSaveError("Cannot update project without ID");
      return;
    }

    if (!isAdminMode) {
      setSaveError("You must be in admin mode to edit projects");
      return;
    }

    setIsSaving(true);
    setSaveError(null);

    try {
      // Validate required fields
      if (!editForm.title?.trim()) {
        throw new Error("Title is required");
      }

      if (!editForm.description?.trim()) {
        throw new Error("Description is required");
      }

      // Ensure we're working with a number ID
      const projectId = Number(originalProject.id);

      if (isNaN(projectId)) {
        throw new Error(`Invalid project ID: ${originalProject.id}`);
      }

      console.log(`🔍 Preparing update for project ${projectId}`);

      // Format technologies if it's a string
      const updatedEditForm = { ...editForm };
      if (typeof updatedEditForm.technologies === "string") {
        updatedEditForm.technologies = (updatedEditForm.technologies as string)
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);
      }

      // Create a minimal update object with only the essential fields
      const updatedProject: Partial<Project> = {
        title: updatedEditForm.title?.trim(),
        description: updatedEditForm.description?.trim(),
      };

      // Only include these fields if they have values
      if (Array.isArray(updatedEditForm.technologies)) {
        updatedProject.technologies = updatedEditForm.technologies;
      }

      if (
        Array.isArray(updatedEditForm.tags) &&
        updatedEditForm.tags.length > 0
      ) {
        updatedProject.tags = [...updatedEditForm.tags] as unknown as string[]; // Cast back to string[] for the API
      } else {
        updatedProject.tags = [];
      }

      // Handle URL fields
      // For links, keep values in the local state regardless of API success
      const githubValue = updatedEditForm.github?.trim() || undefined; // Changed null to undefined
      const liveDemoValue = updatedEditForm.liveDemo?.trim() || undefined; // Changed null to undefined

      updatedProject.github = githubValue;
      updatedProject.liveDemo = liveDemoValue;

      // Handle image and video URLs
      updatedProject.image = updatedEditForm.image?.trim() || undefined; // Changed null to undefined
      updatedProject.video = updatedEditForm.video?.trim() || undefined; // Changed null to undefined

      // Boolean fields
      updatedProject.featured = Boolean(updatedEditForm.featured);

      console.log(`📝 Update payload:`, updatedProject);

      // Update in Supabase
      const success = await updateProject(projectId, updatedProject);

      // Even if parts of the update fail, update our local state
      console.log(`🔄 Updating local state with:`, {
        liveDemo: liveDemoValue,
        github: githubValue,
      });

      // Update local state immediately with links regardless of API success
      setFilteredProjects((prev) =>
        prev.map((p) => {
          if (p.id === projectId) {
            return {
              ...p,
              ...updatedProject,
              liveDemo: liveDemoValue, // Explicitly set these fields for UI
              github: githubValue,
            };
          }
          return p;
        })
      );

      // Only clear form and show success if the database update worked
      if (success) {
        console.log(`✅ Project with ID ${projectId} updated successfully`);

        // Exit edit mode
        setEditingProject(null);
        setEditForm({});

        // Refresh data after a short delay
        setTimeout(async () => {
          try {
            const updatedProjects =
              selectedCategory === "All"
                ? await getProjects()
                : await getProjectsByTag(selectedCategory);

            console.log("🔄 Refreshed projects:", updatedProjects);
            sortProjects(updatedProjects, sortOption);
          } catch (refreshError) {
            console.error("Error refreshing data after update:", refreshError);
          }
        }, 500);
      } else {
        throw new Error(
          `Update failed for project ID ${projectId}. See console for details.`
        );
      }
    } catch (error) {
      console.error("Error saving project:", error);
      setSaveError(
        error instanceof Error ? error.message : "An unknown error occurred"
      );
    } finally {
      setIsSaving(false);
    }
  };

  // Handle form field changes for technologies specifically
  const handleTechnologiesChange = (value: string) => {
    const techArray = value
      .split(",")
      .map((t) => t.trim())
      .filter((t) => t);
    handleEditFormChange("technologies", techArray);
  };

  const toggleTagInEditForm = (tag: ProjectCategory) => {
    const currentTags = editForm.tags || [];
    if (currentTags.includes(tag)) {
      handleEditFormChange(
        "tags",
        currentTags.filter((t) => t !== tag)
      );
    } else {
      handleEditFormChange("tags", [...currentTags, tag]);
    }
  };

  // Define the categories for the navbar with the long press handler for All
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

  // Combined handler for sidebar toggle
  const handleSidebarToggle = () => {
    // On mobile: toggle visibility
    if (window.innerWidth < 768) {
      setIsMobileNavOpen(!isMobileNavOpen);
    }
    // On desktop: toggle collapse
    else {
      const newState = !sidebarCollapsed;
      setSidebarCollapsed(newState);
      onSidebarStateChange?.(newState);
    }
  };

  // Add effect to check for admin status on load - Add better debugging
  useEffect(() => {
    try {
      const adminStatus = sessionStorage.getItem("isAdminMode") === "true";
      console.log("FilteredProjectsGrid - Admin mode:", adminStatus);
      if (adminStatus) {
        setIsAdminMode(true);
      }
    } catch (e) {
      console.error("Failed to check admin status:", e);
    }
  }, []);

  // Improve rendering of the edit form with better feedback
  const renderEditForm = (project: Project) => (
    <div className="space-y-4">
      {/* Edit mode header */}
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-medium text-blue-400">Editing Project</h3>
        <div className="flex gap-2">
          <button
            title="Save Changes"
            disabled={isSaving}
            className="text-green-400 hover:text-green-300 p-1 rounded-full hover:bg-green-900/20 transition-colors disabled:opacity-50"
            onClick={() => handleSaveProject(project)}
          >
            {isSaving ? (
              <div className="h-4 w-4 border-2 border-t-transparent border-green-400 rounded-full animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
          </button>
          <button
            title="Cancel"
            className="text-gray-400 hover:text-gray-300 p-1 rounded-full hover:bg-gray-800 transition-colors"
            onClick={handleCancelEdit}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Title field */}
      <div>
        <label className="block text-xs text-gray-400 mb-1">
          Title <span className="text-red-400">*</span>
        </label>
        <input
          type="text"
          value={editForm.title || ""}
          onChange={(e) => handleEditFormChange("title", e.target.value)}
          className="w-full bg-gray-900 border border-gray-800 rounded px-2 py-1 text-sm"
          required
        />
      </div>

      {/* Description field */}
      <div>
        <label className="block text-xs text-gray-400 mb-1">
          Description <span className="text-red-400">*</span>
        </label>
        <textarea
          value={editForm.description || ""}
          onChange={(e) => handleEditFormChange("description", e.target.value)}
          className="w-full bg-gray-900 border border-gray-800 rounded px-2 py-1 text-sm h-20"
          required
        />
      </div>

      {/* Media URLs - Fixed structure */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-xs text-gray-400 mb-1">Image URL</label>
          <input
            type="text"
            value={editForm.image || ""}
            onChange={(e) => handleEditFormChange("image", e.target.value)}
            className="w-full bg-gray-900 border border-gray-800 rounded px-2 py-1 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">Video URL</label>
          <input
            type="text"
            value={editForm.video || ""}
            onChange={(e) => handleEditFormChange("video", e.target.value)}
            className="w-full bg-gray-900 border border-gray-800 rounded px-2 py-1 text-xs"
          />
        </div>
      </div>

      {/* Technologies field */}
      <div>
        <label className="block text-xs text-gray-400 mb-1">
          Technologies (comma-separated)
        </label>
        <input
          type="text"
          value={
            Array.isArray(editForm.technologies)
              ? editForm.technologies.join(", ")
              : editForm.technologies || ""
          }
          onChange={(e) => handleTechnologiesChange(e.target.value)}
          className="w-full bg-gray-900 border border-gray-800 rounded px-2 py-1 text-xs"
        />
      </div>

      {/* External links */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-xs text-gray-400 mb-1">GitHub URL</label>
          <input
            type="url"
            value={editForm.github || ""}
            onChange={(e) => handleEditFormChange("github", e.target.value)}
            className="w-full bg-gray-900 border border-gray-800 rounded px-2 py-1 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">
            Live Demo URL
          </label>
          <input
            type="url"
            value={editForm.liveDemo || ""}
            onChange={(e) => handleEditFormChange("liveDemo", e.target.value)}
            className="w-full bg-gray-900 border border-gray-800 rounded px-2 py-1 text-xs"
          />
        </div>
      </div>

      {/* Tags selection */}
      <div>
        <label className="block text-xs text-gray-400 mb-1">Categories</label>
        <div className="flex flex-wrap gap-1">
          {["Coding", "Design", "Animation"].map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTagInEditForm(tag as ProjectCategory)}
              className={cn(
                "px-2 py-0.5 text-xs rounded-full border",
                (editForm.tags || []).includes(tag as ProjectCategory)
                  ? "bg-blue-900/50 text-blue-100 border-blue-700"
                  : "bg-gray-900 text-gray-300 border-gray-700"
              )}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Featured toggle */}
      <div className="flex items-center">
        <input
          type="checkbox"
          id={`featured-${project.title}`}
          checked={editForm.featured || false}
          onChange={(e) => handleEditFormChange("featured", e.target.checked)}
          className="mr-2"
        />
        <label
          htmlFor={`featured-${project.title}`}
          className="text-xs text-gray-300"
        >
          Featured project
        </label>
      </div>

      {/* Save error message */}
      {saveError && (
        <div className="text-red-400 text-xs px-2 py-1 bg-red-900/20 border border-red-500/30 rounded">
          {saveError}
        </div>
      )}
    </div>
  );

  // Improve the grid layout for better mobile display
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

      {/* Sidebar with improved mobile layout */}
      <div
        className={cn(
          "fixed top-[70px] h-[calc(100vh-70px)] backdrop-blur-sm border-r transition-all duration-300 z-30",
          // Light/dark mode styling
          theme === "light"
            ? "bg-gray-50/95 border-gray-300/30"
            : "bg-gray-950/95 border-white/10",
          // Mobile: full width when open, hidden when closed
          "md:left-0 md:w-auto",
          isMobileNavOpen ? "left-0 w-full" : "-left-full",
          // Desktop: controlled width based on collapse state
          "md:translate-x-0",
          sidebarCollapsed ? "md:w-16" : "md:w-56"
        )}
      >
        <div className="flex flex-col h-full">
          {/* Split mobile close button and desktop collapse button */}
          {/* Mobile close button */}
          {isMobileNavOpen && (
            <button
              className={cn(
                "md:hidden fixed top-[5px] right-4 p-2.5 z-40 rounded-lg shadow-md",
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
              "hidden md:flex self-start p-4 mt-0",
              theme === "light"
                ? "text-black hover:text-black/55"
                : "text-gray-300 hover:text-white"
            )}
            onClick={handleSidebarToggle}
            aria-label="Toggle sidebar"
          >
            <span>{sidebarCollapsed ? "→" : "←"}</span>
          </button>

          <NavBar
            categories={categories}
            selectedCategory={selectedCategory}
            onCategoryChange={(categoryId) => {
              // Only change category if not in long press mode
              if (!adminLongPress) {
                setSelectedCategory(categoryId as ProjectCategory);
                // Auto-close sidebar on mobile after selection
                if (window.innerWidth < 768) {
                  setIsMobileNavOpen(false);
                }
              }
            }}
            orientation="vertical"
            className="px-4"
            collapsed={sidebarCollapsed && !isMobileNavOpen}
          />

          {/* Admin section with hidden login - only show when activated */}
          <div
            className={cn(
              "mt-auto border-t",
              theme === "light" ? "border-gray-200" : "border-white/5",
              "p-4",
              sidebarCollapsed && !isMobileNavOpen ? "hidden md:block" : "",
              !showAdminForm && !isAdminMode ? "hidden" : ""
            )}
          >
            {!isAdminMode ? (
              // Simple admin login form - only visible after long press
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  {!sidebarCollapsed && (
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
                  {showAdminForm && !sidebarCollapsed && (
                    <motion.form
                      onSubmit={handleAdminLogin}
                      className="space-y-2"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <input
                        type="text"
                        placeholder="Username"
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
              // Admin controls when logged in
              <div className="space-y-3">
                <div
                  className={cn(
                    "flex items-center gap-2 text-xs mb-2",
                    // Improved colors for both modes
                    theme === "light" ? "text-green-600" : "text-green-500/70",
                    sidebarCollapsed && "justify-center"
                  )}
                >
                  <div
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      theme === "light" ? "bg-green-600" : "bg-green-500/70"
                    )}
                  ></div>
                  {!sidebarCollapsed && <span>Admin Active</span>}
                </div>

                {!sidebarCollapsed && (
                  <>
                    <Link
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
                    </Link>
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
          "flex-1 min-h-screen transition-all duration-300 mt-[35px]",
          "md:ml-0",
          sidebarCollapsed ? "md:ml-16" : "md:ml-56"
        )}
      >
        <div className="px-4 sm:px-4 py-1 sm:py-3">
          {" "}
          {/* Reduced side padding on mobile */}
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
                  className="flex flex-col sm:flex-row sm:justify-between items-start sm:items-center mb-2 sm:mb-1 border-b pb-0 sm:pb-1 gap-2 sm:gap-3"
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
                        "rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02]",
                        theme === "light"
                          ? "bg-gray-50 border border-gray-200"
                          : "bg-gray-950 border border-white/10"
                      )}
                    >
                      {/* Admin controls overlay at the very top of the card */}
                      {isAdminMode && (
                        <div className="absolute top-2 right-2 z-10 flex gap-1 bg-gray-900/70 backdrop-blur-sm p-1 rounded-lg">
                          <button
                            title="Edit Project"
                            className="text-blue-400 hover:text-blue-300 p-1 rounded-full hover:bg-blue-900/20 transition-colors"
                            onClick={() => handleEditProject(project)}
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            title="Delete Project"
                            disabled={isDeleting[project.id ?? 0]}
                            className="text-red-400 hover:text-red-300 p-1 rounded-full hover:bg-red-900/20 transition-colors"
                            onClick={() =>
                              project.id && handleDeleteProject(project.id)
                            }
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}

                      {/* Media container with fixed aspect ratio */}
                      <div className="relative aspect-video w-full overflow-hidden">
                        {project.image && (
                          <div className="w-full h-full relative">
                            {/* Background blur version */}
                            <div className="absolute inset-0 w-full h-full">
                              <ImageWithFallback
                                src={project.image}
                                alt=""
                                className="w-full h-full object-cover blur-[2px] scale-110"
                                isGitHubHosted={
                                  project.source === "uploaded_to_github" ||
                                  (!!project.media_repo_owner &&
                                    !!project.media_repo_name)
                                }
                              />
                              <div className="absolute inset-0 bg-black/20" />
                            </div>

                            {/* Main image */}
                            <div className="relative w-full h-full flex items-center justify-center">
                              <ImageWithFallback
                                src={project.image}
                                alt={project.title}
                                className="max-w-full max-h-full object-contain"
                                isGitHubHosted={
                                  project.source === "uploaded_to_github" ||
                                  (!!project.media_repo_owner &&
                                    !!project.media_repo_name)
                                }
                              />
                            </div>
                          </div>
                        )}
                        {!project.image && project.video && (
                          <div className="w-full h-full bg-gray-900 relative">
                            {/* Video background blur */}
                            <div className="absolute inset-0 w-full h-full">
                              <video
                                src={fixUrl(project.video)}
                                className="w-full h-full object-cover blur-[2px] scale-110"
                                autoPlay
                                loop
                                muted
                                playsInline
                              />
                              <div className="absolute inset-0 bg-black/30" />
                            </div>

                            {/* Main video */}
                            <div className="relative w-full h-full flex items-center justify-center">
                              <video
                                src={fixUrl(project.video)}
                                className="max-w-full max-h-full object-contain"
                                autoPlay
                                loop
                                muted
                                playsInline
                                controls
                                onError={(e) => {
                                  // Show useful error message if video fails to load
                                  console.error(
                                    `Failed to load video for project: ${project.title}, URL: ${project.video}`
                                  );
                                  e.currentTarget.style.display = "none";

                                  // Find parent container for the fallback
                                  const parent = e.currentTarget.closest(
                                    ".w-full.h.full.bg-gray-900"
                                  );
                                  if (parent) {
                                    // Create fallback content with more info for kirbycope URLs
                                    const isKirbycopeUrl =
                                      project.video?.includes("kirbycope");
                                    parent.innerHTML = `
                                    <div class="w-full h-full bg-gradient-to-br from-gray-700 to-gray-900 flex flex-col items-center justify-center text-center px-2 backdrop-blur-md">
                                      <span class="text-3xl mb-2">🎬</span>
                                      <p class="text-xs text-gray-400">Video failed to load
                                      (still updating from the site)</p>
                                      ${
                                        isKirbycopeUrl
                                          ? `<p class="text-[10px] text-amber-400 mt-1 break-all">Media URL: ${project.video}</p>`
                                          : ""
                                      }
                                      <a href="${fixUrl(
                                        project.video
                                      )}" target="_blank" rel="noopener noreferrer" 
                                       class="mt-2 text-[10px] bg-blue-900/50 hover:bg-blue-800 text-blue-200 px-2 py-1 rounded transition-colors">
                                      Open video in new tab
                                      </a>
                                    </div>
                                    `;
                                  }
                                }}
                              ></video>
                            </div>
                          </div>
                        )}
                        {!project.image && !project.video && (
                          <div className="w-full h-full bg-gradient-to-br from-gray-700 to-gray-900 backdrop-blur-md flex flex-col items-center justify-center">
                            <span className="text-4xl mb-2">🚀</span>
                            <p className="text-xs text-gray-400">
                              No media available
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Project details with improved mobile spacing */}
                      <div className="p-3 sm:p-4">
                        {editingProject === project.title ? (
                          renderEditForm(project)
                        ) : (
                          <>
                            {/* Project title with mobile optimization */}
                            <div className="flex justify-between items-start">
                              <h3
                                className={cn(
                                  "text-base sm:text-lg font-bold break-words hyphens-auto",
                                  theme === "light"
                                    ? "text-gray-900"
                                    : "text-white"
                                )}
                              >
                                {project.title}
                              </h3>
                            </div>

                            {/* Project tags with better wrapping on small screens */}
                            {project.tags && project.tags.length > 0 && (
                              <div className="mt-1 flex flex-wrap gap-1">
                                {project.tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className={cn(
                                      "text-xs py-0.5 px-1.5 rounded transition-colors",
                                      // Light mode styles
                                      theme === "light" && {
                                        "bg-blue-50 text-blue-700 border border-blue-200":
                                          tag === "Coding",
                                        "bg-purple-50 text-purple-700 border border-purple-200":
                                          tag === "Design",
                                        "bg-amber-50 text-amber-700 border border-amber-200":
                                          tag === "Animation",
                                      },
                                      // Dark mode styles
                                      theme === "dark" && {
                                        "bg-blue-900/30 text-white/70 border border-blue-500/30":
                                          tag === "Coding",
                                        "bg-purple-900/30 text-white/70 border border-purple-500/30":
                                          tag === "Design",
                                        "bg-amber-900/30 text-white/70 border border-amber-500/30":
                                          tag === "Animation",
                                      }
                                    )}
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* More responsive description handling */}
                            <div className="mt-2">
                              <button
                                className="flex items-start w-full text-left group"
                                onClick={() => toggleDescription(project.title)}
                              >
                                <div className="flex-1">
                                  <p
                                    className={cn(
                                      "text-xs sm:text-sm", // Smaller text on mobile
                                      theme === "light"
                                        ? "text-gray-600"
                                        : "text-gray-300",
                                      !expandedDescriptions[project.title]
                                        ? "line-clamp-2"
                                        : "whitespace-pre-wrap text-justify"
                                    )}
                                  >
                                    {project.description}
                                  </p>
                                </div>
                                <span className="ml-1 sm:ml-2 text-gray-400 group-hover:text-white transition-colors flex-shrink-0 mt-0 sm:mt-1">
                                  {expandedDescriptions[project.title] ? (
                                    <ChevronUp className="w-3 h-3 sm:w-4 sm:h-4" />
                                  ) : (
                                    <ChevronDown className="w-3 h-3 sm:w-4 sm:h-4" />
                                  )}
                                </span>
                              </button>
                            </div>

                            {/* Optimized tech stack display for mobile */}
                            {project.technologies && (
                              <div className="mt-2 sm:mt-3 flex flex-wrap gap-1">
                                {project.technologies
                                  .slice(0, 3)
                                  .map((tech, i) => (
                                    <span
                                      key={i}
                                      className={cn(
                                        "px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs border transition-colors",
                                        theme === "light"
                                          ? "bg-gray-100 text-gray-700 border-gray-300"
                                          : "bg-gray-900 text-gray-300 border-white/5"
                                      )}
                                    >
                                      {tech}
                                    </span>
                                  ))}
                                {project.technologies.length > 3 && (
                                  <span
                                    className={cn(
                                      "px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs border transition-colors",
                                      theme === "light"
                                        ? "bg-gray-100 text-gray-700 border-gray-300"
                                        : "bg-gray-900 text-gray-300 border-white/5"
                                    )}
                                  >
                                    +{project.technologies.length - 3} more
                                  </span>
                                )}
                              </div>
                            )}

                            {/* External links */}
                            <div className="mt-4 flex justify-end gap-2">
                              {/* GitHub link */}
                              {hasValidUrl(project.github) && (
                                <a
                                  href={project.github}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="GitHub Repository"
                                  className={cn(
                                    "p-2 rounded-full transition-all",
                                    theme === "light"
                                      ? "text-gray-700 hover:text-gray-900 bg-gray-100 border border-gray-300 hover:border-gray-400"
                                      : "text-white/70 hover:text-white bg-gray-900 border border-white/5 hover:border-white/20"
                                  )}
                                >
                                  <Github className="w-4 h-4" />
                                </a>
                              )}

                              {/* Ultra-Robust Live Demo Link */}
                              {(() => {
                                // Get any demo URL available - check all possible properties and formats
                                const demoUrl =
                                  project.liveDemo ||
                                  project.live_demo ||
                                  // Use optional access with empty string fallback instead of directly accessing properties
                                  // that might not exist in the Project interface
                                  (project as any)?.liveDemoUrl ||
                                  (project as any)?.live_demo_url ||
                                  "";

                                // Log all link data in admin mode to help debugging
                                if (isAdminMode) {
                                  console.log(
                                    `Project ${project.title} (ID: ${project.id}) links:`,
                                    {
                                      liveDemo: project.liveDemo,
                                      live_demo: project.live_demo,
                                      anyValidUrl: hasValidUrl(demoUrl),
                                      urlToUse: demoUrl,
                                    }
                                  );
                                }

                                // Display button if we have any valid URL
                                if (hasValidUrl(demoUrl)) {
                                  return (
                                    <a
                                      href={demoUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      title="View Live Demo"
                                      className={cn(
                                        "p-2 rounded-full transition-all",
                                        theme === "light"
                                          ? "text-gray-700 hover:text-gray-900 bg-gray-100 border border-gray-300 hover:border-blue-400"
                                          : "text-white/70 hover:text-white bg-gray-900 border border-blue-500/30 hover:border-blue-400/50 hover:bg-blue-800/90"
                                      )}
                                    >
                                      <ExternalLink className="w-4 h-4" />
                                    </a>
                                  );
                                }
                                return null;
                              })()}
                            </div>
                          </>
                        )}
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
                  type="text"
                  placeholder="Username"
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
    </div>
  );
}
