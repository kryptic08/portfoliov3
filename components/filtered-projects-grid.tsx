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
} from "lucide-react";
import NavBar, { NavCategory } from "@/components/ui/NavBar";
import { ArrowUpRightIcon } from "lucide-react";
import { AUTH_CREDENTIALS } from "@/lib/constants";
import {
  getClientProjects,
  saveClientProjects,
  deleteClientProject,
  updateClientProject,
  createClientBackup,
  initializeClientStorage,
} from "@/lib/clientStorage";

// Define possible categories for filtering
export type ProjectCategory = "All" | "Design" | "Animation" | "Coding";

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
}

export default function FilteredProjectsGrid({
  projects,
  initialSidebarState = false,
  onSidebarStateChange,
}: FilteredProjectsGridProps) {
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
  // Update this line to use the new interface
  const [editForm, setEditForm] = useState<EditFormType>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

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
    console.log("Long press ended");
    clearLongPressTimer();
  };

  // Toggle description expansion
  const toggleDescription = (projectTitle: string) => {
    setExpandedDescriptions((prev) => ({
      ...prev,
      [projectTitle]: !prev[projectTitle],
    }));
  };

  // Filter projects when category changes
  useEffect(() => {
    // Always set loading state when filter changes
    if (selectedCategory === "All") {
      setFilteredProjects(projects);
      return;
    }

    // Enhanced filtering that considers both tags and technologies
    const filtered = projects.filter((project) => {
      return projectMatchesCategory(project, selectedCategory);
    });

    // Set the filtered projects and update state
    setFilteredProjects(filtered);

    // Log the result to help with debugging
    console.log(`Filtered to ${filtered.length} ${selectedCategory} projects`);
  }, [selectedCategory, projects]);

  // Helper function to check if a project matches a category
  const projectMatchesCategory = (
    project: Project,
    category: ProjectCategory
  ): boolean => {
    if (category === "All") return true;

    // If the project has explicit tags, ONLY use those for filtering
    if (project.tags && project.tags.length > 0) {
      return project.tags.includes(category);
    }

    // Only fall back to technology-based categorization if no tags exist
    switch (category) {
      case "Design":
        return (
          project.technologies?.some((tech) =>
            [
              "Photoshop",
              "Illustrator",
              "Figma",
              "Design",
              "UI",
              "UX",
              "MagicEraser",
            ].some((designTech) =>
              tech.toLowerCase().includes(designTech.toLowerCase())
            )
          ) || false
        );

      case "Animation":
        return (
          project.technologies?.some((tech) =>
            ["After Effects", "Animation", "Motion", "Blender", "Video"].some(
              (animTech) => tech.toLowerCase().includes(animTech.toLowerCase())
            )
          ) ||
          project.video !== undefined ||
          false
        );

      case "Coding":
        return (
          project.technologies?.some((tech) =>
            [
              "HTML",
              "CSS",
              "Javascript",
              "React",
              "Next",
              "Node",
              "API",
              "Tailwind",
              "Supabase",
              "Github",
              "Pages",
              "Web",
            ].some((codeTech) =>
              tech.toLowerCase().includes(codeTech.toLowerCase())
            )
          ) ||
          project.github !== undefined ||
          false
        );

      default:
        return false;
    }
  };

  // Handle project deletion with edge compatibility
  const handleDeleteProject = async (title: string) => {
    if (!isAdminMode) {
      setDeleteError("You must be in admin mode to delete projects");
      return;
    }

    if (!confirm(`Are you sure you want to delete "${title}"?`)) {
      return;
    }

    try {
      setIsDeleting((prev) => ({ ...prev, [title]: true }));
      setDeleteError(null);

      // Create Basic Auth header
      const credentials = btoa(
        `${AUTH_CREDENTIALS.username}:${AUTH_CREDENTIALS.password}`
      );
      const response = await fetch(
        `/api/projects?title=${encodeURIComponent(title)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Basic ${credentials}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok && !data.isEdgeRuntime) {
        throw new Error(data.error || "Failed to delete project");
      }

      // If we're using client storage or got an edge runtime response
      if (isUsingClientStorage || data.isEdgeRuntime) {
        // Delete from client storage
        const success = deleteClientProject(title);
        if (success) {
          const updatedProjects = getClientProjects();
          setClientProjects(updatedProjects);

          // Also update filtered projects directly
          setFilteredProjects((prev) => prev.filter((p) => p.title !== title));
          console.log(`Project ${title} deleted successfully (client storage)`);
        } else {
          throw new Error(
            `Failed to delete project "${title}" from client storage`
          );
        }
      } else {
        // Server-side deletion succeeded, update local state
        setFilteredProjects((prev) => prev.filter((p) => p.title !== title));
        console.log(`Project ${title} deleted successfully`);
      }
    } catch (error) {
      console.error("Error deleting project:", error);
      setDeleteError(
        error instanceof Error ? error.message : "An unknown error occurred"
      );
    } finally {
      setIsDeleting((prev) => ({ ...prev, [title]: false }));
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

  // Start editing a project
  const handleEditProject = (project: Project) => {
    setEditingProject(project.title);
    setEditForm({
      title: project.title,
      description: project.description,
      technologies: project.technologies,
      github: project.github || "",
      liveDemo: project.liveDemo || "",
      image: project.image || "",
      video: project.video || "",
      featured: project.featured || false,
      tags: project.tags || [],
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

  // Save edited project
  const handleSaveProject = async (originalTitle: string) => {
    if (!isAdminMode) {
      setSaveError("You must be in admin mode to edit projects");
      return;
    }

    setIsSaving(true);
    setSaveError(null);

    try {
      // Validate required fields
      if (!editForm.title || !editForm.description) {
        throw new Error("Title and description are required");
      }

      // Format technologies if it's a string
      const updatedEditForm = { ...editForm };
      if (typeof updatedEditForm.technologies === "string") {
        updatedEditForm.technologies = (updatedEditForm.technologies as string)
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);
      }

      // Create Basic Auth header
      const credentials = btoa(`admin:admin`);
      const response = await fetch("/api/projects/edit", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${credentials}`,
        },
        body: JSON.stringify({
          originalTitle,
          updatedProject: updatedEditForm,
        }),
      });

      const data = await response.json();

      if (!response.ok && !data.isEdgeRuntime) {
        throw new Error(data.error || "Failed to update project");
      }

      // If we're using client storage or got an edge runtime response
      if (isUsingClientStorage || data.isEdgeRuntime) {
        // Update in client storage
        // Ensure technologies is always a string array before updating
        if (typeof updatedEditForm.technologies === "string") {
          updatedEditForm.technologies = (
            updatedEditForm.technologies as string
          )
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean);
        }
        const success = updateClientProject(
          originalTitle,
          updatedEditForm as Partial<Project>
        );
        if (success) {
          const updatedProjects = getClientProjects();
          setClientProjects(updatedProjects);

          // Also update filtered projects directly
          setFilteredProjects((prev) =>
            prev.map((p) =>
              p.title === originalTitle
                ? { ...p, ...(updatedEditForm as Project) }
                : p
            )
          );
          console.log(
            `Project ${originalTitle} updated successfully (client storage)`
          );
        } else {
          throw new Error(
            `Failed to update project "${originalTitle}" in client storage`
          );
        }
      } else {
        // Server-side update succeeded, update local state with server response
        setFilteredProjects((prev) =>
          prev.map((p) =>
            p.title === originalTitle ? { ...p, ...data.updatedProject } : p
          )
        );
        console.log(`Project ${originalTitle} updated successfully`);
      }

      // Exit edit mode
      setEditingProject(null);
      setEditForm({});

      // No need to force reload when using client storage
      if (!isUsingClientStorage && !data.isEdgeRuntime) {
        setTimeout(() => {
          window.location.reload();
        }, 1000);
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

  // Modify the handleRestoreFromBackup function
  const handleRestoreFromBackup = async () => {
    if (!isAdminMode) {
      setDeleteError("You must be in admin mode to restore backups");
      return;
    }

    if (
      !confirm("Warning: This will restore from the last backup. Continue?")
    ) {
      return;
    }

    try {
      const credentials = btoa(
        `${AUTH_CREDENTIALS.username}:${AUTH_CREDENTIALS.password}`
      );
      const response = await fetch("/api/projects/restore", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${credentials}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.isEdgeRuntime) {
          alert(
            "Restore functionality is not available in the deployed environment. Please use the local development environment for this feature."
          );
          return;
        }
        throw new Error(data.error || "Failed to restore from backup");
      }

      // Show success message and reload
      alert("Successfully restored from backup");
      window.location.reload();
    } catch (error) {
      console.error("Error restoring from backup:", error);
      setDeleteError(
        error instanceof Error ? error.message : "Failed to restore from backup"
      );
    }
  };

  // Add effect to check for admin status on load
  useEffect(() => {
    try {
      const adminStatus = sessionStorage.getItem("isAdminMode") === "true";
      if (adminStatus) {
        setIsAdminMode(true);
      }
    } catch (e) {
      console.error("Failed to check admin status:", e);
    }
  }, []);

  // Add state for client-side projects
  const [clientProjects, setClientProjects] = useState<Project[]>([]);
  const [isUsingClientStorage, setIsUsingClientStorage] = useState(false);

  // Initialize client storage with server projects
  useEffect(() => {
    initializeClientStorage(projects);

    // Check if we have client-side projects
    const storedProjects = getClientProjects();
    if (storedProjects.length > 0) {
      setClientProjects(storedProjects);
      setIsUsingClientStorage(true);
    } else {
      setClientProjects(projects);
    }
  }, [projects]);

  // Use combined projects for display
  useEffect(() => {
    if (isUsingClientStorage) {
      // Use client storage for filtering
      if (selectedCategory === "All") {
        setFilteredProjects(clientProjects);
        return;
      }

      // Enhanced filtering that considers both tags and technologies
      const filtered = clientProjects.filter((project) => {
        return projectMatchesCategory(project, selectedCategory);
      });

      // Set the filtered projects and update state
      setFilteredProjects(filtered);
    } else {
      // Use server projects for filtering (original behavior)
      if (selectedCategory === "All") {
        setFilteredProjects(projects);
        return;
      }

      // Enhanced filtering that considers both tags and technologies
      const filtered = projects.filter((project) => {
        return projectMatchesCategory(project, selectedCategory);
      });

      // Set the filtered projects and update state
      setFilteredProjects(filtered);
    }

    // Log the result to help with debugging
    console.log(
      `Filtered to ${filteredProjects.length} ${selectedCategory} projects`
    );
  }, [selectedCategory, projects, clientProjects, isUsingClientStorage]);

  return (
    <div className="flex w-full">
      {/* Mobile Nav Toggle Button */}
      {!isMobileNavOpen && (
        <button
          onClick={handleSidebarToggle}
          className="md:hidden fixed top-[74px] right-4 z-40 p-2.5 bg-gray-900 rounded-lg border border-white/10 text-white/70 hover:text-white shadow-md"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
      )}

      {/* Sidebar with improved mobile layout */}
      <div
        className={cn(
          "fixed top-[70px] h-[calc(100vh-70px)] bg-gray-950/95 backdrop-blur-sm border-r border-white/10 transition-all duration-300 z-30",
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
              className="md:hidden fixed top-[5px] right-4 p-2.5 z-40 bg-gray-900 rounded-lg border border-white/10 text-gray-300 hover:text-white shadow-md"
              onClick={handleSidebarToggle}
              aria-label="Close menu"
            >
              <span>✕</span>
            </button>
          )}

          {/* Desktop collapse button */}
          <button
            className="hidden md:flex text-gray-300 hover:text-white self-start p-4 mt-0"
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
              "mt-auto border-t border-white/5 p-4",
              sidebarCollapsed && !isMobileNavOpen ? "hidden md:block" : "",
              !showAdminForm && !isAdminMode ? "hidden" : ""
            )}
          >
            {!isAdminMode ? (
              // Simple admin login form - only visible after long press
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  {!sidebarCollapsed && (
                    <>
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <Lock className="h-3 w-3" />
                        <span>Admin Access</span>
                      </div>
                      <button
                        onClick={() => setShowAdminForm(false)}
                        className="text-gray-500 hover:text-gray-400 text-xs"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </>
                  )}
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
                        className="w-full bg-gray-900 text-white border border-gray-800 rounded px-2 py-1 text-xs"
                        required
                      />
                      <input
                        type="password"
                        placeholder="Password"
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        className="w-full bg-gray-900 text-white border border-gray-800 rounded px-2 py-1 text-xs"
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
                    "flex items-center gap-2 text-xs text-green-500/70 mb-2",
                    sidebarCollapsed && "justify-center"
                  )}
                >
                  <div className="h-1.5 w-1.5 rounded-full bg-green-500/70"></div>
                  {!sidebarCollapsed && <span>Admin Active</span>}
                </div>

                {!sidebarCollapsed && (
                  <>
                    <Link
                      href="/admin/upload"
                      className="flex items-center gap-2 w-full text-xs text-gray-400 hover:text-gray-300 transition-colors"
                    >
                      <PlusCircle className="h-3 w-3" />
                      <span>Add Project</span>
                    </Link>

                    {/* Add restore button */}
                    <button
                      onClick={handleRestoreFromBackup}
                      className="flex items-center gap-2 w-full text-xs text-yellow-500 hover:text-yellow-400 transition-colors mt-2"
                    >
                      <span className="h-3 w-3">↺</span>
                      <span>Restore Backup</span>
                    </button>

                    <div className="mt-2 pt-2 border-t border-white/5">
                      <p className="text-xs text-gray-500 mb-1">
                        Project Management
                      </p>
                      <p className="text-xs text-gray-500/70">
                        Use trash icon to delete projects
                      </p>
                    </div>

                    <button
                      onClick={handleAdminLogout}
                      className="w-full bg-gray-900 hover:bg-gray-800 text-gray-400 text-xs py-1 px-2 rounded mt-2"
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

      {/* Main content area */}
      <div
        className={cn(
          "flex-1 min-h-screen transition-all duration-300 mt-[70px]",
          // Desktop: margin based on sidebar state
          "md:ml-0",
          sidebarCollapsed ? "md:ml-16" : "md:ml-56"
        )}
      >
        <div className="px-4 py-6">
          {/* Error display for delete operations */}
          {deleteError && (
            <div className="bg-red-900/30 border border-red-500 text-red-200 p-3 mb-6 rounded-md">
              {deleteError}
            </div>
          )}

          {saveError && (
            <div className="bg-red-900/30 border border-red-500 text-red-200 p-3 mb-6 rounded-md">
              {saveError}
            </div>
          )}

          {/* Projects Grid with animation */}
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedCategory}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="max-w-7xl mx-auto"
            >
              <h1 className="text-2xl font-bold mb-6 text-white border-b border-white/10 pb-3">
                {selectedCategory} Projects
              </h1>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProjects.map((project) => (
                  <div
                    key={project.title}
                    className="bg-gray-950 rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02] border border-white/10"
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
                          disabled={isDeleting[project.title]}
                          className="text-red-400 hover:text-red-300 p-1 rounded-full hover:bg-red-900/20 transition-colors"
                          onClick={() => handleDeleteProject(project.title)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}

                    <div className="relative aspect-video w-full overflow-hidden">
                      {project.image && (
                        <div className="w-full h-full relative">
                          <img
                            src={project.image}
                            alt={project.title}
                            className="absolute inset-0 w-full h-full object-cover"
                            style={{
                              filter: "blur(8px)",
                              transform: "scale(1.1)",
                            }}
                          />
                          <img
                            src={project.image}
                            alt={project.title}
                            className="absolute inset-0 w-full h-full object-contain"
                            onError={(e) => {
                              // Fallback if image fails to load
                              e.currentTarget.style.display = "none";
                              const parent = e.currentTarget.parentElement;
                              if (parent) {
                                parent.innerHTML = `<div class="w-full h-full bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center">
                                  <span class="text-4xl">🚀</span>
                                </div>`;
                              }
                            }}
                          />
                        </div>
                      )}
                      {!project.image && project.video && (
                        <div className="w-full h-full bg-gray-900 flex items-center justify-center">
                          <video
                            src={project.video}
                            autoPlay
                            loop
                            muted
                            playsInline
                            className="w-full h-full object-cover"
                          ></video>
                        </div>
                      )}
                      {!project.image && !project.video && (
                        <div className="w-full h-full bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center">
                          <span className="text-4xl">🚀</span>
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      {editingProject === project.title ? (
                        // Edit form
                        <div className="space-y-4">
                          {/* Edit mode header */}
                          <div className="flex justify-between items-center">
                            <h3 className="text-sm font-medium text-blue-400">
                              Editing Project
                            </h3>
                            <div className="flex gap-2">
                              <button
                                title="Save Changes"
                                disabled={isSaving}
                                className="text-green-400 hover:text-green-300 p-1 rounded-full hover:bg-green-900/20 transition-colors"
                                onClick={() => handleSaveProject(project.title)}
                              >
                                <Save className="h-4 w-4" />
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
                              Title
                            </label>
                            <input
                              type="text"
                              value={editForm.title || ""}
                              onChange={(e) =>
                                handleEditFormChange("title", e.target.value)
                              }
                              className="w-full bg-gray-900 border border-gray-800 rounded px-2 py-1 text-sm"
                            />
                          </div>

                          {/* Description field */}
                          <div>
                            <label className="block text-xs text-gray-400 mb-1">
                              Description
                            </label>
                            <textarea
                              value={editForm.description || ""}
                              onChange={(e) =>
                                handleEditFormChange(
                                  "description",
                                  e.target.value
                                )
                              }
                              className="w-full bg-gray-900 border border-gray-800 rounded px-2 py-1 text-sm h-20"
                            />
                          </div>

                          {/* Media URLs */}
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-xs text-gray-400 mb-1">
                                Image URL
                              </label>
                              <input
                                type="text"
                                value={editForm.image || ""}
                                onChange={(e) =>
                                  handleEditFormChange("image", e.target.value)
                                }
                                className="w-full bg-gray-900 border border-gray-800 rounded px-2 py-1 text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-xs text-gray-400 mb-1">
                                Video URL
                              </label>
                              <input
                                type="text"
                                value={editForm.video || ""}
                                onChange={(e) =>
                                  handleEditFormChange("video", e.target.value)
                                }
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
                              onChange={(e) =>
                                handleTechnologiesChange(e.target.value)
                              }
                              className="w-full bg-gray-900 border border-gray-800 rounded px-2 py-1 text-xs"
                            />
                          </div>

                          {/* External links */}
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-xs text-gray-400 mb-1">
                                GitHub URL
                              </label>
                              <input
                                type="url"
                                value={editForm.github || ""}
                                onChange={(e) =>
                                  handleEditFormChange("github", e.target.value)
                                }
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
                                onChange={(e) =>
                                  handleEditFormChange(
                                    "liveDemo",
                                    e.target.value
                                  )
                                }
                                className="w-full bg-gray-900 border border-gray-800 rounded px-2 py-1 text-xs"
                              />
                            </div>
                          </div>

                          {/* Tags selection */}
                          <div>
                            <label className="block text-xs text-gray-400 mb-1">
                              Categories
                            </label>
                            <div className="flex flex-wrap gap-1">
                              {["Coding", "Design", "Animation"].map((tag) => (
                                <button
                                  key={tag}
                                  type="button"
                                  onClick={() =>
                                    toggleTagInEditForm(tag as ProjectCategory)
                                  }
                                  className={cn(
                                    "px-2 py-0.5 text-xs rounded-full border",
                                    (editForm.tags || []).includes(
                                      tag as ProjectCategory
                                    )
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
                              onChange={(e) =>
                                handleEditFormChange(
                                  "featured",
                                  e.target.checked
                                )
                              }
                              className="mr-2"
                            />
                            <label
                              htmlFor={`featured-${project.title}`}
                              className="text-xs text-gray-300"
                            >
                              Featured project
                            </label>
                          </div>
                        </div>
                      ) : (
                        // Normal view
                        <>
                          <div className="flex justify-between items-start">
                            <h3 className="text-lg font-bold text-white">
                              {project.title}
                            </h3>
                          </div>

                          {/* Project tags display */}
                          {project.tags && project.tags.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {project.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className={cn(
                                    "text-xs py-0.5 px-1.5 rounded text-white/70",
                                    tag === "Coding" &&
                                      "bg-blue-900/30 border border-blue-500/30",
                                    tag === "Design" &&
                                      "bg-purple-900/30 border border-purple-500/30",
                                    tag === "Animation" &&
                                      "bg-amber-900/30 border border-amber-500/30"
                                  )}
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Collapsible description */}
                          <div className="mt-2">
                            <button
                              className="flex items-start w-full text-left group"
                              onClick={() => toggleDescription(project.title)}
                            >
                              <div className="flex-1">
                                <p
                                  className={cn(
                                    "text-gray-300 text-sm",
                                    !expandedDescriptions[project.title]
                                      ? "line-clamp-2"
                                      : "whitespace-pre-wrap text-justify"
                                  )}
                                >
                                  {project.description}
                                </p>
                              </div>
                              <span className="ml-2 text-gray-400 group-hover:text-white transition-colors flex-shrink-0 mt-1">
                                {expandedDescriptions[project.title] ? (
                                  <ChevronUp className="w-4 h-4" />
                                ) : (
                                  <ChevronDown className="w-4 h-4" />
                                )}
                              </span>
                            </button>
                          </div>

                          {/* Project technologies display */}
                          {project.technologies && (
                            <div className="mt-3 flex flex-wrap gap-1">
                              {project.technologies
                                .slice(0, 3)
                                .map((tech, i) => (
                                  <span
                                    key={i}
                                    className="bg-gray-900 text-xs px-2 py-1 rounded-full text-gray-300 border border-white/5"
                                  >
                                    {tech}
                                  </span>
                                ))}
                              {project.technologies.length > 3 && (
                                <span className="bg-gray-900 text-xs px-2 py-1 rounded-full text-gray-300 border border-white/5">
                                  +{project.technologies.length - 3} more
                                </span>
                              )}
                            </div>
                          )}

                          {/* External links */}
                          <div className="mt-4 flex justify-end gap-2">
                            {project.github && (
                              <a
                                href={project.github}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="GitHub Repository"
                                className="text-white/70 hover:text-white p-2 bg-gray-900 rounded-full border border-white/5 hover:border-white/20 transition-all"
                              >
                                <Github className="w-4 h-4" />
                              </a>
                            )}
                            {project.liveDemo && (
                              <a
                                href={project.liveDemo}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Live Demo"
                                className="text-white/70 hover:text-white p-2 bg-gray-900 rounded-full border border-white/5 hover:border-white/20 transition-all"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Mobile nav backdrop */}
      {isMobileNavOpen && (
        <div
          onClick={() => setIsMobileNavOpen(false)}
          className="md:hidden fixed inset-0 bg-black/50 z-20"
        />
      )}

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
            className="bg-gray-900 p-6 rounded-lg shadow-xl max-w-md w-full border border-white/10 admin-login-form"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-medium text-white">Admin Access</h2>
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
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <input
                  type="password"
                  placeholder="Password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
