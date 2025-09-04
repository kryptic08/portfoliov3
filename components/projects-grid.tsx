import { useEffect, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { Github, ExternalLink, ChevronDown, ChevronUp } from "lucide-react";
import React from "react";
import { ProjectCategory } from "@/components/filtered-projects-grid";
import { useTheme } from "@/context/ThemeProvider";
import {
  getProjects,
  getProjectsByTag,
  getFeaturedProjects,
} from "@/data/projects";

export interface Project {
  id?: number;
  title: string;
  description: string;
  image?: string;
  video?: string;
  videoAutoplay?: boolean;
  technologies: string[];
  github?: string;
  liveDemo?: string;
  live_demo?: string; // Add snake_case version for compatibility
  featured?: boolean;
  tags: string[];
  created_at?: string;
  is_kirbycope_media?: boolean;
}

interface ProjectCardProps {
  project: Project;
}

export const ProjectCard = ({ project }: ProjectCardProps) => {
  const { theme } = useTheme();
  const [videoError, setVideoError] = useState(false);
  const [expandedDescription, setExpandedDescription] = useState(false);

  // Toggle description expansion
  const toggleDescription = () => {
    setExpandedDescription(!expandedDescription);
  };

  return (
    <div
      className={cn(
        "rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02] border",
        theme === "light"
          ? "bg-white border-gray-200"
          : "bg-gray-950 border-white/10"
      )}
    >
      <div className="relative aspect-video w-full overflow-hidden">
        {project.video && !videoError ? (
          <div
            className={cn(
              "w-full h-full",
              theme === "light" ? "bg-gray-100" : "bg-gray-900"
            )}
          >
            <video
              src={project.video}
              poster={project.image}
              autoPlay={true}
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
              onError={() => setVideoError(true)}
            />
          </div>
        ) : project.image ? (
          <div className="w-full h-full relative">
            {/* Background blurred image for visual effect */}
            <img
              src={project.image}
              alt={project.title}
              className="absolute inset-0 w-full h-full object-cover"
              style={{
                filter: "blur(8px)",
                transform: "scale(1.1)",
              }}
            />
            {/* Main image */}
            <img
              src={project.image}
              alt={project.title}
              className="absolute inset-0 w-full h-full object-contain"
            />
          </div>
        ) : (
          <div
            className={cn(
              "w-full h-full flex items-center justify-center",
              theme === "light"
                ? "bg-gradient-to-br from-gray-100 to-gray-200"
                : "bg-gradient-to-br from-gray-700 to-gray-900"
            )}
          >
            <span className="text-4xl">🚀</span>
          </div>
        )}
      </div>

      <div className="p-4">
        <h3
          className={cn(
            "text-lg font-bold",
            theme === "light" ? "text-gray-900" : "text-white"
          )}
        >
          {project.title}
        </h3>

        {/* Collapsible description */}
        <div className="mt-2">
          <button
            onClick={toggleDescription}
            className="flex items-start w-full text-left group"
          >
            <div className="flex-1">
              <p
                className={cn(
                  "text-sm",
                  !expandedDescription
                    ? "line-clamp-2"
                    : "whitespace-pre-wrap text-justify",
                  theme === "light" ? "text-gray-600" : "text-gray-300"
                )}
              >
                {project.description}
              </p>
            </div>
            <span
              className={cn(
                "ml-2 transition-colors flex-shrink-0 mt-1",
                theme === "light"
                  ? "text-gray-500 group-hover:text-gray-700"
                  : "text-gray-400 group-hover:text-white"
              )}
            >
              {expandedDescription ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </span>
          </button>
        </div>

        {/* Technology tags with max display and counter */}
        <div className="mt-3 flex flex-wrap gap-1">
          {project.technologies.slice(0, 3).map((tech, index) => (
            <span
              key={index}
              className={cn(
                "text-xs px-2 py-1 rounded-full border",
                theme === "light"
                  ? "bg-gray-100 text-gray-700 border-gray-200"
                  : "bg-gray-900 text-gray-300 border-white/5"
              )}
            >
              {tech}
            </span>
          ))}
          {project.technologies.length > 3 && (
            <span
              className={cn(
                "text-xs px-2 py-1 rounded-full border",
                theme === "light"
                  ? "bg-gray-100 text-gray-700 border-gray-200"
                  : "bg-gray-900 text-gray-300 border-white/5"
              )}
            >
              +{project.technologies.length - 3} more
            </span>
          )}
        </div>

        {/* Links section */}
        <div className="mt-4 flex justify-end gap-2">
          {project.github && (
            <a
              href={project.github}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "p-2 rounded-full border transition-all",
                theme === "light"
                  ? "bg-gray-100 text-gray-700 hover:text-gray-900 border-gray-200 hover:border-gray-300"
                  : "bg-gray-900 text-white/70 hover:text-white border-white/5 hover:border-white/20"
              )}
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
              className={cn(
                "p-2 rounded-full border transition-all",
                theme === "light"
                  ? "bg-gray-100 text-gray-700 hover:text-gray-900 border-gray-200 hover:border-gray-300"
                  : "bg-gray-900 text-white/70 hover:text-white border-white/5 hover:border-white/20"
              )}
              title="Live Demo"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

export function ProjectsGrid({ filter = "all" }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProjects() {
      setLoading(true);
      let data: Project[] = [];

      if (filter === "featured") {
        data = await getFeaturedProjects();
      } else if (filter === "all") {
        data = await getProjects();
      } else {
        // Assume filter is a tag name
        data = await getProjectsByTag(filter);
      }

      setProjects(data);
      setLoading(false);
    }

    loadProjects();
  }, [filter]);

  if (loading) {
    return <div>Loading projects...</div>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 py-8">
      {projects.map((project, index) => (
        <ProjectCard key={index} project={project} />
      ))}
    </div>
  );
}

export default ProjectsGrid;
