"use client";
import { useState, useEffect } from "react";
import FilteredProjectsGrid from "@/components/filtered-projects-grid";
import { getProjects } from "@/data/projects";
import PageTransition from "@/components/page-transition";

import { motion } from "framer-motion";
import { GlowingButton } from "@/components/ui/glowing-button";
import { ArrowUpCircleIcon, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import DatabaseDebug from "@/components/db-debug";
import type { Project } from "@/types/project";
import SyncProjectsButton from "@/components/SyncProjectsButton";
import { useTheme } from "@/context/ThemeProvider";
import { NavbarMenuGlass } from "@/components/ui/navbar-menu-glass";
import { RadialMenu } from "@/components/ui/radial-menu";
import { useSound } from "@/hooks/useSound";
import { useNavigation } from "@/context/NavigationProvider";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { markHomeIntroConsumed } from "@/lib/intro";

export default function ProjectsPage() {
  const { theme } = useTheme();
  const { play } = useSound();
  const { setNavigationSource, setShouldTriggerTransition } = useNavigation();
  const [contentVisible, setContentVisible] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [initialProjects, setInitialProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isRadialMenuOpen, setIsRadialMenuOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [navbarVisible, setNavbarVisible] = useState(true);

  // Mark intro as consumed so navigating home from here treats it like a normal page transition
  useEffect(() => {
    markHomeIntroConsumed();
  }, []);

  // Function to handle transition completion
  const handleTransitionComplete = () => {
    // Show content with a slight delay
    setTimeout(() => {
      setContentVisible(true);
    }, 300);
  };

  // Check for admin mode - Add debugging to see what's happening
  useEffect(() => {
    try {
      const adminStatus = sessionStorage.getItem("isAdminMode") === "true";
      console.log("Projects page - Admin mode set to:", adminStatus);
      setIsAdminMode(adminStatus);
    } catch (e) {
      console.error("Failed to check admin status:", e);
    }
  }, []);

  // Add useEffect with better error handling to fetch projects
  useEffect(() => {
    async function loadInitialProjects() {
      setIsLoading(true);
      setLoadError(null);

      try {
        if (isAdminMode) console.log("🔍 Fetching projects for main page...");
        const projectData = await getProjects();

        // Log to help debug
        if (isAdminMode) {
          console.log(`📋 Fetched ${projectData.length} projects`);
          if (projectData.length > 0) {
            console.log("First project sample:", {
              id: projectData[0].id,
              title: projectData[0].title,
              hasImage: !!projectData[0].image,
              hasTags:
                Array.isArray(projectData[0].tags) &&
                projectData[0].tags.length > 0,
            });
          }
        }

        setInitialProjects(projectData);

        // Also save to client storage as backup
        try {
          const { initializeClientStorage } =
            await import("@/lib/clientStorage");
          initializeClientStorage(projectData);
          if (isAdminMode)
            console.log("✅ Projects saved to client storage as backup");
        } catch (storageError) {
          console.warn("⚠️ Couldn't save to client storage:", storageError);
        }
      } catch (error) {
        console.error("❌ Error loading projects:", error);
        setLoadError(
          "Failed to load projects. Please try refreshing the page.",
        );

        // Try to load from client storage as fallback
        try {
          const { getClientProjects } = await import("@/lib/clientStorage");
          const clientProjects = getClientProjects();
          if (clientProjects.length > 0) {
            if (isAdminMode) {
              console.log(
                `⚠️ Using ${clientProjects.length} projects from client storage as fallback`,
              );
            }
            setInitialProjects(clientProjects);
            setLoadError("Using cached projects. Some data may be outdated.");
          }
        } catch (clientError) {
          console.error("❌ Failed to load from client storage:", clientError);
        }
      } finally {
        setIsLoading(false);
      }
    }

    loadInitialProjects();
  }, [isAdminMode]);

  // Handle window resize to determine if desktop
  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 768);
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Show navbar after delay
  useEffect(() => {
    const timer = setTimeout(() => {
      setNavbarVisible(true);
    }, 300);

    return () => clearTimeout(timer);
  }, []);

  // ESC key listener for desktop radial menu only
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isDesktop) {
        setIsRadialMenuOpen(!isRadialMenuOpen);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isRadialMenuOpen, isDesktop]);

  const handleMenuToggle = () => {
    // Set navigation source to modal toggle to prevent transitions
    setNavigationSource("modal-toggle");
    setShouldTriggerTransition(false);
    setIsRadialMenuOpen(!isRadialMenuOpen);
  };

  return (
    <>
      {/* Fixed navbar outside PageTransition - always visible with highest z-index */}
      {navbarVisible && (
        <div
          className="fixed top-0 inset-x-0 z-[9999] flex justify-center pointer-events-none"
          style={{
            position: "fixed",
            willChange: "auto",
            transform: "translateZ(0)", // Force hardware acceleration and new stacking context
            backfaceVisibility: "hidden", // Ensure stability
          }}
        >
          <div className="pointer-events-auto">
            <NavbarMenuGlass onMenuToggle={handleMenuToggle} />
          </div>
        </div>
      )}

      <PageTransition onComplete={handleTransitionComplete}>
        <main
          className={`font-instrument-sans relative min-h-screen w-full ${
            theme === "light" ? "bg-gray-50" : "bg-gray-950"
          } flex flex-col transition-colors duration-300 pb-24`}
        >
          {/* Main content */}
          <div className="container mx-auto px-0 sm:px-4">
            <div id="top" className="flex-1">
              <div
                className={`transition-opacity duration-500 ${
                  contentVisible ? "opacity-100" : "opacity-0"
                }`}
              >
                <div className="transition-opacity duration-500 opacity-100">
                  {/* Title section with updated padding */}
                  <div
                    className={`pt-24 pb-12 px-6 sm:px-8 ${
                      sidebarCollapsed ? "" : "lg:pl-80"
                    } transition-all duration-300`}
                  >
                    <div
                      className={`inline-block px-3 py-1 rounded-full text-xs font-semibold mb-4 ${
                        theme === "light"
                          ? "bg-[#22C55E]/10 text-[#22C55E]"
                          : "bg-[#22C55E]/10 text-[#22C55E]"
                      }`}
                    >
                      PORTFOLIO
                    </div>
                    <h1
                      className={`font-inter-tight text-5xl md:text-6xl lg:text-7xl font-bold mb-6 ${
                        theme === "light" ? "text-gray-800" : "text-gray-100"
                      } transition-colors duration-300`}
                    >
                      All Projects
                    </h1>
                    <p
                      className={`font-instrument-sans text-lg md:text-xl ${
                        theme === "light" ? "text-gray-600" : "text-gray-300"
                      } transition-colors duration-300 max-w-2xl leading-relaxed`}
                    >
                      Explore my complete collection of coding projects and
                      creative work. Each project showcases different skills,
                      technologies, and approaches to problem-solving.
                    </p>
                    <div
                      className={`w-full h-px mt-8 bg-gradient-to-r ${
                        theme === "light"
                          ? "from-gray-300/20 via-gray-500/30 to-gray-300/20"
                          : "from-gray-700/20 via-[#22C55E]/20 to-gray-700/20"
                      }`}
                    />
                    <ThemeToggle className="my-4" />
                  </div>

                  {/* Debug panel with proper spacing and z-index */}
                  {isAdminMode && (
                    <div
                      className={`pt-4 pb-4 relative z-10 px-4 ${
                        sidebarCollapsed ? "" : "lg:pl-80"
                      } transition-all duration-300`}
                    >
                      <DatabaseDebug />
                    </div>
                  )}

                  {/* Error message with adjusted spacing */}
                  {loadError && (
                    <div
                      className={`mt-4 mb-4 mx-4 ${
                        sidebarCollapsed ? "" : "lg:ml-80"
                      } ${
                        theme === "light"
                          ? "bg-amber-100/50 border border-amber-200/50 text-amber-800"
                          : "bg-amber-900/30 border border-amber-500/30"
                      } p-4 rounded-lg flex items-start gap-3 transition-colors duration-300`}
                    >
                      <AlertTriangle
                        className={`${
                          theme === "light"
                            ? "text-amber-600"
                            : "text-amber-400"
                        } h-5 w-5 mt-0.5 flex-shrink-0 transition-colors duration-300`}
                      />
                      <div>
                        <h3
                          className={`${
                            theme === "light"
                              ? "text-amber-800"
                              : "text-amber-300"
                          } font-medium transition-colors duration-300`}
                        >
                          Loading Issue
                        </h3>
                        <p
                          className={`${
                            theme === "light"
                              ? "text-amber-700"
                              : "text-amber-200"
                          } text-sm transition-colors duration-300`}
                        >
                          {loadError}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Projects grid with improved spacing */}
                  <div className="relative pt-6">
                    {isLoading ? (
                      <div className="flex justify-center items-center min-h-[60vh]">
                        <div className="text-center">
                          <div
                            className={`animate-spin rounded-full h-16 w-16 border-4 mx-auto mb-4 ${
                              theme === "light"
                                ? "border-gray-200 border-t-blue-500"
                                : "border-gray-700 border-t-blue-500"
                            } transition-colors duration-300`}
                          ></div>
                          <p
                            className={`font-instrument-sans text-lg ${
                              theme === "light"
                                ? "text-gray-600"
                                : "text-gray-300"
                            } transition-colors duration-300`}
                          >
                            Loading projects...
                          </p>
                        </div>
                      </div>
                    ) : (
                      <FilteredProjectsGrid
                        projects={initialProjects}
                        initialSidebarState={sidebarCollapsed}
                        onSidebarStateChange={setSidebarCollapsed}
                      />
                    )}
                  </div>

                  {/* Back to top button - improved positioning */}
                  <div className="fixed bottom-8 right-6 z-40">
                    <button
                      onClick={() => {
                        play("click");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className={`px-5 py-2.5 rounded-full border font-instrument-sans font-medium text-sm cursor-pointer transition-all duration-200 ${
                        theme === "light"
                          ? "bg-white/70 border-gray-300/40 text-gray-800 hover:bg-white/90 shadow-lg"
                          : "bg-gray-900/70 border-white/10 text-white hover:bg-gray-900/90 shadow-[0_8px_32px_rgba(0,0,0,0.3)]"
                      } backdrop-blur-xl`}
                      aria-label="Back to Top"
                    >
                      ↑ Back to Top
                    </button>
                  </div>

                  {/* Add the sync button */}
                  <SyncProjectsButton />
                </div>
              </div>
            </div>
          </div>

          {/* Radial Menu */}
          <RadialMenu
            isOpen={isRadialMenuOpen}
            onClose={() => setIsRadialMenuOpen(false)}
            isMobile={!isDesktop}
          />
        </main>
      </PageTransition>
    </>
  );
}
