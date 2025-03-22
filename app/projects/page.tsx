"use client";
import { useState } from "react";
import FilteredProjectsGrid from "@/components/filtered-projects-grid";
import { projects } from "@/data/projects";
import PageTransition from "@/components/page-transition";
import { NavbarMenu } from "@/components/ui/navbar-menu";
import { JetBrains_Mono } from "next/font/google";
import { motion } from "framer-motion";
import { GlowingButton } from "@/components/ui/glowing-button";
import { ArrowUpCircleIcon, Home } from "lucide-react";

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
});

export default function ProjectsPage() {
  const [contentVisible, setContentVisible] = useState(false);
  const [navbarVisible, setNavbarVisible] = useState(false);

  // Function to handle transition completion
  const handleTransitionComplete = () => {
    // Show navbar first
    setNavbarVisible(true);
    // Then show content with a slight delay
    setTimeout(() => {
      setContentVisible(true);
    }, 300);
  };

  return (
    <main
      className={`${jetbrains.className} relative min-h-screen w-full bg-gray-950 flex flex-col scrollbar-hide`}
    >
      {/* Page Transition Animation */}
      <PageTransition onComplete={handleTransitionComplete} />

      {/* Animated Navbar */}
      <motion.div
        className="fixed top-0 left-0 right-0 w-full py-4 px-5 sm:px-10 z-50 bg-gray-950/60 backdrop-blur-md border-b border-gray-800/20"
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

      {/* Content with padding to prevent overlapping with navbar */}
      <div id="projects" className="pt-[70px] flex flex-col w-full">
        <div
          className={`transition-opacity duration-500 ${
            contentVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          <div className="mt-6 flex justify-center pb-10">
            <GlowingButton
              title="Go Home"
              icon={<Home className="h-5 w-5" />}
              href="/"
              variant="default"
              className="w-auto inline-flex"
            />
          </div>
          <h1 className="text-3xl font-bold mb-6 text-center pt-8 text-white">
            My Projects
          </h1>
          <p className="text-white dark:text-neutral-300 mb-10 text-center max-w-2xl mx-auto">
            Here are some of the projects I've worked on. Check out my GitHub
            for more.
          </p>

          <div className="max-w-7xl mx-auto px-5 sm:px-10">
            <FilteredProjectsGrid projects={projects} />
          </div>
          <div className="mt-6 flex justify-center pb-10">
            <GlowingButton
              title="Go to top"
              icon={<ArrowUpCircleIcon className="h-5 w-5" />}
              href="#projects"
              variant="default"
              className="w-auto inline-flex"
            />
          </div>
        </div>
      </div>
    </main>
  );
}
