"use client";

import React, { useState, useEffect, useCallback } from "react";
import { MotionConfig } from "framer-motion";
import PageTransition from "@/components/page-transition";
import {
  CertificateGrid,
  Certificate,
} from "@/components/certificates/certificate-grid";
import { getCertificates } from "@/lib/certificates";
import { AlertTriangle, RotateCw } from "lucide-react";
import { EraNavbar } from "@/components/home/EraNavbar";
import { SkyPageBackdrop } from "@/components/ui/SkyPageBackdrop";
import { ArchivePageHeader } from "@/components/ui/ArchivePageHeader";
import GrassFooter from "@/components/GrassFooter";
import { markHomeIntroConsumed } from "@/lib/intro";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";

export default function CertificatesPage() {
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [contentVisible, setContentVisible] = useState(false);

  useEffect(() => {
    markHomeIntroConsumed();
  }, []);

  const handleTransitionComplete = () => {
    setContentVisible(true);
  };

  useEffect(() => {
    const t = setTimeout(() => setContentVisible(true), 120);
    return () => clearTimeout(t);
  }, []);

  const loadCertificates = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getCertificates(forceRefresh);
      setCertificates(data);
    } catch (error) {
      console.error("Failed to load certificates:", error);
      setLoadError(
        "Unable to load certificates right now. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCertificates();
  }, [loadCertificates]);

  return (
    <MotionConfig reducedMotion="user">
      <EraNavbar />

      <PageTransition onComplete={handleTransitionComplete}>
        <main className="font-inter-tight relative min-h-screen w-full flex flex-col bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)] transition-colors duration-300">
          <SkyPageBackdrop />

          <div className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 lg:px-8 pb-20">
            <div id="top" className="flex-1">
              <div
                className={`transition-opacity duration-300 ${
                  contentVisible ? "opacity-100" : "opacity-0"
                }`}
              >
                <ArchivePageHeader
                  title="Certificates"
                  description="Industry certifications, technical workshops, and academic credentials earned across software engineering, AI, and cybersecurity."
                />

                {loadError && (
                  <Alert
                    variant="destructive"
                    className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[16px] border-0 bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)]"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                      <div>
                        <AlertTitle>Loading issue</AlertTitle>
                        <AlertDescription>{loadError}</AlertDescription>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => loadCertificates(true)}
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[var(--md-sys-color-surface)] px-4 text-xs font-medium text-[var(--md-sys-color-on-surface)] transition-opacity hover:opacity-90 cursor-pointer"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      Retry
                    </button>
                  </Alert>
                )}

                <div className="relative pb-6">
                  {loading ? (
                    <div className="space-y-6">
                      <Skeleton className="h-10 w-64 rounded-full" />
                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {Array.from({ length: 6 }).map((_, index) => (
                          <div
                            key={index}
                            className="overflow-hidden rounded-[28px] bg-[var(--md-sys-color-surface-container-low)] p-3"
                          >
                            <Skeleton className="aspect-[16/10] w-full rounded-[20px]" />
                            <div className="p-3 pt-4 space-y-3">
                              <Skeleton className="h-5 w-4/5" />
                              <Skeleton className="h-4 w-1/2" />
                              <Skeleton className="h-3.5 w-28" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <CertificateGrid certificates={certificates} />
                  )}
                </div>
              </div>
            </div>
          </div>

          <GrassFooter />
        </main>
      </PageTransition>
    </MotionConfig>
  );
}
