import React from "react";
import { cn } from "@/lib/utils";
import { ProjectCard } from "@/components/projects-grid"; // Changed import
import { featuredProjects } from "@/data/featured-projects";
import { SectionHeading } from "@/components/section-heading";

export function FeaturedProjectsSection() {
  // Get video project (if any)
  const videoProject = featuredProjects.find((p) => p.video);
  const otherProjects = featuredProjects.filter((p) => !p.video);

  return (
    <section className="w-full bg-gray-950/40 backdrop-blur-sm py-16">
      <div className="max-w-7xl mx-auto px-5 sm:px-10">
        <SectionHeading
          title="Featured Projects"
          subtitle="A selection of my featured work"
        />

        <div className="mt-8">
          {/* Top: Featured video project (if exists) */}
          {videoProject && (
            <div>
              <div className="rounded-xl overflow-hidden">
                <div className="relative w-full pb-[56.25%]">
                  <div className="absolute inset-0">
                    <ProjectCard project={videoProject} />
                  </div>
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
                    <div className="absolute inset-0">
                      <ProjectCard project={project} />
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
