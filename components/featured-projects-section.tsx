"use client";
import React, { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { ProjectCard, Project } from "@/components/projects-grid";
import { getFeaturedProjects } from "@/data/projects";
import { SectionHeading } from "@/components/section-heading";

export function FeaturedProjectsSection() {
  const [featuredProjects, setFeaturedProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadFeaturedProjects() {
      try {
        setLoading(true);
        // Fetch featured projects directly from database
        const projects = await getFeaturedProjects();
        setFeaturedProjects(projects);
      } catch (error) {
        console.error("Error loading featured projects:", error);
      } finally {
        setLoading(false);
      }
    }

    loadFeaturedProjects();
  }, []);

  if (loading) {
    return (
      <div className="w-full py-10 text-center">
        <div
          className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"
          role="status"
        >
          <span className="!absolute !-m-px !h-px !w-px !overflow-hidden !whitespace-nowrap !border-0 !p-0 ![clip:rect(0,0,0,0)]">
            Loading...
          </span>
        </div>
      </div>
    );
  }

  if (featuredProjects.length === 0) {
    return null;
  }

  return (
    <section className="w-full bg-gray-950/40 backdrop-blur-sm py-16">
      <div className="max-w-7xl mx-auto px-5 sm:px-10">
        <SectionHeading
          title="Featured Projects"
          subtitle="A selection of my featured work"
        />

        <div className="mt-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProjects.map((project) => (
              <ProjectCard
                key={project.id || project.title}
                project={project}
              />
            ))}
          </div>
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
