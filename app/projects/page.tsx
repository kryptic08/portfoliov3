"use client";
import { useState, useEffect } from "react";
import FilteredProjectsGrid from "@/components/filtered-projects-grid";
import { getProjects } from "@/data/projects";
import PageTransition from "@/components/page-transition";
import { NavbarMenu } from "@/components/ui/navbar-menu";
import { JetBrains_Mono } from "next/font/google";
import { motion } from "framer-motion";
import { GlowingButton } from "@/components/ui/glowing-button";
import { ArrowUpCircleIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import DatabaseDebug from "@/components/db-debug";
import { Project } from "@/components/projects-grid"; // Add this import for the Project type

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
});

export default function ProjectsPage() {
  const [contentVisible, setContentVisible] = useState(false);
  const [navbarVisible, setNavbarVisible] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [initialProjects, setInitialProjects] = useState<Project[]>([]); // Properly type this state variable

  // Function to handle transition completion
  const handleTransitionComplete = () => {
    // Show navbar first
    setNavbarVisible(true);
    // Then show content with a slight delay
    setTimeout(() => {
      setContentVisible(true);
    }, 300);
  };

  // Add useEffect to fetch projects if needed
  useEffect(() => {
    async function loadInitialProjects() {
      const projectData = await getProjects();
      setInitialProjects(projectData);
    }

    loadInitialProjects();
  }, []);

  return (
    <main
      className={`${jetbrains.className} relative min-h-screen w-full bg-gray-950 flex flex-col scrollbar-hide overflow-x-hidden`}
    >
      <div className="container mx-auto">
        {/* Remove debug component */}

        {/* Page Transition Animation */}
        <PageTransition onComplete={handleTransitionComplete} />

        {/* Animated Navbar */}
        <motion.div
          className="fixed top-0 left-0 right-0 w-full py-4 px-5 sm:px-10 z-50 bg-gray-950/80 backdrop-blur-md border-b border-white/10 shadow-md"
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
          <NavbarMenu />
        </motion.div>

        {/* Content area */}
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
                {/* Toggleable diagnostics panel */}
                {isAdminMode && (
                  <div className="mb-4 mt-20">
                    <DatabaseDebug />
                  </div>
                )}

                <FilteredProjectsGrid
                  projects={initialProjects}
                  initialSidebarState={sidebarCollapsed}
                  onSidebarStateChange={setSidebarCollapsed}
                />

                {/* Back to top button */}
                <div className="fixed bottom-5 right-5 z-40">
                  <GlowingButton
                    title="Top"
                    icon={<ArrowUpCircleIcon className="h-5 w-5" />}
                    href="#top"
                    variant="default"
                    className="w-auto inline-flex bg-gray-950 border-white/10"
                    borderWidth={1}
                    blur={0}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
