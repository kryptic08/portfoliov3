"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
  fallbackClassName?: string;
  objectFit?: "cover" | "contain" | "fill" | "none" | "scale-down";
  width?: number;
  height?: number;
  useNextImage?: boolean;
  isGitHubHosted?: boolean; // Add this prop
  style?: React.CSSProperties;
}

export default function ImageWithFallback({
  src,
  alt,
  className,
  fallbackClassName,
  objectFit = "cover",
  width,
  height,
  useNextImage = false,
  isGitHubHosted = false, // Use the new prop
  style,
}: ImageWithFallbackProps) {
  const [error, setError] = useState(false);
  const [attemptedSources, setAttemptedSources] = useState<string[]>([]);
  const [currentSrc, setCurrentSrc] = useState(src);

  useEffect(() => {
    setCurrentSrc(src);
    setError(false);
    setAttemptedSources([]);
  }, [src]);

  // Process the input src to ensure it's valid
  const processedSrc = processSrc(src, isGitHubHosted);

  function processSrc(url: string, isGitHubHosted: boolean): string {
    if (!url) return "";

    // For GitHub-hosted content, always try to use raw URLs
    if (
      isGitHubHosted &&
      url.includes("github.com") &&
      url.includes("/blob/")
    ) {
      return url
        .replace("github.com", "raw.githubusercontent.com")
        .replace("/blob/", "/");
    }

    // Handle public directory paths
    if (url.startsWith("/")) {
      return url;
    }

    // Already properly formatted
    if (url.startsWith("http")) {
      return url;
    }

    // Data URLs stay the same
    if (url.startsWith("data:")) {
      return url;
    }

    // Protocol-relative URLs
    if (url.startsWith("//")) {
      return `https:${url}`;
    }

    // Assume external URL without protocol
    return `https://${url}`;
  }

  // Handle error and try alternative sources
  const handleError = () => {
    // Track the attempted source
    const newAttemptedSources = [...attemptedSources, currentSrc];
    setAttemptedSources(newAttemptedSources);

    // Priority for GitHub-hosted content: always try raw URL first
    if (
      isGitHubHosted &&
      currentSrc.includes("github.com") &&
      currentSrc.includes("/blob/")
    ) {
      const rawUrl = currentSrc
        .replace("github.com", "raw.githubusercontent.com")
        .replace("/blob/", "/");
      if (!newAttemptedSources.includes(rawUrl)) {
        console.log("Trying GitHub raw URL:", rawUrl);
        setCurrentSrc(rawUrl);
        return;
      }
    }

    // For any githubusercontent URL that fails, try removing any query parameters
    if (
      currentSrc.includes("githubusercontent.com") &&
      currentSrc.includes("?")
    ) {
      const cleanUrl = currentSrc.split("?")[0];
      if (!newAttemptedSources.includes(cleanUrl)) {
        console.log(
          "Trying clean githubusercontent URL without params:",
          cleanUrl
        );
        setCurrentSrc(cleanUrl);
        return;
      }
    }

    // Try adding a leading slash if it looks like a path without one
    if (
      !currentSrc.startsWith("/") &&
      !currentSrc.includes("://") &&
      !currentSrc.startsWith("data:")
    ) {
      const withSlash = `/${currentSrc}`;
      if (!newAttemptedSources.includes(withSlash)) {
        setCurrentSrc(withSlash);
        return;
      }
    }

    // Try removing the leading slash as a last resort
    if (currentSrc.startsWith("/") && !currentSrc.startsWith("//")) {
      const withoutSlash = currentSrc.substring(1);
      if (!newAttemptedSources.includes(withoutSlash)) {
        setCurrentSrc(withoutSlash);
        return;
      }
    }

    // If all attempts failed, show fallback
    setError(true);
  };

  if (error) {
    // Render fallback content
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center bg-gradient-to-br from-gray-700 to-gray-900 text-center",
          fallbackClassName || className
        )}
      >
        <span className="text-3xl mb-2">🖼️</span>
        <p className="text-xs text-gray-400">Image not available</p>
        <p className="text-[10px] text-gray-500 mt-1 px-2 truncate max-w-full">
          {src}
        </p>
      </div>
    );
  }

  // Use Next.js Image component if specified
  if (useNextImage && width && height) {
    return (
      <Image
        src={currentSrc}
        alt={alt}
        width={width}
        height={height}
        className={cn(className, "pointer-events-none")}
        onError={handleError}
        style={{ objectFit }}
      />
    );
  }

  // Otherwise use standard img tag
  return (
    <img
      src={currentSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={cn(className, "pointer-events-none")}
      onError={handleError}
      style={{ objectFit }}
    />
  );
}
