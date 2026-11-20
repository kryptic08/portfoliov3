"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { MotionConfig } from "framer-motion";
import FilteredProjectsGrid from "@/components/filtered-projects-grid";
import { getProjects } from "@/data/projects";
import PageTransition from "@/components/page-transition";
import { AlertTriangle } from "lucide-react";
import type { Project } from "@/types/project";
import { EraNavbar } from "@/components/home/EraNavbar";
import { SkyPageBackdrop } from "@/components/ui/SkyPageBackdrop";
import { ArchivePageHeader } from "@/components/ui/ArchivePageHeader";
import { markHomeIntroConsumed } from "@/lib/intro";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";

const DatabaseDebug = dynamic(() => import("@/components/db-debug"), { ssr: false });
const SyncProjectsButton = dynamic(() => import("@/components/SyncProjectsButton"), { ssr: false });
const GrassFooter = dynamic(() => import("@/components/GrassFooter"), { ssr: false });

export default function ProjectsPage() {
  const [contentVisible, setContentVisible] = useState(false);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [initialProjects, setInitialProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    markHomeIntroConsumed();
  }, []);

  const handleTransitionComplete = () => {
    setTimeout(() => {
      setContentVisible(true);
    }, 120);
  };

  useEffect(() => {
    const t = setTimeout(() => setContentVisible(true), 200);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    try {
      const adminStatus = sessionStorage.getItem("isAdminMode") === "true";
      setIsAdminMode(adminStatus);
    } catch (e) {
      console.error("Failed to check admin status:", e);
    }
  }, []);

  useEffect(() => {
    async function loadInitialProjects() {
      setIsLoading(true);
      setLoadError(null);

      try {
        const projectData = await getProjects();
        setInitialProjects(projectData);

        try {
          const { initializeClientStorage } = await import("@/lib/clientStorage");
          initializeClientStorage(projectData);
        } catch (storageError) {
          console.warn("Couldn't save to client storage:", storageError);
        }
      } catch (error) {
        console.error("Error loading projects:", error);
        setLoadError(
          "Failed to load projects. Please try refreshing the page.",
        );

        try {
          const { getClientProjects } = await import("@/lib/clientStorage");
          const clientProjects = getClientProjects();
          if (clientProjects.length > 0) {
            setInitialProjects(clientProjects);
            setLoadError("Using cached projects. Some data may be outdated.");
          }
        } catch (clientError) {
          console.error("Failed to load from client storage:", clientError);
        }
      } finally {
        setIsLoading(false);
      }
    }

    loadInitialProjects();
  }, [isAdminMode]);

  return (
    <MotionConfig reducedMotion="user">
      <EraNavbar />

      <PageTransition onComplete={handleTransitionComplete}>
        <main className="font-inter-tight relative min-h-screen w-full flex flex-col bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)] transition-colors duration-300">
          <SkyPageBackdrop />

          <div className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 lg:px-8 pb-20">
            <div id="top" className="flex-1">
              <div
                className={`transition-opacity duration-500 ${
                  contentVisible ? "opacity-100" : "opacity-0"
                }`}
              >
                <ArchivePageHeader
                  title="Projects"
                  description="A curated index of full-stack software, interactive web experiences, brand design, and motion animation."
                />

                {isAdminMode && (
                  <div className="pb-6 relative z-10">
                    <DatabaseDebug />
                  </div>
                )}

                {loadError && (
                  <Alert
                    variant="destructive"
                    className="mb-6 rounded-[16px] border-0 bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)]"
                  >
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Loading issue</AlertTitle>
                    <AlertDescription>{loadError}</AlertDescription>
                  </Alert>
                )}

                <div className="relative">
                  {isLoading ? (
                    <div className="space-y-6">
                      <Skeleton className="h-10 w-80 rounded-full" />
                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {Array.from({ length: 6 }).map((_, index) => (
                          <div
                            key={index}
                            className="overflow-hidden rounded-[28px] bg-[var(--md-sys-color-surface-container-low)] p-3"
                          >
                            <Skeleton className="aspect-video w-full rounded-[20px]" />
                            <div className="p-3 pt-4 space-y-3">
                              <Skeleton className="h-5 w-2/3" />
                              <Skeleton className="h-4 w-full" />
                              <div className="flex gap-2 pt-2">
                                <Skeleton className="h-7 w-16 rounded-full" />
                                <Skeleton className="h-7 w-16 rounded-full" />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <FilteredProjectsGrid projects={initialProjects} />
                  )}
                </div>
              </div>
            </div>
          </div>

          <GrassFooter />
          <SyncProjectsButton />
        </main>
      </PageTransition>
    </MotionConfig>
  );
}
