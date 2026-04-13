"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface LazyMountProps {
  children: ReactNode;
  className?: string;
  fallback?: ReactNode;
  rootMargin?: string;
  once?: boolean;
  idle?: boolean;
}

export default function LazyMount({
  children,
  className,
  fallback = null,
  rootMargin = "240px",
  once = true,
  idle = false,
}: LazyMountProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || isVisible) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;

        const reveal = () => setIsVisible(true);

        if (idle && "requestIdleCallback" in window) {
          (
            window as Window & {
              requestIdleCallback: (callback: IdleRequestCallback) => number;
            }
          ).requestIdleCallback(() => reveal());
        } else {
          reveal();
        }

        if (once) {
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, [idle, isVisible, once, rootMargin]);

  return (
    <div ref={ref} className={className}>
      {isVisible ? children : fallback}
    </div>
  );
}
