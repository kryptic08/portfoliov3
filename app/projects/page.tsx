"use client";
import { useState, useEffect } from "react";
import FilteredProjectsGrid from "@/components/filtered-projects-grid";
import { getProjects } from "@/data/projects";
import PageTransition from "@/components/page-transition";
import { NavbarMenu } from "@/components/ui/navbar-menu";
import { JetBrains_Mono } from "next/font/google";
import { motion } from "framer-motion";
import { GlowingButton } from "@/components/ui/glowing-button";
import { ArrowUpCircleIcon, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import DatabaseDebug from "@/components/db-debug";
import { Project } from "@/components/projects-grid";
import SyncProjectsButton from "@/components/SyncProjectsButton";
import { useTheme } from "@/context/ThemeProvider";
import ChatBot from "@/components/Chatbot/ChatBot";

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
});

export default function ProjectsPage() {
  const { theme } = useTheme();
  const [contentVisible, setContentVisible] = useState(false);
  const [navbarVisible, setNavbarVisible] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [initialProjects, setInitialProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Function to handle transition completion
  const handleTransitionComplete = () => {
    // Show navbar first
    setNavbarVisible(true);
    // Then show content with a slight delay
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
          const { initializeClientStorage } = await import(
            "@/lib/clientStorage"
          );
          initializeClientStorage(projectData);
          if (isAdminMode)
            console.log("✅ Projects saved to client storage as backup");
        } catch (storageError) {
          console.warn("⚠️ Couldn't save to client storage:", storageError);
        }
      } catch (error) {
        console.error("❌ Error loading projects:", error);
        setLoadError(
          "Failed to load projects. Please try refreshing the page."
        );

        // Try to load from client storage as fallback
        try {
          const { getClientProjects } = await import("@/lib/clientStorage");
          const clientProjects = getClientProjects();
          if (clientProjects.length > 0) {
            if (isAdminMode) {
              console.log(
                `⚠️ Using ${clientProjects.length} projects from client storage as fallback`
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

  return (
    <main
      className={`${jetbrains.className} relative min-h-screen w-full ${
        theme === "light" ? "bg-gray-50" : "bg-gray-950"
      } flex flex-col scrollbar-hide overflow-x-hidden transition-colors duration-300`}
    >
      {/* Fixed navbar at top with reduced bottom padding */}
      <motion.div
        className={`fixed top-0 left-0 right-0 w-full py-3 px-4 sm:py-4 sm:px-5 z-50 ${
          theme === "light"
            ? "bg-gray-50/80 backdrop-blur-md border-b border-gray-200/20 shadow-sm"
            : "bg-gray-950/80 backdrop-blur-md border-b border-white/10 shadow-md"
        } transition-colors duration-300`}
        initial={{ y: -100, opacity: 0 }}
        animate={{
          y: navbarVisible ? 0 : -100,
          opacity: navbarVisible ? 1 : 0,
        }}
        transition={{
          duration: 0.5,
          ease: [0.25, 0.46, 0.45, 0.94],
        }}
      >
        <NavbarMenu title="Projects" />
      </motion.div>

      {/* Main content with reduced padding */}
      <div className="container mx-auto px-0 sm:px-4">
        <PageTransition onComplete={handleTransitionComplete} />

        <div id="top" className="flex-1">
          <div
            className={`transition-opacity duration-500 ${
              contentVisible ? "opacity-100" : "opacity-0"
            }`}
          >
            {navbarVisible && (
              <div
                className={cn(
                  "transition-opacity duration-500",
                  contentVisible ? "opacity-100" : "opacity-0"
                )}
              >
                {/* Debug panel with proper spacing and z-index */}
                {isAdminMode && (
                  <div className="pt-24 pb-4 relative z-10">
                    <DatabaseDebug />
                  </div>
                )}

                {/* Error message with adjusted spacing */}
                {loadError && (
                  <div
                    className={`mt-4 mb-4 ${
                      theme === "light"
                        ? "bg-amber-100/50 border border-amber-200/50 text-amber-800"
                        : "bg-amber-900/30 border border-amber-500/30"
                    } p-4 rounded-lg flex items-start gap-3 transition-colors duration-300`}
                  >
                    <AlertTriangle
                      className={`${
                        theme === "light" ? "text-amber-600" : "text-amber-400"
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

                {/* Projects grid with reduced top spacing */}
                <div className="relative pt-[70px] sm:pt-[80px]">
                  {isLoading ? (
                    <div className="flex justify-center items-center min-h-[50vh]">
                      <div
                        className={`animate-spin rounded-full h-16 w-16 border-4 ${
                          theme === "light"
                            ? "border-gray-200 border-t-blue-500"
                            : "border-gray-700 border-t-blue-500"
                        } transition-colors duration-300`}
                      ></div>
                    </div>
                  ) : (
                    <FilteredProjectsGrid
                      projects={initialProjects}
                      initialSidebarState={sidebarCollapsed}
                      onSidebarStateChange={setSidebarCollapsed}
                    />
                  )}
                </div>

                {/* Back to top button */}
                <div className="fixed bottom-5 right-5 z-40">
                  <GlowingButton
                    title="Top"
                    icon={<ArrowUpCircleIcon className="h-5 w-5" />}
                    href="#top"
                    variant="default"
                    className={`w-auto inline-flex ${
                      theme === "light"
                        ? "bg-white border-gray-200/50"
                        : "bg-gray-950 border-white/10"
                    } transition-colors duration-300`}
                    borderWidth={1}
                    blur={0}
                  />
                </div>

                {/* Add the sync button */}
                <SyncProjectsButton />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add ChatBot component when content is visible, positioned on the right */}
      {contentVisible && <ChatBot position="left" />}
    </main>
  );
}
