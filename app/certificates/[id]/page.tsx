"use client";

// Enable edge runtime for Cloudflare Pages compatibility
export const runtime = "edge";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import PageTransition from "@/components/page-transition";
import { NavbarMenuGlass } from "@/components/ui/navbar-menu-glass";
import { RadialMenu } from "@/components/ui/radial-menu";

import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  XIcon,
} from "lucide-react";
import { getCertificateById, getCertificates } from "@/lib/certificates";
import { useTheme } from "@/context/ThemeProvider";

// Define proper Certificate interface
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
  const { theme } = useTheme();
  const [contentVisible, setContentVisible] = useState(false);
  const [navbarVisible, setNavbarVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isRadialMenuOpen, setIsRadialMenuOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [nextCertificate, setNextCertificate] = useState<Certificate | null>(
    null,
  );
  const [prevCertificate, setPrevCertificate] = useState<Certificate | null>(
    null,
  );
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

  // Function to handle transition completion
  const handleTransitionComplete = () => {
    setNavbarVisible(true);
    setContentVisible(true);
  };

  // Function to close the image modal
  const closeImageModal = () => {
    setSelectedImage(null);
  };

  // Function to get all images from certificate
  const getAllImages = (): string[] => {
    if (!certificate?.image) return [];
    return Array.isArray(certificate.image)
      ? certificate.image
      : [certificate.image];
  };

  // Function to open the image modal with specific index
  const openImageModal = (imageUrl: string) => {
    const allImages = getAllImages();
    const index = allImages.indexOf(imageUrl);
    setCurrentImageIndex(index >= 0 ? index : 0);
    setSelectedImage(imageUrl);
  };

  // Navigation functions
  const goToNextImage = (e: React.MouseEvent | KeyboardEvent) => {
    e.stopPropagation();
    const allImages = getAllImages();
    if (allImages.length <= 1) return;

    const nextIndex = (currentImageIndex + 1) % allImages.length;
    setCurrentImageIndex(nextIndex);
    setSelectedImage(allImages[nextIndex]);
  };

  const goToPrevImage = (e: React.MouseEvent | KeyboardEvent) => {
    e.stopPropagation();
    const allImages = getAllImages();
    if (allImages.length <= 1) return;

    const prevIndex =
      (currentImageIndex - 1 + allImages.length) % allImages.length;
    setCurrentImageIndex(prevIndex);
    setSelectedImage(allImages[prevIndex]);
  };

  // Add navigation function
  const handleCertificateNavigation = (certificateId: string) => {
    setSelectedImage(null);
    setCurrentImageIndex(0);
    setContentVisible(false);
    router.push(`/certificates/${certificateId}`);
  };

  // Toggle description expansion
  const toggleDescription = () => {
    setIsDescriptionExpanded(!isDescriptionExpanded);
  };

  // Function to truncate text
  const truncateText = (text: string, maxLength: number) => {
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength) + "...";
  };

  // Load certificate data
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

  // Load random certificates for navigation
  useEffect(() => {
    async function loadRandomCertificates() {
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
      } catch (error) {
        setPrevCertificate(null);
        setNextCertificate(null);
      }
    }

    loadRandomCertificates();
  }, [certificate]);

  // Add a formatter helper inside the component
  const formatIssuer = (issuer: string | string[]): React.ReactNode => {
    if (Array.isArray(issuer)) {
      return (
        <>
          {issuer.map((org, index) => (
            <React.Fragment key={index}>
              <span>{org}</span>
              {index < issuer.length - 1 && <span className="mx-2">•</span>}
            </React.Fragment>
          ))}
        </>
      );
    }
    return issuer;
  };

  // Add keyboard event handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedImage) {
        if (e.key === "ArrowRight") {
          goToNextImage(e);
        } else if (e.key === "ArrowLeft") {
          goToPrevImage(e);
        } else if (e.key === "Escape") {
          closeImageModal();
        }
      } else {
        if (e.key === "ArrowRight" && nextCertificate) {
          handleCertificateNavigation(nextCertificate.id);
        } else if (e.key === "ArrowLeft" && prevCertificate) {
          handleCertificateNavigation(prevCertificate.id);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedImage, nextCertificate, prevCertificate]);

  // Initialize navbar and content visibility
  useEffect(() => {
    setNavbarVisible(true);
    setContentVisible(true);
  }, []);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 768);
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // ESC key listener for desktop radial menu
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isDesktop && !selectedImage) {
        setIsRadialMenuOpen(!isRadialMenuOpen);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isRadialMenuOpen, isDesktop, selectedImage]);

  const handleMenuToggle = () => {
    setIsRadialMenuOpen(!isRadialMenuOpen);
  };

  return (
    <>
      {/* Fixed navbar */}
      {navbarVisible && (
        <div className="fixed top-0 inset-x-0 z-[9999] flex justify-center pointer-events-none">
          <div className="pointer-events-auto">
            <NavbarMenuGlass onMenuToggle={handleMenuToggle} />
          </div>
        </div>
      )}

      <PageTransition onComplete={handleTransitionComplete}>
        <main
          className={`font-instrument-sans relative min-h-screen w-full ${
            theme === "light" ? "bg-gray-50" : "bg-gray-950"
          } flex flex-col transition-colors duration-300 pb-24`}
        >
          {/* Main content */}
          <div className="container mx-auto px-0 sm:px-4">
            <div id="top" className="flex-1">
              <div
                className={`transition-opacity duration-500 ${
                  contentVisible ? "opacity-100" : "opacity-0"
                }`}
              >
                {navbarVisible && (
                  <div
                    className={cn(
                      "transition-opacity duration-500",
                      contentVisible ? "opacity-100" : "opacity-0",
                    )}
                  >
                    {/* Back button section */}
                    <div className="pt-8 pb-6 px-4">
                      <Link
                        href="/certificates"
                        className={cn(
                          "inline-flex items-center gap-2 px-4 py-2 rounded-lg transition-colors",
                          theme === "light"
                            ? "bg-gray-100 text-gray-700 hover:bg-gray-200"
                            : "bg-gray-800 text-gray-200 hover:bg-gray-700",
                        )}
                      >
                        <ArrowLeft size={16} />
                        <span>All Certificates</span>
                      </Link>

                      {loading ? (
                        <div className="flex justify-center items-center min-h-[60vh] mt-8">
                          <div
                            className={`animate-spin rounded-full h-16 w-16 border-4 ${
                              theme === "light"
                                ? "border-gray-200 border-t-blue-500"
                                : "border-gray-700 border-t-blue-500"
                            } transition-colors duration-300`}
                          ></div>
                        </div>
                      ) : certificate ? (
                        <div className="mt-8">
                          {/* New layout with sidebar */}
                          <div className="flex flex-col lg:flex-row gap-8">
                            {/* Main content - adjusted width */}
                            <div className="flex-1">
                              {/* Title Section - Full Width */}
                              <div className="mb-8">
                                <h1
                                  className={cn(
                                    "text-3xl md:text-4xl font-bold mb-3",
                                    theme === "light"
                                      ? "text-gray-800"
                                      : "text-white",
                                  )}
                                >
                                  {certificate.title}
                                </h1>

                                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mb-3">
                                  <div
                                    className={cn(
                                      "text-lg font-medium",
                                      theme === "light"
                                        ? "text-gray-700"
                                        : "text-gray-300",
                                    )}
                                  >
                                    {certificate &&
                                      formatIssuer(certificate.issuer)}
                                  </div>
                                  <div
                                    className={cn(
                                      "text-sm italic ",
                                      theme === "light"
                                        ? "text-gray-500"
                                        : "text-gray-400",
                                    )}
                                  >
                                    Issued:{" "}
                                    {new Date(
                                      certificate.issueDate,
                                    ).toLocaleDateString("en-US", {
                                      year: "numeric",
                                      month: "long",
                                      day: "numeric",
                                    })}
                                  </div>
                                </div>

                                {/* Categories/Tags moved here */}
                                <div className="flex flex-wrap gap-2">
                                  {certificate.tags.map((tag, index) => (
                                    <span
                                      key={index}
                                      className={cn(
                                        "px-3 py-1 text-sm rounded-full",
                                        theme === "light"
                                          ? "bg-blue-100 text-blue-700 border border-blue-200"
                                          : "bg-blue-900/30 text-blue-300 border border-blue-800/50",
                                      )}
                                    >
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              {/* Divider */}
                              <div
                                className={cn(
                                  "h-px w-full my-6",
                                  theme === "light"
                                    ? "bg-gray-200"
                                    : "bg-gray-800",
                                )}
                              ></div>

                              {/* Content Section - Updated grid */}
                              <div className="grid grid-cols-1 md:grid-cols-7 gap-8">
                                {/* Left Column - Details - wider */}
                                <div className="md:col-span-4 order-2 md:order-1">
                                  {/* Description - updated styles */}
                                  <div className="mb-8">
                                    <h2
                                      className={cn(
                                        "text-xl font-medium mb-3",
                                        theme === "light"
                                          ? "text-gray-700"
                                          : "text-gray-300",
                                      )}
                                    >
                                      Description
                                    </h2>
                                    <div
                                      className={cn(
                                        "text-lg leading-relaxed whitespace-pre-wrap text-justify max-w-[65ch]",
                                        theme === "light"
                                          ? "text-gray-600"
                                          : "text-gray-300",
                                      )}
                                    >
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
                                            onClick={toggleDescription}
                                            className={cn(
                                              "mt-2 text-sm font-medium underline",
                                              theme === "light"
                                                ? "text-blue-600"
                                                : "text-blue-400",
                                            )}
                                          >
                                            {isDescriptionExpanded
                                              ? "Show Less"
                                              : "Read More"}
                                          </button>
                                        </>
                                      ) : (
                                        <p>{certificate.description}</p>
                                      )}
                                    </div>
                                  </div>

                                  {/* Technologies & Skills - now without Categories */}
                                  <div className="mb-8">
                                    <h2
                                      className={cn(
                                        "text-xl font-medium mb-3",
                                        theme === "light"
                                          ? "text-gray-700"
                                          : "text-gray-300",
                                      )}
                                    >
                                      Technologies & Skills
                                    </h2>
                                    <div className="flex flex-wrap gap-2">
                                      {certificate.technologies.map(
                                        (tech, index) => (
                                          <span
                                            key={index}
                                            className={cn(
                                              "px-3 py-1 text-sm rounded-full",
                                              theme === "light"
                                                ? "bg-gray-100 text-gray-700 border border-gray-200"
                                                : "bg-gray-800 text-gray-300 border border-gray-700",
                                            )}
                                          >
                                            {tech}
                                          </span>
                                        ),
                                      )}
                                    </div>
                                  </div>

                                  {/* Verification button - positioned directly under the two sections */}
                                  {certificate.credentialUrl && (
                                    <div className="mt-2">
                                      <a
                                        href={certificate.credentialUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={cn(
                                          "inline-flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors",
                                          theme === "light"
                                            ? "bg-blue-600 hover:bg-blue-700 text-white"
                                            : "bg-blue-700 hover:bg-blue-600 text-white",
                                        )}
                                      >
                                        <span>Verify Credential</span>
                                        <ExternalLink size={18} />
                                      </a>
                                    </div>
                                  )}
                                </div>

                                {/* Right Column - Certificate Image - narrower */}
                                <div className="md:col-span-3 order-1 md:order-2">
                                  <div
                                    className={cn(
                                      "sticky top-24 rounded-lg overflow-hidden border shadow-lg cursor-pointer",
                                      theme === "light"
                                        ? "border-gray-200"
                                        : "border-gray-700",
                                    )}
                                    onClick={() => {
                                      if (certificate?.image) {
                                        const imageUrl = Array.isArray(
                                          certificate.image,
                                        )
                                          ? certificate.image[0]
                                          : certificate.image;
                                        openImageModal(imageUrl);
                                      }
                                    }}
                                  >
                                    {certificate.image ? (
                                      <div className="w-full aspect-[16/9] relative overflow-hidden">
                                        {/* Background blur layer for better appearance */}
                                        <div
                                          className="absolute inset-0 w-full h-full"
                                          style={{
                                            backgroundImage: `url(${
                                              Array.isArray(certificate.image)
                                                ? certificate.image[0]
                                                : certificate.image
                                            })`,
                                            backgroundSize: "cover",
                                            backgroundPosition: "center",
                                            filter: "blur(12px)",
                                            transform: "scale(1.1)",
                                            opacity: 0.6,
                                          }}
                                        />

                                        {/* Main image with proper dimensions */}
                                        {Array.isArray(certificate.image) ? (
                                          <img
                                            src={certificate.image[0]}
                                            alt={certificate.title}
                                            className="absolute inset-0 w-full h-full object-contain hover:opacity-90 transition-opacity z-10"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              openImageModal(
                                                certificate.image[0],
                                              );
                                            }}
                                          />
                                        ) : (
                                          <img
                                            src={certificate.image}
                                            alt={certificate.title}
                                            className="absolute inset-0 w-full h-full object-contain hover:opacity-90 transition-opacity z-10"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              const imageUrl = Array.isArray(
                                                certificate.image,
                                              )
                                                ? certificate.image[0]
                                                : certificate.image;
                                              openImageModal(imageUrl);
                                            }}
                                          />
                                        )}
                                      </div>
                                    ) : (
                                      <div
                                        className={cn(
                                          "w-full aspect-[16/9] flex items-center justify-center",
                                          theme === "light"
                                            ? "bg-gradient-to-br from-gray-100 to-gray-200"
                                            : "bg-gradient-to-br from-gray-700 to-gray-900",
                                        )}
                                      >
                                        <span className="text-6xl">🏆</span>
                                      </div>
                                    )}
                                  </div>

                                  {/* Show gallery if multiple images - UPDATED LAYOUT */}
                                  {Array.isArray(certificate.image) &&
                                    certificate.image.length > 1 && (
                                      <div className="mt-4 flex flex-col space-y-3">
                                        {certificate.image
                                          .slice(1) // Skip the first image as it's already shown above
                                          .map((img, idx) => (
                                            <div
                                              key={idx}
                                              className={cn(
                                                "aspect-[16/9] rounded-lg overflow-hidden border cursor-pointer hover:opacity-90 transition-opacity relative",
                                                theme === "light"
                                                  ? "border-gray-200"
                                                  : "border-gray-700",
                                              )}
                                              onClick={() =>
                                                openImageModal(img)
                                              }
                                            >
                                              {/* Background blur for gallery images */}
                                              <div
                                                className="absolute inset-0 w-full h-full"
                                                style={{
                                                  backgroundImage: `url(${img})`,
                                                  backgroundSize: "cover",
                                                  backgroundPosition: "center",
                                                  filter: "blur(12px)",
                                                  transform: "scale(1.1)",
                                                  opacity: 0.6,
                                                }}
                                              />
                                              <img
                                                src={img}
                                                alt={`${
                                                  certificate.title
                                                } - image ${idx + 2}`} // +2 because we're skipping the first image
                                                className="relative z-10 w-full h-full object-contain"
                                              />
                                            </div>
                                          ))}
                                      </div>
                                    )}

                                    
                                </div>
                              </div>
                            </div>

                            {/* Replace the sidebar code that uses certificates with this */}
                            <div className="w-full lg:w-72 shrink-0">
                              {/* Currently Reading */}
                              <div
                                className={cn(
                                  "p-4 mb-4 rounded-lg border",
                                  theme === "light"
                                    ? "bg-gray-50 border-gray-200"
                                    : "bg-gray-900 border-gray-700",
                                )}
                              >
                                <h3 className="text-sm font-bold uppercase mb-3 text-gray-600">
                                  Currently Reading
                                </h3>
                                <div
                                  className={cn(
                                    "p-3 rounded-md border",
                                    theme === "light"
                                      ? "bg-blue-50 border-blue-100"
                                      : "bg-blue-900/30 border-blue-800/50",
                                  )}
                                >
                                  <span
                                    className={
                                      theme === "light"
                                        ? "text-blue-700"
                                        : "text-blue-300"
                                    }
                                  >
                                    {certificate.title}
                                  </span>
                                </div>
                              </div>

                              {/* Navigation - Using direct conditionals and simpler styling */}
                              {prevCertificate && (
                                <Link
                                  href={`/certificates/${prevCertificate.id}`}
                                  className={cn(
                                    "block p-4 mb-4 rounded-lg border",
                                    theme === "light"
                                      ? "bg-white hover:bg-gray-50 border-gray-200"
                                      : "bg-gray-800 hover:bg-gray-700 border-gray-700",
                                  )}
                                >
                                  <div className="flex items-center gap-2 mb-2">
                                    <ChevronLeft size={16} />
                                    <span className="uppercase text-sm font-bold text-gray-600">
                                      Previous Certificate
                                    </span>
                                  </div>
                                  <span className="block text-sm">
                                    {prevCertificate.title}
                                  </span>
                                </Link>
                              )}

                              {nextCertificate && (
                                <Link
                                  href={`/certificates/${nextCertificate.id}`}
                                  className={cn(
                                    "block p-4 mb-4 rounded-lg border",
                                    theme === "light"
                                      ? "bg-white hover:bg-gray-50 border-gray-200"
                                      : "bg-gray-800 hover:bg-gray-700 border-gray-700",
                                  )}
                                >
                                  <div className="flex items-center justify-between mb-2">
                                    <span className="uppercase text-sm font-bold text-gray-600">
                                      Next Certificate
                                    </span>
                                    <ChevronRight size={16} />
                                  </div>
                                  <span className="block text-sm">
                                    {nextCertificate.title}
                                  </span>
                                </Link>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div
                          className={cn(
                            "p-8 text-center rounded-lg border mt-8",
                            theme === "light"
                              ? "bg-gray-50 border-gray-200 text-gray-700"
                              : "bg-gray-900 border-gray-700 text-gray-300",
                          )}
                        >
                          <h2 className="text-xl font-bold mb-2">
                            Certificate Not Found
                          </h2>
                          <p className="mb-4">
                            The certificate you're looking for doesn't exist or
                            has been removed.
                          </p>
                          <Link
                            href="/certificates"
                            className={cn(
                              "inline-flex items-center gap-2 px-4 py-2 rounded-lg transition-colors",
                              theme === "light"
                                ? "bg-blue-600 hover:bg-blue-700 text-white"
                                : "bg-blue-700 hover:bg-blue-600 text-white",
                            )}
                          >
                            <ArrowLeft size={16} />
                            <span>Go Back to Certificates</span>
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Enhanced Image Modal */}
            {selectedImage && (
              <div
                className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4 backdrop-blur-sm"
                onClick={closeImageModal}
              >
                <div className="relative max-w-4xl max-h-[90vh] w-full">
                  {/* Image container with rounded corners and close button positioned inside */}
                  <div className="bg-transparent rounded-xl overflow-hidden relative">
                    {/* Background blur layer for modal view */}
                    <div
                      className="absolute inset-0 w-full h-full"
                      style={{
                        backgroundImage: `url(${selectedImage})`,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                        filter: "blur(20px)",
                        transform: "scale(1.1)",
                        opacity: 0.3,
                      }}
                    />

                    {/* Close button repositioned to top-right corner of image */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        closeImageModal();
                      }}
                      className="absolute top-4 right-4 z-20 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
                      aria-label="Close image viewer"
                    >
                      <XIcon size={20} />
                    </button>

                    <img
                      src={selectedImage}
                      alt="Certificate full view"
                      className="relative z-10 w-full h-full object-contain rounded-xl select-none"
                      onClick={(e) => e.stopPropagation()}
                      onDragStart={(e) => e.preventDefault()}
                      draggable="false"
                    />
                  </div>

                  {/* Navigation arrows - only show if multiple images */}
                  {certificate &&
                    Array.isArray(certificate.image) &&
                    certificate.image.length > 1 && (
                      <>
                        {/* Previous image button */}
                        <button
                          className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white p-2 rounded-full transition-colors"
                          aria-label="Previous image"
                          onClick={goToPrevImage}
                        >
                          <ChevronLeft size={24} />
                        </button>

                        {/* Next image button */}
                        <button
                          className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white p-2 rounded-full transition-colors"
                          aria-label="Next image"
                          onClick={goToNextImage}
                        >
                          <ChevronRight size={24} />
                        </button>

                        {/* Image counter indicator */}
                        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
                          {currentImageIndex + 1} /{" "}
                          {Array.isArray(certificate.image)
                            ? certificate.image.length
                            : 1}
                          <span className="hidden sm:inline ml-2 text-xs text-gray-300">
                            (Use arrow keys to navigate)
                          </span>
                        </div>
                      </>
                    )}
                </div>
              </div>
            )}
          </div>

          {/* Radial Menu */}
          <RadialMenu
            isOpen={isRadialMenuOpen}
            onClose={() => setIsRadialMenuOpen(false)}
            isMobile={!isDesktop}
          />
        </main>
      </PageTransition>
    </>
  );
}
