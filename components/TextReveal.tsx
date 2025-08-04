"use client";
import React, { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Register ScrollTrigger plugin
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

interface TextRevealProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  className?: string;
  threshold?: string;
}

const TextReveal: React.FC<TextRevealProps> = ({
  children,
  delay = 0,
  duration = 1.2,
  className = "",
  threshold = "bottom 80%",
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const content = contentRef.current;

    if (!container || !content) return;

    // Clean up previous ScrollTrigger instance
    ScrollTrigger.getAll().forEach((st) => {
      if (st.trigger === container) {
        st.kill();
      }
    });

    // Set initial state - content starts below the container
    gsap.set(content, {
      yPercent: 100,
      opacity: 1,
    });

    // Create scroll-triggered animation
    const animation = gsap.to(content, {
      yPercent: 0,
      duration: duration,
      delay: delay,
      ease: "power3.out",
      scrollTrigger: {
        trigger: container,
        start: threshold,
        toggleActions: "play none none reset", // Reset on scroll up to replay animation
        refreshPriority: -1, // Lower priority for better performance
        once: false, // Allow re-triggering for route changes
      },
    });

    return () => {
      animation.kill();
      ScrollTrigger.getAll().forEach((trigger) => {
        if (trigger.trigger === container) {
          trigger.kill();
        }
      });
    };
  }, [delay, duration, threshold]); // Re-run effect when these change

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden ${className}`}
      style={{ clipPath: "inset(0)" }}
    >
      <div ref={contentRef} className="w-full h-full">
        {children}
      </div>
    </div>
  );
};

export default TextReveal;
