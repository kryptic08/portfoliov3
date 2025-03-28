"use client";
import { ReactNode, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

type AnimationVariant =
  | "fadeIn"
  | "slideUp"
  | "slideLeft"
  | "slideRight"
  | "scale"
  | "bounce";

type AnimationDirection = "up" | "down" | "left" | "right";

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  variant?: AnimationVariant;
  direction?: AnimationDirection;
  delay?: number;
  duration?: number;
  threshold?: number;
  once?: boolean; // Whether to animate only once or every time the element enters viewport
  withBlur?: boolean; // Add blur effect to animation
}

const variants = {
  fadeIn: {
    hidden: { opacity: 0, y: 50, filter: "blur(8px)" },
    visible: { opacity: 1, y: 0, filter: "blur(0px)" },
  },
  slideUp: {
    hidden: { y: 75, opacity: 0, filter: "blur(8px)" },
    visible: { y: 0, opacity: 1, filter: "blur(0px)" },
  },
  slideDown: {
    hidden: { y: -75, opacity: 0, filter: "blur(8px)" },
    visible: { y: 0, opacity: 1, filter: "blur(0px)" },
  },
  slideLeft: {
    hidden: { x: -75, opacity: 0, y: 30, filter: "blur(8px)" },
    visible: { x: 0, opacity: 1, y: 0, filter: "blur(0px)" },
  },
  slideRight: {
    hidden: { x: 75, opacity: 0, y: 30, filter: "blur(8px)" },
    visible: { x: 0, opacity: 1, y: 0, filter: "blur(0px)" },
  },
  scale: {
    hidden: { scale: 0.8, opacity: 0, y: 50, filter: "blur(8px)" },
    visible: { scale: 1, opacity: 1, y: 0, filter: "blur(0px)" },
  },
  bounce: {
    hidden: { y: 50, opacity: 0, filter: "blur(8px)" },
    visible: {
      y: 0,
      opacity: 1,
      filter: "blur(0px)",
      transition: {
        type: "spring",
        bounce: 0.5,
      },
    },
  },
};

// Create versions without blur for backwards compatibility
const variantsWithoutBlur = {
  fadeIn: {
    hidden: { opacity: 0, y: 50 },
    visible: { opacity: 1, y: 0 },
  },
  slideUp: {
    hidden: { y: 75, opacity: 0 },
    visible: { y: 0, opacity: 1 },
  },
  slideDown: {
    hidden: { y: -75, opacity: 0 },
    visible: { y: 0, opacity: 1 },
  },
  slideLeft: {
    hidden: { x: -75, opacity: 0, y: 30 },
    visible: { x: 0, opacity: 1, y: 0 },
  },
  slideRight: {
    hidden: { x: 75, opacity: 0, y: 30 },
    visible: { x: 0, opacity: 1, y: 0 },
  },
  scale: {
    hidden: { scale: 0.8, opacity: 0, y: 50 },
    visible: { scale: 1, opacity: 1, y: 0 },
  },
  bounce: {
    hidden: { y: 50, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        type: "spring",
        bounce: 0.5,
      },
    },
  },
};

export default function ScrollReveal({
  children,
  className = "",
  variant = "fadeIn",
  direction,
  delay = 0,
  duration = 0.5,
  threshold = 0.1,
  once = true,
  withBlur = true, // Default to true for the new blur effect
}: ScrollRevealProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [scrollDirection, setScrollDirection] = useState<"up" | "down" | null>(
    null
  );
  const ref = useRef<HTMLDivElement>(null);
  const lastScrollY = useRef(0);

  // Determine which variant to use based on the variant and direction props
  const getVariant = () => {
    if (variant === "fadeIn") return "fadeIn";

    if (direction) {
      if (variant === "slideUp") {
        return direction === "down" ? "slideDown" : "slideUp";
      }
      if (direction === "left") return "slideLeft";
      if (direction === "right") return "slideRight";
    }

    return variant;
  };

  // Track scroll direction
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY > lastScrollY.current) {
        setScrollDirection("down");
      } else if (currentScrollY < lastScrollY.current) {
        setScrollDirection("up");
      }
      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const currentRef = ref.current;
    if (!currentRef) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        // Always animate based on visibility, regardless of once value
        if (entry.isIntersecting) {
          setIsVisible(true);
          if (once) {
            setHasAnimated(true);
          }
        } else {
          // When element leaves viewport, reset visibility state
          // This allows for reverse animation when scrolling up
          setIsVisible(false);
        }
      },
      {
        threshold, // Percentage of element visibility needed to trigger
        rootMargin: "0px 0px -50px 0px", // Trigger slightly before element comes fully into view
      }
    );

    observer.observe(currentRef);

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, [once, threshold]);

  const selectedVariant = getVariant();
  const selectedVariants = withBlur ? variants : variantsWithoutBlur;

  // Calculate animation state based on visibility and once parameter
  const animationState = isVisible ? "visible" : "hidden";

  return (
    <motion.div
      ref={ref}
      className={className}
      initial="hidden"
      animate={animationState}
      variants={
        selectedVariants[selectedVariant as keyof typeof selectedVariants]
      }
      transition={{
        duration,
        delay: isVisible ? delay : 0, // Apply delay only on entrance
        ease: "easeOut",
      }}
    >
      {children}
    </motion.div>
  );
}
