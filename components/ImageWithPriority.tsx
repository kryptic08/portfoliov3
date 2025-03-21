import Image from "next/image";
import { useState, useEffect } from "react";

interface ImageWithPriorityProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
  priority?: boolean;
  belowFold?: boolean;
}

export default function ImageWithPriority({
  src,
  alt,
  width,
  height,
  className,
  priority = false,
  belowFold = false,
}: ImageWithPriorityProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [shouldLoad, setShouldLoad] = useState(!belowFold);

  // For below fold images, wait until idle time or scroll near them
  useEffect(() => {
    if (belowFold && !shouldLoad) {
      // Load when browser is idle or after a short delay
      const idleCallback = requestIdleCallback
        ? requestIdleCallback(() => setShouldLoad(true))
        : setTimeout(() => setShouldLoad(true), 2000);

      return () => {
        if (requestIdleCallback) {
          cancelIdleCallback(idleCallback as any);
        } else {
          clearTimeout(idleCallback);
        }
      };
    }
  }, [belowFold, shouldLoad]);

  return shouldLoad ? (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      className={className}
      priority={priority}
      loading={belowFold ? "lazy" : priority ? "eager" : "lazy"}
      onLoad={() => setIsLoaded(true)}
    />
  ) : (
    <div
      className={`${className} bg-gray-800 animate-pulse`}
      style={{ width: `${width}px`, height: `${height}px` }}
    />
  );
}
