import { cn } from "@/lib/utils";
import React from "react";
import Image from "next/image"; // Make sure we import Next.js Image
import {
  Github,
  ExternalLink,
  Code,
  LayoutDashboard,
  Database,
  Smartphone,
} from "lucide-react";

// Ensure the Project interface includes the video property
export interface Project {
  title: string;
  description: string;
  image?: string;
  video?: string; // Make sure this is included
  technologies?: string[];
  github?: string;
  liveDemo?: string;
  featured?: boolean;
}

// Update the component to accept projects as a prop
interface ProjectsGridProps {
  projects: Project[];
}

export default function ProjectsGrid({ projects }: ProjectsGridProps) {
  // Ensure we have exactly 8 items to display and handle empty projects array
  const projectsWithDefaults = projects || [];
  const displayProjects = [...projectsWithDefaults];

  // If we have fewer than 8 projects, fill with placeholders to avoid errors
  while (displayProjects.length < 8) {
    displayProjects.push({
      title: "Coming Soon",
      description: "A new project is in development",
      technologies: ["Development"],
    });
  }

  // Take first 8 projects
  const firstEightProjects = displayProjects.slice(0, 8);

  return (
    <div className="max-w-6xl mx-auto mb-16">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* First row: Rectangle + Square */}
        <div className="md:col-span-2 aspect-[2/1] md:aspect-[2/1] aspect-[16/9] rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[0]} isRectangle={true} />
        </div>
        <div className="aspect-square rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[1]} />
        </div>

        {/* Second row: Square + Rectangle */}
        <div className="aspect-square rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[2]} />
        </div>
        <div className="md:col-span-2 aspect-[2/1] md:aspect-[2/1] aspect-[16/9] rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[3]} isRectangle={true} />
        </div>

        {/* Third row: 3 Squares */}
        <div className="aspect-square rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[4]} />
        </div>
        <div className="aspect-square rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[5]} />
        </div>
        <div className="aspect-square rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[6]} />
        </div>

        {/* Fourth row: Rectangle spanning full width */}
        <div className="md:col-span-3 aspect-[3/1] md:aspect-[3/1] aspect-[16/7] rounded-xl overflow-hidden">
          <ProjectCard
            project={firstEightProjects[7]}
            isRectangle={true}
            isWide={true}
          />
        </div>
      </div>
    </div>
  );
}

// Component for each project card
const ProjectCard = ({
  project,
  isRectangle = false,
  isWide = false,
}: {
  project: Project;
  isRectangle?: boolean;
  isWide?: boolean;
}) => {
  return (
    <div className="h-full w-full bg-gray-950 border border-gray-800 hover:border-gray-700 transition-all shadow-md hover:shadow-lg">
      <div className="h-full flex flex-col">
        <div
          className="relative w-full overflow-hidden"
          style={{
            height: isRectangle ? (isWide ? "40%" : "45%") : "60%",
            minHeight: "55px",
            maxHeight: isWide ? "220px" : "260px",
          }}
        >
          {project.video ? (
            <video
              src={project.video}
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
              poster={project.image} // Add poster image for videos
              preload="metadata"
            >
              Your browser does not support the video tag.
            </video>
          ) : project.image ? (
            // Use standard img for best compatibility
            <img
              src={project.image}
              alt={project.title}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex flex-1 w-full h-full bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900"></div>
          )}

          <div className="absolute top-2 right-2 flex gap-2">
            {project.github && (
              <a
                href={project.github}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 bg-black/70 backdrop-blur-sm rounded-full text-white hover:bg-black"
              >
                <Github className="h-4 w-4" />
              </a>
            )}
            {project.liveDemo && (
              <a
                href={project.liveDemo}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 bg-black/70 backdrop-blur-sm rounded-full text-white hover:bg-black"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>

        <div className="p-3 sm:p-4 flex flex-col flex-grow justify-between min-h-[140px]">
          <div>
            <h3 className="font-semibold text-base sm:text-lg mb-1.5 text-white line-clamp-1">
              {project.title}
            </h3>
            <p
              className={cn(
                "text-sm text-gray-200 leading-snug",
                isRectangle && isWide
                  ? "line-clamp-1"
                  : "line-clamp-2 sm:line-clamp-3"
              )}
            >
              {project.description}
            </p>
          </div>

          <div className="mt-2 flex flex-wrap gap-1">
            {project.technologies &&
              project.technologies.length > 0 &&
              project.technologies
                .slice(0, isRectangle ? (isWide ? 4 : 3) : 3)
                .map((tech, index) => (
                  <span
                    key={index}
                    className="px-1.5 py-0.5 bg-gray-800 rounded text-gray-200 text-xs"
                  >
                    {tech}
                  </span>
                ))}
            {project.technologies &&
              project.technologies.length >
                (isRectangle ? (isWide ? 4 : 3) : 3) && (
                <span className="px-1.5 py-0.5 bg-gray-800 rounded text-gray-200 text-xs">
                  +
                  {project.technologies.length -
                    (isRectangle ? (isWide ? 4 : 3) : 3)}
                </span>
              )}
          </div>
        </div>
      </div>
    </div>
  );
};

const getProjectIcon = (project: Project) => {
  // Choose icon based on technologies or other properties
  if (project.technologies) {
    if (
      project.technologies.some(
        (t) =>
          t.toLowerCase().includes("react") ||
          t.toLowerCase().includes("vue") ||
          t.toLowerCase().includes("angular")
      )
    ) {
      return <Code className="h-4 w-4" />;
    }
    if (
      project.technologies.some(
        (t) =>
          t.toLowerCase().includes("mobile") ||
          t.toLowerCase().includes("ios") ||
          t.toLowerCase().includes("android")
      )
    ) {
      return <Smartphone className="h-4 w-4" />;
    }
    if (
      project.technologies.some(
        (t) =>
          t.toLowerCase().includes("sql") ||
          t.toLowerCase().includes("mongo") ||
          t.toLowerCase().includes("database")
      )
    ) {
      return <Database className="h-4 w-4" />;
    }
  }

  return <Code className="h-4 w-4" />;
};
