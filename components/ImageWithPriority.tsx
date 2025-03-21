import React, { useState, useEffect } from "react";
import Image, { ImageProps } from "next/image";

interface ImageWithPriorityProps extends ImageProps {
  loadPriority?: "eager" | "lazy";
  threshold?: number;
}

export default function ImageWithPriority({
  src,
  alt,
  width,
  height,
  className,
  loadPriority = "lazy",
  threshold = 200,
  ...props
}: ImageWithPriorityProps) {
  const [priority, setPriority] = useState(loadPriority === "eager");

  useEffect(() => {
    // If already eager loaded, no need for intersection observer
    if (loadPriority === "eager") return;

    // Check if requestIdleCallback exists in window
    const hasRequestIdleCallback =
      typeof window !== "undefined" && "requestIdleCallback" in window;

    let idleCallback: number | NodeJS.Timeout;

    const onLoad = () => {
      // Use requestIdleCallback to delay loading until CPU is free
      if (hasRequestIdleCallback) {
        idleCallback = (window as any).requestIdleCallback(() => {
          setPriority(true);
        });
      } else {
        idleCallback = setTimeout(() => {
          setPriority(true);
        }, 200);
      }
    };

    // Set up intersection observer to detect when image is near viewport
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            onLoad();
            observer.disconnect();
          }
        });
      },
      { rootMargin: `${threshold}px` }
    );

    const currentElement = document.querySelector(`[data-src="${src}"]`);
    if (currentElement) {
      observer.observe(currentElement);
    }

    return () => {
      // Fix: Check if the API exists in window before calling it
      if (typeof window !== "undefined" && "cancelIdleCallback" in window) {
        (window as any).cancelIdleCallback(idleCallback as number);
      } else {
        clearTimeout(idleCallback);
      }

      observer.disconnect();
    };
  }, [src, loadPriority, threshold]);

  return (
    <div className="relative" data-src={src}>
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        className={className}
        priority={priority}
        {...props}
      />
    </div>
  );
}
