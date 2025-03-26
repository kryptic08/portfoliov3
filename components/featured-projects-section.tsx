import React from "react";
import { cn } from "@/lib/utils";
import { ProjectCard } from "@/components/project-card";
import { featuredProjects } from "@/data/featured-projects";
import { SectionHeading } from "@/components/section-heading";

export function FeaturedProjectsSection() {
  // Extract the video project for the featured position
  const videoProject = featuredProjects.find((project) => project.video);

  // Get other projects that don't have videos
  const otherProjects = featuredProjects
    .filter((project) => !project.video)
    .slice(0, 2);

  return (
    <section id="projects" className="py-12 md:py-16 bg-gray-950 relative">
      <div className="container max-w-6xl mx-auto px-4 sm:px-6">
        <SectionHeading
          title="Projects"
          subtitle="Some of my latest work"
          className="mb-8 md:mb-12"
        />

        <div className="grid grid-cols-1 gap-6">
          {/* Top: Featured video project - fullwidth */}
          {videoProject && (
            <div className="w-full rounded-xl overflow-hidden">
              <div className="relative w-full pb-[56.25%]">
                {" "}
                {/* 16:9 aspect ratio */}
                <div className="absolute inset-0">
                  <ProjectCard
                    project={videoProject}
                    isRectangle={true}
                    isWide={true}
                    isFeatured={true}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Bottom: Two column projects */}
          {otherProjects.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-2">
              {otherProjects.map((project, index) => (
                <div key={index} className="rounded-xl overflow-hidden">
                  <div className="relative w-full pb-[56.25%]">
                    {" "}
                    {/* 16:9 aspect ratio */}
                    <div className="absolute inset-0">
                      <ProjectCard
                        project={project}
                        isRectangle={true}
                        isFeatured={false}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* View all projects button */}
        <div className="mt-10 text-center">
          <a
            href="/projects"
            className="inline-flex items-center px-6 py-3 rounded-full bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors"
          >
            View All Projects
            <svg
              className="ml-2 w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M14 5l7 7m0 0l-7 7m7-7H3"
              />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}

// We need to extract the ProjectCard component from projects-grid.tsx
// Create a new file for ProjectCard component

export const ProjectCard = ({
  project,
  isRectangle = false,
  isWide = false,
  isFeatured = false,
}) => {
  // Assuming ProjectCard is imported from another file
  // If not, you'll need to create a new file for this component
  return (
    <div className="h-full w-full bg-gray-950 border border-gray-800 hover:border-gray-700 transition-all shadow-md hover:shadow-xl relative">
      {/* Card content would go here */}
      {/* This is a placeholder - use the actual ProjectCard component */}
    </div>
  );
};
