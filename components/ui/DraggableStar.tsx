"use client";

import React from "react";
import { motion, PanInfo } from "framer-motion";
import { cn } from "@/lib/utils";

interface DraggableStarProps {
  /**
   * The maximum distance in pixels the star can be dragged from its origin.
   * @default 100
   */
  maxDragDistance?: number;
  /**
   * The size (width and height) of the star component.
   * @default 100
   */
  size?: number;
  /**
   * Custom class name for styling the container.
   */
  className?: string;
  /**
   * The starting color of the gradient.
   * @default "#fde047" (yellow-300)
   */
  gradientFrom?: string;
  /**
   * The ending color of the gradient.
   * @default "#f97316" (orange-500)
   */
  gradientTo?: string;
  /**
   * The color of the glow effect.
   * @default "#facc15" (yellow-400)
   */
  glowColor?: string;
  /**
   * The radius of the glow effect on hover.
   * @default 20
   */
  hoverGlowRadius?: number;
  /**
   * The opacity of the glow effect on hover (0 to 1).
   * @default 0.8
   */
  hoverGlowOpacity?: number;
  /**
   * The text to display in the tooltip on hover.
   * @default "Help me reach the star"
   */
  tooltipText?: string;
  /**
   * Enables a constant floating (up and down) animation.
   * @default true
   */
  isFloating?: boolean;
  /**
   * Enables a constant rotation animation.
   * @default true
   */
  isRotating?: boolean;
  /**
   * The duration in seconds for a full 360-degree rotation.
   * @default 20
   */
  rotationSpeed?: number;
  /**
   * Enables a flickering/pulsating effect on the glow.
   * @default true
   */
  enableFlicker?: boolean;
  /**
   * If true, dragging the star downwards to its maximum distance will navigate to the #contact section.
   * @default true
   */
  contactLinkOnMaxDrag?: boolean;
}

/**
 * A beautiful, draggable 4-pointed star that floats, rotates, and glows on hover.
 */
export const DraggableStar: React.FC<DraggableStarProps> = ({
  maxDragDistance = 100,
  size = 100,
  className,
  gradientFrom = "#FFFFFF",
  gradientTo = "#C7D8EC",
  glowColor = "#FFFFFF",
  hoverGlowRadius = 6,
  hoverGlowOpacity = 0.2,
  tooltipText = "Help me reach the star",
  isFloating = true,
  isRotating = true,
  rotationSpeed = 20,
  enableFlicker = true,
  contactLinkOnMaxDrag = true,
}) => {
  const uniqueId = React.useId();
  const gradientId = `star-gradient-${uniqueId}`;

  const handleDrag = (
    event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (!contactLinkOnMaxDrag) return;

    const isDraggingDown = info.offset.y > 0;

    if (isDraggingDown) {
      const verticalDragDistance = info.offset.y;

      if (verticalDragDistance >= maxDragDistance * 0.95) {
        if (!(window as any).isRedirectingToContact) {
          (window as any).isRedirectingToContact = true;
          window.location.href = "#contact";
          setTimeout(() => {
            (window as any).isRedirectingToContact = false;
          }, 1000);
        }
      }
    }
  };

  // Convert opacity (0-1) to a two-digit hex value (00-FF)
  const opacityHex = Math.round(hoverGlowOpacity * 255)
    .toString(16)
    .padStart(2, "0");
  const glowColorWithOpacity = `${glowColor}${opacityHex}`;

  const starVariants = {
    initial: {
      scale: 1,
      filter: `drop-shadow(0 0 4px ${glowColor}44)`, // A more subtle default glow
    },
    hover: {
      scale: 1.15,
      filter: enableFlicker
        ? [
            `drop-shadow(0 0 ${
              hoverGlowRadius * 0.8
            }px ${glowColorWithOpacity})`,
            `drop-shadow(0 0 ${
              hoverGlowRadius * 1.2
            }px ${glowColorWithOpacity})`,
            `drop-shadow(0 0 ${hoverGlowRadius}px ${glowColorWithOpacity})`,
          ]
        : `drop-shadow(0 0 ${hoverGlowRadius}px ${glowColorWithOpacity})`,
    },
  };

  return (
    <div
      className={cn(
        "relative flex items-center justify-center group",
        className
      )}
      style={{ width: size, height: size }}
    >
      <div
        className="absolute bottom-full mb-2 px-3 py-1.5 text-sm font-semibold text-white bg-gray-900/80 rounded-md
                   opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none
                   whitespace-nowrap"
      >
        {tooltipText}
        <div className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-900/80" />
      </div>

      <motion.div
        drag
        dragConstraints={{
          top: -maxDragDistance,
          left: -maxDragDistance,
          right: maxDragDistance,
          bottom: maxDragDistance,
        }}
        dragElastic={0.5}
        onDrag={handleDrag}
        className="cursor-grab active:cursor-grabbing"
        style={{ width: size, height: size }}
        variants={starVariants}
        initial="initial"
        whileHover="hover"
        whileDrag="hover"
        whileTap={{ scale: 1.2 }}
        animate={{
          y: isFloating ? ["-3%", "3%", "-3%"] : 0,
          rotate: isRotating ? [0, 360] : 0,
        }}
        transition={{
          y: {
            duration: 4,
            repeat: Infinity,
            repeatType: "mirror",
            ease: "easeInOut",
          },
          rotate: {
            duration: rotationSpeed,
            repeat: Infinity,
            ease: "linear",
          },
          filter: enableFlicker
            ? {
                repeat: Infinity,
                duration: 0.8,
                ease: "easeInOut",
              }
            : { type: "spring", stiffness: 300, damping: 20 },
        }}
      >
        <motion.svg
          width={size}
          height={size}
          viewBox="0 0 254.2 254.2"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
          style={{ overflow: "visible" }}
        >
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={gradientFrom} />
              <stop offset="100%" stopColor={gradientTo} />
            </linearGradient>
          </defs>
          <motion.path
            d="M202.7,126.6c-19.7-2.1-37.4-11-50.7-24.3c-13.3-13.3-22.2-31-24.3-50.7V0h-1v51.6c-2.1,19.7-11,37.4-24.3,50.7 c-13.3,13.3-31,22.2-50.7,24.3H0v1h51.6c39.5,4.2,70.8,35.6,75,75v51.6h1v-51.6c2.1-19.7,11-37.4,24.3-50.7 c13.3-13.3,31-22.2,50.7-24.3h51.6v-1H202.7z M127.6,127.6h-1v-1h1V127.6z"
            fill={`url(#${gradientId})`}
          />
        </motion.svg>
      </motion.div>
    </div>
  );
};

export default DraggableStar;
