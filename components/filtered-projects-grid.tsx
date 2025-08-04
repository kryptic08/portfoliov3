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
  const [isDeleting, setIsDeleting] = useState<Record<string, boolean>>({});
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [editingProject, setEditingProject] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditFormType>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sortOption, setSortOption] = useState<SortOption>("A-Z");
  const [adminPressProgress, setAdminPressProgress] = useState(0);
  const longPressTimer = useRef<NodeJS.Timeout | null>(null);
  const longPressStartTime = useRef<number>(0);
  const LONG_PRESS_DURATION = 5000;

  // Get available technologies from projects
  const availableTechnologies = React.useMemo(() => {
    const techs = new Set<string>();
    projects.forEach((project) => {
      if (project.technologies) {
        project.technologies.forEach((tech) => techs.add(tech));
      }
    });
    return Array.from(techs).sort();
  }, [projects]);

  // Filter projects based on search and technologies
  useEffect(() => {
    let filtered = projects;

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

    setFilteredProjects(filtered);
  }, [projects, searchTerm, selectedTechnologies]);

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

  // Add missing handler function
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

  const handleAdminLogout = () => {
    setIsAdminMode(false);
    setAdminUsername("");
    setAdminPassword("");
    try {
      sessionStorage.removeItem("isAdminMode");
    } catch (e) {
      console.error("Failed to clear admin status:", e);
    }
  };

  // Define the categories for the navbar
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

  // Check for admin status on load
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

  // Initial load of projects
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

        console.log("🔍 Checking all project links on initial load:");
        logAllLinks(data);

        setFilteredProjects(data);
      } catch (error) {
        console.error("Failed to load projects:", error);
      } finally {
        setIsLoading(false);
      }
    }

    loadInitialProjects();
  }, [selectedCategory]);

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
                        "rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02]",
                        theme === "light"
                          ? "bg-gray-50 border border-gray-200"
                          : "bg-gray-950 border border-white/10"
                      )}
                    >
                      {/* Media section */}
                      <div className="relative aspect-video overflow-hidden">
                        {project.video ? (
                          <video
                            src={project.video}
                            autoPlay={project.videoAutoplay !== false}
                            muted
                            loop
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        ) : project.image ? (
                          <ImageWithFallback
                            src={project.image}
                            alt={project.title}
                            className="w-full h-full object-cover"
                          />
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
                      <div className="p-4">
                        <div className="flex items-start justify-between mb-2">
                          <h3
                            className={cn(
                              "text-lg font-semibold line-clamp-2",
                              theme === "light" ? "text-gray-900" : "text-white"
                            )}
                          >
                            {project.title}
                          </h3>
                          {isAdminMode && (
                            <div className="flex gap-1 ml-2">
                              <button
                                onClick={() =>
                                  setEditingProject(
                                    project.id?.toString() || project.title
                                  )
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

                        <p
                          className={cn(
                            "text-sm mb-3 line-clamp-3",
                            theme === "light"
                              ? "text-gray-600"
                              : "text-gray-300"
                          )}
                        >
                          {project.description}
                        </p>

                        {/* Technologies */}
                        {project.technologies &&
                          project.technologies.length > 0 && (
                            <div className="flex flex-wrap gap-1 mb-3">
                              {project.technologies.slice(0, 3).map((tech) => (
                                <span
                                  key={tech}
                                  className={cn(
                                    "px-2 py-1 text-xs rounded-full",
                                    theme === "light"
                                      ? "bg-blue-100 text-blue-800"
                                      : "bg-blue-900/30 text-blue-300"
                                  )}
                                >
                                  {tech}
                                </span>
                              ))}
                              {project.technologies.length > 3 && (
                                <span
                                  className={cn(
                                    "px-2 py-1 text-xs rounded-full",
                                    theme === "light"
                                      ? "bg-gray-100 text-gray-600"
                                      : "bg-gray-800 text-gray-400"
                                  )}
                                >
                                  +{project.technologies.length - 3}
                                </span>
                              )}
                            </div>
                          )}

                        {/* Action buttons */}
                        <div className="flex gap-2">
                          {hasValidUrl(
                            project.liveDemo || project.live_demo
                          ) && (
                            <Link
                              href={fixUrl(
                                project.liveDemo || project.live_demo || ""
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
                            </Link>
                          )}
                          {hasValidUrl(project.github) && (
                            <Link
                              href={fixUrl(project.github || "")}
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
                            </Link>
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
