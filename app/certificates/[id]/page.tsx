"use client";

export const runtime = "edge";

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import PageTransition from "@/components/page-transition";
import { EraNavbar } from "@/components/home/EraNavbar";
import GrassFooter from "@/components/GrassFooter";
import { SkyPageBackdrop } from "@/components/ui/SkyPageBackdrop";
import { FullImageLightbox } from "@/components/ui/FullImageLightbox";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Award,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ZoomIn,
} from "lucide-react";
import { getCertificateById, getCertificates } from "@/lib/certificates";
import { markHomeIntroConsumed } from "@/lib/intro";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

interface Certificate {
  id: string;
  title: string;
  issuer: string | string[];
  issueDate: string;
  description: string;
  tags: string[];
  technologies: string[];
  image: string | string[];
  credentialUrl?: string;
}

export default function CertificateDetailPage() {
  const router = useRouter();
  const params = useParams();
  const certificateId = params?.id as string;
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [loading, setLoading] = useState(true);
  const [contentVisible, setContentVisible] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [nextCertificate, setNextCertificate] = useState<Certificate | null>(
    null,
  );
  const [prevCertificate, setPrevCertificate] = useState<Certificate | null>(
    null,
  );
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

  useEffect(() => {
    markHomeIntroConsumed();
    setContentVisible(true);
  }, []);

  const handleTransitionComplete = () => {
    setContentVisible(true);
  };

  const getAllImages = (): string[] => {
    if (!certificate?.image) return [];
    return Array.isArray(certificate.image)
      ? certificate.image
      : [certificate.image];
  };

  const openImageModal = (imageUrl: string) => {
    const allImages = getAllImages();
    const index = allImages.indexOf(imageUrl);
    setCurrentImageIndex(index >= 0 ? index : 0);
    setLightboxOpen(true);
  };

  const handleCertificateNavigation = useCallback(
    (targetId: string) => {
      setLightboxOpen(false);
      setCurrentImageIndex(0);
      setContentVisible(false);
      router.push(`/certificates/${targetId}`);
    },
    [router],
  );

  const truncateText = (text: string, maxLength: number) => {
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength) + "...";
  };

  useEffect(() => {
    async function loadCertificate() {
      setLoading(true);
      try {
        const data = await getCertificateById(certificateId);
        setCertificate((data as Certificate) || null);
      } catch (error) {
        console.error(
          `Failed to load certificate with ID ${certificateId}:`,
          error,
        );
      } finally {
        setLoading(false);
      }
    }

    if (certificateId) {
      loadCertificate();
    }
  }, [certificateId]);

  useEffect(() => {
    async function loadNeighborCertificates() {
      if (!certificate) return;

      try {
        const allCertificates = await getCertificates();
        const otherCertificates = allCertificates.filter(
          (cert) => cert.id !== certificate.id,
        );

        const getRandomCertificate = (excludeIds: string[]) => {
          const available = otherCertificates.filter(
            (cert) => !excludeIds.includes(cert.id),
          );
          if (available.length === 0) return null;

          const randomIndex = Math.floor(Math.random() * available.length);
          return available[randomIndex] as Certificate;
        };

        const prev = getRandomCertificate([certificate.id]);
        const excludeIds = [certificate.id];
        if (prev) excludeIds.push(prev.id);
        const next = getRandomCertificate(excludeIds);

        setPrevCertificate(prev);
        setNextCertificate(next);
      } catch {
        setPrevCertificate(null);
        setNextCertificate(null);
      }
    }

    loadNeighborCertificates();
  }, [certificate]);

  const formatIssuer = (issuer: string | string[]): React.ReactNode => {
    if (Array.isArray(issuer)) {
      const cleaned = issuer.filter((org) => org && org.trim().length > 0);
      return (
        <>
          {cleaned.map((org, index) => (
            <React.Fragment key={index}>
              <span>{org}</span>
              {index < cleaned.length - 1 && <span className="mx-2">•</span>}
            </React.Fragment>
          ))}
        </>
      );
    }
    return issuer;
  };

  useEffect(() => {
    if (lightboxOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" && nextCertificate) {
        handleCertificateNavigation(nextCertificate.id);
      } else if (e.key === "ArrowLeft" && prevCertificate) {
        handleCertificateNavigation(prevCertificate.id);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    lightboxOpen,
    nextCertificate,
    prevCertificate,
    handleCertificateNavigation,
  ]);

  const validTechnologies = (certificate?.technologies || []).filter(
    (t) => typeof t === "string" && t.trim().length > 0,
  );
  const hasDescription = Boolean(
    certificate?.description && certificate.description.trim().length > 0,
  );
  const allImages = getAllImages();

  return (
    <>
      <EraNavbar />

      <PageTransition onComplete={handleTransitionComplete}>
        <main className="font-inter-tight relative min-h-screen w-full flex flex-col bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)] transition-colors duration-300">
          <SkyPageBackdrop />

          <div className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 lg:px-8 pb-20">
            <div id="top" className="flex-1">
              <div
                className={cn(
                  "transition-opacity duration-500 pt-28 sm:pt-32 pb-8",
                  contentVisible ? "opacity-100" : "opacity-0",
                )}
              >
                {/* M3 Back Pill */}
                <div className="mb-6">
                  <Link
                    href="/certificates"
                    className="group/back md3-glass-pill inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-[var(--md-sys-color-on-surface)] transition-[border-radius,transform] duration-200 hover:rounded-[14px] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 text-[var(--md-sys-color-primary)] transition-transform duration-200 group-hover/back:-translate-x-0.5" />
                    <span>All certificates</span>
                  </Link>
                </div>

                {loading ? (
                  <div className="space-y-6">
                    <div className="space-y-3">
                      <Skeleton className="h-10 w-2/3" />
                      <Skeleton className="h-5 w-1/3" />
                    </div>
                    <Separator />
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                      <Skeleton className="lg:col-span-7 aspect-[16/10] rounded-xl" />
                      <div className="lg:col-span-5 space-y-4">
                        <Skeleton className="h-36 w-full rounded-xl" />
                        <Skeleton className="h-28 w-full rounded-xl" />
                        <Skeleton className="h-10 w-full rounded-md" />
                      </div>
                    </div>
                  </div>
                ) : certificate ? (
                  <div className="space-y-8">
                    {/* Editorial Header */}
                    <header className="space-y-3">
                      <h1 className="font-instrument-serif text-4xl sm:text-5xl lg:text-[52px] font-normal tracking-[-0.015em] leading-[1.06] text-[var(--md-sys-color-on-surface)]">
                        {certificate.title}
                      </h1>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-[var(--md-sys-color-on-surface-variant)]">
                        <span className="font-semibold text-[var(--md-sys-color-on-surface)]">
                          {formatIssuer(certificate.issuer)}
                        </span>
                        <span className="opacity-40">•</span>
                        <span>
                          Issued{" "}
                          {new Date(certificate.issueDate).toLocaleDateString(
                            "en-US",
                            {
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                            },
                          )}
                        </span>
                      </div>
                    </header>

                    {/* Balanced 2-Column Content Split */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
                      {/* Left Column: Framed Certificate Image(s) */}
                      <div className="lg:col-span-7 space-y-4">
                        <div
                          role="button"
                          tabIndex={0}
                          aria-label={`Open full-zoom view for ${certificate.title}`}
                          onClick={() => {
                            if (allImages[0]) openImageModal(allImages[0]);
                          }}
                          onKeyDown={(e) => {
                            if (
                              (e.key === "Enter" || e.key === " ") &&
                              allImages[0]
                            ) {
                              e.preventDefault();
                              openImageModal(allImages[0]);
                            }
                          }}
                          className="group/frame md3-glass-card relative overflow-hidden rounded-[28px] p-3 sm:p-4 cursor-zoom-in transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
                        >
                          <div className="relative aspect-[16/10] w-full rounded-[20px] bg-white/95 dark:bg-[var(--md-sys-color-surface-container-lowest)] p-3 flex items-center justify-center overflow-hidden">
                            {allImages[0] ? (
                              <img
                                src={allImages[0]}
                                alt={certificate.title}
                                className="h-full w-full object-contain rounded-[6px] transition-transform duration-500 ease-[cubic-bezier(0.2,0,0,1)] group-hover/frame:scale-[1.02]"
                              />
                            ) : (
                              <Award className="h-14 w-14 text-[var(--md-sys-color-on-surface-variant)] opacity-60" />
                            )}

                            {allImages[0] && (
                              <span className="md3-glass-badge pointer-events-none absolute right-3 bottom-3 inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[var(--md-sys-color-on-surface)] shadow-sm transition-transform duration-200 group-hover/frame:-translate-y-0.5">
                                <ZoomIn className="h-3.5 w-3.5 text-[var(--md-sys-color-primary)]" />
                                <span>Full zoom</span>
                              </span>
                            )}
                          </div>
                        </div>

                        {allImages.length > 1 && (
                          <div className="grid grid-cols-2 gap-4">
                            {allImages.slice(1).map((img, idx) => (
                              <div
                                key={idx}
                                role="button"
                                tabIndex={0}
                                aria-label={`Open full-zoom view for image ${idx + 2}`}
                                onClick={() => openImageModal(img)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    openImageModal(img);
                                  }
                                }}
                                className="group/thumb md3-glass-card overflow-hidden rounded-[22px] p-2.5 cursor-zoom-in transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
                              >
                                <div className="relative aspect-[16/10] w-full rounded-[14px] bg-white/95 dark:bg-[var(--md-sys-color-surface-container-lowest)] p-2 flex items-center justify-center overflow-hidden">
                                  <img
                                    src={img}
                                    alt={`${certificate.title} - image ${idx + 2}`}
                                    className="h-full w-full object-contain rounded-[4px] transition-transform duration-500 ease-[cubic-bezier(0.2,0,0,1)] group-hover/thumb:scale-[1.03]"
                                  />
                                  <span className="md3-glass-badge pointer-events-none absolute right-2 bottom-2 inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--md-sys-color-on-surface)] opacity-85 shadow-sm">
                                    <ZoomIn className="h-3.5 w-3.5 text-[var(--md-sys-color-primary)]" />
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Right Column: Description, Skills & Verify CTA */}
                      <div className="lg:col-span-5 space-y-5">
                        {hasDescription && (
                          <div className="md3-glass-card rounded-[28px] p-6 space-y-3">
                            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--md-sys-color-on-surface-variant)]">
                              Description
                            </h2>
                            <div className="text-sm sm:text-[15px] leading-relaxed text-[var(--md-sys-color-on-surface-variant)] whitespace-pre-wrap">
                              {certificate.description.length > 300 ? (
                                <>
                                  <p>
                                    {isDescriptionExpanded
                                      ? certificate.description
                                      : truncateText(
                                          certificate.description,
                                          300,
                                        )}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setIsDescriptionExpanded((prev) => !prev)
                                    }
                                    className="mt-2 inline-flex h-8 items-center rounded-full px-3 -ml-3 text-xs font-semibold text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-primary-container)] hover:text-[var(--md-sys-color-on-primary-container)] cursor-pointer"
                                  >
                                    {isDescriptionExpanded
                                      ? "Show less"
                                      : "Read more"}
                                  </button>
                                </>
                              ) : (
                                <p>{certificate.description}</p>
                              )}
                            </div>
                          </div>
                        )}

                        {validTechnologies.length > 0 && (
                          <div className="md3-glass-card rounded-[28px] p-6 space-y-3">
                            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--md-sys-color-on-surface-variant)]">
                              Skills &amp; topics
                            </h2>
                            <div className="flex flex-wrap gap-1.5">
                              {validTechnologies.map((tech, index) => (
                                <span
                                  key={index}
                                  className="inline-flex h-7 items-center rounded-full bg-[var(--md-sys-color-surface-container-high)] dark:bg-[var(--md-sys-color-surface-container-highest)] px-3 text-xs font-medium text-[var(--md-sys-color-on-surface)]"
                                >
                                  {tech}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {certificate.credentialUrl && (
                          <a
                            href={certificate.credentialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group/cta inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--md-sys-color-primary)] px-6 text-sm font-semibold text-[var(--md-sys-color-on-primary)] shadow-sm transition-[border-radius,transform,opacity] duration-200 hover:rounded-[16px] hover:-translate-y-0.5 hover:opacity-95 active:scale-[0.97]"
                          >
                            <span>Verify credential</span>
                            <ExternalLink className="h-4 w-4 transition-transform duration-200 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5" />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Clean Prev / Next M3 Glass Navigation Cards */}
                    {(prevCertificate || nextCertificate) && (
                      <nav className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                        {prevCertificate ? (
                          <Link
                            href={`/certificates/${prevCertificate.id}`}
                            className="md3-glass-card group block rounded-[24px] p-5 transition-transform duration-250 hover:-translate-y-0.5"
                          >
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--md-sys-color-primary)]">
                              <ChevronLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                              <span>Previous certificate</span>
                            </div>
                            <div className="mt-1.5 font-inter-tight text-sm font-semibold leading-snug text-[var(--md-sys-color-on-surface)]">
                              {prevCertificate.title}
                            </div>
                          </Link>
                        ) : (
                          <div />
                        )}

                        {nextCertificate && (
                          <Link
                            href={`/certificates/${nextCertificate.id}`}
                            className="md3-glass-card group block rounded-[24px] p-5 sm:text-right transition-transform duration-250 hover:-translate-y-0.5"
                          >
                            <div className="flex items-center sm:justify-end gap-1.5 text-xs font-semibold text-[var(--md-sys-color-primary)]">
                              <span>Next certificate</span>
                              <ChevronRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                            </div>
                            <div className="mt-1.5 font-inter-tight text-sm font-semibold leading-snug text-[var(--md-sys-color-on-surface)]">
                              {nextCertificate.title}
                            </div>
                          </Link>
                        )}
                      </nav>
                    )}
                  </div>
                ) : (
                  <Card className="max-w-lg mx-auto text-center shadow-sm">
                    <CardHeader className="space-y-2 pb-4">
                      <CardTitle className="text-2xl font-semibold tracking-tight">
                        Certificate Not Found
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        The certificate you&apos;re looking for doesn&apos;t
                        exist or has been removed.
                      </p>
                    </CardHeader>
                    <CardContent>
                      <Button asChild>
                        <Link href="/certificates">
                          <ArrowLeft className="h-4 w-4" />
                          <span>Go Back to Certificates</span>
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>

            {/* Full-Viewport Zoomable Certificate Lightbox */}
            <FullImageLightbox
              open={lightboxOpen}
              images={allImages}
              initialIndex={currentImageIndex}
              title={certificate?.title || "Certificate preview"}
              onClose={() => setLightboxOpen(false)}
            />
          </div>

          <GrassFooter />
        </main>
      </PageTransition>
    </>
  );
}
