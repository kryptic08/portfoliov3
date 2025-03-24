"use client";
import React, { useState, useEffect } from "react";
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
} from "lucide-react";
import NavBar, { NavCategory } from "@/components/ui/NavBar";
import { ArrowUpRightIcon } from "lucide-react";

// Define possible categories for filtering
export type ProjectCategory = "All" | "Design" | "Animation" | "Coding";

interface FilteredProjectsGridProps {
  projects: Project[];
  initialSidebarState?: boolean;
  onSidebarStateChange?: (collapsed: boolean) => void;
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

  // Toggle description expansion
  const toggleDescription = (projectTitle: string) => {
    setExpandedDescriptions((prev) => ({
      ...prev,
      [projectTitle]: !prev[projectTitle],
    }));
  };

  // Filter projects when category changes
  useEffect(() => {
    if (selectedCategory === "All") {
      setFilteredProjects(projects);
      return;
    }

    const filtered = projects.filter((project) => {
      return projectMatchesCategory(project, selectedCategory);
    });

    setFilteredProjects(filtered);
  }, [selectedCategory, projects]);

  // Helper function to check if a project matches a category
  const projectMatchesCategory = (
    project: Project,
    category: ProjectCategory
  ): boolean => {
    if (category === "All") return true;

    switch (category) {
      case "Design":
        return (
          project.technologies?.some((tech) =>
            ["Photoshop", "Illustrator", "Figma", "Design", "UI", "UX"].some(
              (designTech) =>
                tech.toLowerCase().includes(designTech.toLowerCase())
            )
          ) || false
        );

      case "Animation":
        return (
          project.technologies?.some((tech) =>
            ["After Effects", "Animation", "Motion", "Blender"].some(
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
            ].some((codeTech) =>
              tech.toLowerCase().includes(codeTech.toLowerCase())
            )
          ) || false
        );

      default:
        return false;
    }
  };

  // Define the categories for the navbar
  const categories: NavCategory[] = [
    { id: "All", label: "All", icon: <Home className="h-4 w-4" /> },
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

          {/* Add spacing to push content below fixed buttons on mobile */}
          <div className="md:hidden h-[30px]"></div>

          <NavBar
            categories={categories}
            selectedCategory={selectedCategory}
            onCategoryChange={(categoryId) => {
              setSelectedCategory(categoryId as ProjectCategory);
              // Auto-close sidebar on mobile after selection
              if (window.innerWidth < 768) {
                setIsMobileNavOpen(false);
              }
            }}
            orientation="vertical"
            className="px-4"
            collapsed={sidebarCollapsed && !isMobileNavOpen}
          />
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
                    key={project.title} // Use title instead of id
                    className="bg-gray-950 rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02] border border-white/10"
                  >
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
                      <h3 className="text-lg font-bold text-white">
                        {project.title}
                      </h3>

                      {/* Collapsible description */}
                      <div className="mt-2">
                        <button
                          onClick={() => toggleDescription(project.title)}
                          className="flex items-center text-white/70 hover:text-white text-sm w-full justify-between"
                        >
                          <p
                            className={cn(
                              "text-gray-300 text-sm",
                              !expandedDescriptions[project.title] &&
                                "line-clamp-1"
                            )}
                          >
                            {project.description}
                          </p>
                          {expandedDescriptions[project.title] ? (
                            <ChevronUp className="w-4 h-4 ml-2 flex-shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 ml-2 flex-shrink-0" />
                          )}
                        </button>
                      </div>

                      {project.technologies && (
                        <div className="mt-3 flex flex-wrap gap-1">
                          {project.technologies.slice(0, 3).map((tech, i) => (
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

                      <div className="mt-4 flex justify-end gap-2">
                        {/* External links */}
                        {project.github && (
                          <a
                            href={project.github}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-white/70 hover:text-white p-2 bg-gray-900 rounded-full border border-white/5 hover:border-white/20 transition-all"
                            title="GitHub Repository"
                          >
                            <Github className="w-4 h-4" />
                          </a>
                        )}
                        {project.liveDemo && (
                          <a
                            href={project.liveDemo}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-white/70 hover:text-white p-2 bg-gray-900 rounded-full border border-white/5 hover:border-white/20 transition-all"
                            title="Live Demo"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                      </div>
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
          className="md:hidden fixed inset-0 bg-black/50 z-20"
          onClick={() => setIsMobileNavOpen(false)}
        />
      )}
    </div>
  );
}
