"use client";
import React, { useState, useEffect } from "react";
import { Project } from "@/components/projects-grid";
import ProjectsGrid from "@/components/projects-grid";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { Palette, Code, Film } from "lucide-react";

// Define possible categories for filtering
export type ProjectCategory = "All" | "Design" | "Animation" | "Coding";

interface FilteredProjectsGridProps {
  projects: Project[];
}

export default function FilteredProjectsGrid({
  projects,
}: FilteredProjectsGridProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<ProjectCategory>("All");
  const [filteredProjects, setFilteredProjects] = useState<Project[]>(projects);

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

  return (
    <div className="w-full max-w-7xl mx-auto">
      {/* Filter Buttons */}
      <div className="flex flex-wrap justify-center gap-3 mb-8">
        <FilterButton
          category="All"
          icon={<span className="mr-2">🌟</span>}
          isActive={selectedCategory === "All"}
          onClick={() => setSelectedCategory("All")}
        />
        <FilterButton
          category="Design"
          icon={<Palette className="mr-2 h-4 w-4" />}
          isActive={selectedCategory === "Design"}
          onClick={() => setSelectedCategory("Design")}
        />
        <FilterButton
          category="Animation"
          icon={<Film className="mr-2 h-4 w-4" />}
          isActive={selectedCategory === "Animation"}
          onClick={() => setSelectedCategory("Animation")}
        />
        <FilterButton
          category="Coding"
          icon={<Code className="mr-2 h-4 w-4" />}
          isActive={selectedCategory === "Coding"}
          onClick={() => setSelectedCategory("Coding")}
        />
      </div>

      {/* Projects Grid with animation */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedCategory}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <ProjectsGrid projects={filteredProjects} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// Filter button component
interface FilterButtonProps {
  category: ProjectCategory;
  icon: React.ReactNode;
  isActive: boolean;
  onClick: () => void;
}

function FilterButton({
  category,
  icon,
  isActive,
  onClick,
}: FilterButtonProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "relative px-4 py-2 rounded-full text-sm font-medium transition-all duration-200",
        "focus:outline-none focus:ring-2 focus:ring-white/20 focus:ring-offset-2 focus:ring-offset-gray-900",
        isActive
          ? "bg-white text-gray-900 shadow-lg"
          : "bg-gray-800 text-gray-300 hover:bg-gray-700"
      )}
    >
      <div className="flex items-center">
        {icon}
        {category}
      </div>
      {isActive && (
        <motion.div
          layoutId="activeFilterBubble"
          className="absolute inset-0 bg-white rounded-full"
          style={{ zIndex: -1 }}
          transition={{ type: "spring", duration: 0.6 }}
        />
      )}
    </button>
  );
}
