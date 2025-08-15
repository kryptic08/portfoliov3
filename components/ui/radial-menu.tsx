"use client";
import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  User,
  Mail,
  Code,
  BookOpen,
  Construction,
  ThumbsUp,
  Home,
  MailOpenIcon,
} from "lucide-react";
import { useTheme } from "@/context/ThemeProvider";
import { useSound } from "@/hooks/useSound";
import { useNavigation } from "@/context/NavigationProvider";

const menuItems = [
  {
    title: "Certificates",
    href: "/certificates",
    icon: <MailOpenIcon size={24} />,
    description: "Certifications & Achievements",
    color: "from-blue-500 to-blue-600",
  },
  {
    title: "Projects",
    href: "/projects",
    icon: <Code size={24} />,
    description: "Latest Work & Creations",
    color: "from-purple-500 to-purple-600",
  },
  {
    title: "Contact",
    href: "/#contact",
    icon: <Mail size={24} />,
    description: "Get In Touch",
    color: "from-green-500 to-green-600",
    badge: <ThumbsUp size={12} />,
  },
  {
    title: "Blog",
    href: "https://blog.kirbycope.com/",
    icon: <BookOpen size={24} />,
    description: "Thoughts & Prayer-- Everything",
    color: "from-orange-500 to-orange-600",
    badge: <Construction size={12} />,
    external: true,
  },
];

interface RadialMenuProps {
  isOpen: boolean;
  onClose: () => void;
  isMobile?: boolean;
}

// SVG component for creating circular slice paths
const CircleSlice: React.FC<{
  centerX: number;
  centerY: number;
  radius: number;
  innerRadius: number;
  startAngle: number;
  endAngle: number;
  color: string;
  isHovered: boolean;
}> = ({
  centerX,
  centerY,
  radius,
  innerRadius,
  startAngle,
  endAngle,
  color,
  isHovered,
}) => {
  const x1 = centerX + innerRadius * Math.cos(startAngle);
  const y1 = centerY + innerRadius * Math.sin(startAngle);
  const x2 = centerX + radius * Math.cos(startAngle);
  const y2 = centerY + radius * Math.sin(startAngle);
  const x3 = centerX + radius * Math.cos(endAngle);
  const y3 = centerY + radius * Math.sin(endAngle);
  const x4 = centerX + innerRadius * Math.cos(endAngle);
  const y4 = centerY + innerRadius * Math.sin(endAngle);

  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;

  const pathData = [
    `M ${x1} ${y1}`,
    `L ${x2} ${y2}`,
    `A ${radius} ${radius} 0 ${largeArc} 1 ${x3} ${y3}`,
    `L ${x4} ${y4}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${x1} ${y1}`,
    "Z",
  ].join(" ");

  return (
    <motion.path
      d={pathData}
      fill={`url(#gradient-${color})`}
      stroke="rgba(255,255,255,0.1)"
      strokeWidth="0.5"
      initial={{ scale: 0, opacity: 0 }}
      animate={{
        scale: isHovered ? 1.05 : 1,
        opacity: isHovered ? 0.9 : 0.6,
        filter: isHovered ? "brightness(1.2)" : "brightness(1)",
      }}
      transition={{
        type: "spring",
        damping: 15,
        stiffness: 300,
      }}
    />
  );
};

export const RadialMenu: React.FC<RadialMenuProps> = ({
  isOpen,
  onClose,
  isMobile = false,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isAnimating, setIsAnimating] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const router = useRouter();
  const { play } = useSound();
  const {
    setNavigationSource,
    storeScrollPosition,
    setShouldTriggerTransition,
    preventScrollReset,
  } = useNavigation();

  const outerRadius = isMobile ? 120 : 150;
  const innerRadius = isMobile ? 40 : 50;
  const centerX = outerRadius + 50;
  const centerY = outerRadius + 50;

  // Calculate slice angles
  const angleStep = (2 * Math.PI) / menuItems.length;
  const startAngle = -Math.PI / 2; // Start from top

  // Handle escape key
  useEffect(() => {
    const handleEscapeKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscapeKey);
    }

    return () => {
      document.removeEventListener("keydown", handleEscapeKey);
    };
  }, [isOpen, onClose]);

  // Handle mouse movement and cursor snapping
  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isOpen || isMobile) return;

      const rect = menuRef.current?.getBoundingClientRect();
      if (!rect) return;

      const centerXScreen = rect.left + rect.width / 2;
      const centerYScreen = rect.top + rect.height / 2;
      const mouseX = e.clientX - centerXScreen;
      const mouseY = e.clientY - centerYScreen;
      const distance = Math.sqrt(mouseX * mouseX + mouseY * mouseY);

      // Only snap if mouse is within the radial menu area
      if (distance > innerRadius && distance < outerRadius + 20) {
        let angle = Math.atan2(mouseY, mouseX);
        angle = (angle + Math.PI * 2) % (Math.PI * 2);

        // Adjust angle to match our start angle
        angle = (angle + Math.PI / 2) % (Math.PI * 2);

        const sliceIndex = Math.floor(angle / angleStep) % menuItems.length;
        const snapAngle = startAngle + (sliceIndex + 0.5) * angleStep;

        const snapRadius = (outerRadius + innerRadius) / 2;
        const snapX = Math.cos(snapAngle) * snapRadius;
        const snapY = Math.sin(snapAngle) * snapRadius;

        setMousePosition({ x: snapX, y: snapY });
        setHoveredIndex(sliceIndex);
      } else if (distance <= innerRadius) {
        setHoveredIndex(null);
      }
    },
    [isOpen, isMobile, outerRadius, innerRadius, angleStep, startAngle]
  );

  useEffect(() => {
    if (!isMobile && isOpen) {
      document.addEventListener("mousemove", handleMouseMove);
      return () => document.removeEventListener("mousemove", handleMouseMove);
    }
  }, [handleMouseMove, isMobile, isOpen]);

  const handleSliceClick = (item: any, index: number) => {
    // Play button click sound
    play("button-click");

    // For navigation items, don't store scroll position or trigger transitions
    setNavigationSource("route-change");
    setShouldTriggerTransition(true);

    // Close the modal first
    onClose();

    // Small delay to let modal close animation complete
    setTimeout(() => {
      if (item.external) {
        window.open(item.href, "_blank");
      } else {
        router.push(item.href);
      }
    }, 100);
  };

  const handleHomeClick = () => {
    // Play button click sound
    play("button-click");

    // For home navigation, don't store scroll position or trigger transitions
    setNavigationSource("route-change");
    setShouldTriggerTransition(true);

    // Close the modal first
    onClose();

    // Small delay to let modal close animation complete
    setTimeout(() => {
      router.push("/");
    }, 100);
  };

  // Handle animation state and sound effects
  useEffect(() => {
    if (isOpen) {
      // Play modal open sound
      play("modal-open");
      setIsAnimating(true);

      // Don't lock body scroll - let the page remain scrollable
      // document.body.style.overflow = "hidden";

      const timer = setTimeout(() => setIsAnimating(false), 600);
      return () => clearTimeout(timer);
    } else {
      // Play modal close sound when closing
      play("modal-close");

      // Don't need to restore scroll since we're not locking it
      // document.body.style.overflow = "";
    }
  }, [isOpen, play]);

  const modalContent = (
    <AnimatePresence mode="wait">
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-[200] flex items-center justify-center"
          onClick={onClose}
        >
          {/* Simple backdrop without gradient patterns */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/40"
          />

          {/* Radial Menu - Centered */}
          <motion.div
            ref={menuRef}
            initial={{ opacity: 0, scale: 0.3 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.3 }}
            transition={{
              type: "spring",
              damping: 25,
              stiffness: 200,
              duration: 0.6,
            }}
            className="relative"
            style={{
              width: (outerRadius + 50) * 2,
              height: (outerRadius + 50) * 2,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* SVG for circular slices */}
            <svg
              width={(outerRadius + 50) * 2}
              height={(outerRadius + 50) * 2}
              className="absolute inset-0"
            >
              <defs>
                {menuItems.map((item, index) => (
                  <linearGradient
                    key={index}
                    id={`gradient-${item.color}`}
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop
                      offset="0%"
                      stopColor={item.color.split(" ")[1]}
                      stopOpacity="0.6"
                    />
                    <stop
                      offset="100%"
                      stopColor={item.color.split(" ")[3]}
                      stopOpacity="0.6"
                    />
                  </linearGradient>
                ))}
                {/* Add glow filter */}
                <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                  <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {menuItems.map((item, index) => {
                const sliceStartAngle = startAngle + index * angleStep;
                const sliceEndAngle = startAngle + (index + 1) * angleStep;
                const isHovered = hoveredIndex === index;

                return (
                  <g key={index}>
                    <CircleSlice
                      centerX={centerX}
                      centerY={centerY}
                      radius={outerRadius}
                      innerRadius={innerRadius}
                      startAngle={sliceStartAngle}
                      endAngle={sliceEndAngle}
                      color={item.color}
                      isHovered={isHovered}
                    />
                    {/* Invisible clickable area */}
                    <path
                      d={[
                        `M ${
                          centerX + innerRadius * Math.cos(sliceStartAngle)
                        } ${centerY + innerRadius * Math.sin(sliceStartAngle)}`,
                        `L ${
                          centerX + outerRadius * Math.cos(sliceStartAngle)
                        } ${centerY + outerRadius * Math.sin(sliceStartAngle)}`,
                        `A ${outerRadius} ${outerRadius} 0 ${
                          angleStep > Math.PI ? 1 : 0
                        } 1 ${
                          centerX + outerRadius * Math.cos(sliceEndAngle)
                        } ${centerY + outerRadius * Math.sin(sliceEndAngle)}`,
                        `L ${centerX + innerRadius * Math.cos(sliceEndAngle)} ${
                          centerY + innerRadius * Math.sin(sliceEndAngle)
                        }`,
                        `A ${innerRadius} ${innerRadius} 0 ${
                          angleStep > Math.PI ? 1 : 0
                        } 0 ${
                          centerX + innerRadius * Math.cos(sliceStartAngle)
                        } ${centerY + innerRadius * Math.sin(sliceStartAngle)}`,
                        "Z",
                      ].join(" ")}
                      fill="transparent"
                      className="cursor-pointer"
                      onClick={() => handleSliceClick(item, index)}
                      onMouseEnter={() => {
                        if (isMobile) {
                          setHoveredIndex(index);
                        } else {
                          // Play hover sound for desktop and set hovered index
                          setHoveredIndex(index);
                          play("button-click");
                        }
                      }}
                      onMouseLeave={() => setHoveredIndex(null)}
                    />
                  </g>
                );
              })}
            </svg>

            {/* Icons and text positioned on each slice */}
            {menuItems.map((item, index) => {
              const angle = startAngle + (index + 0.5) * angleStep;
              const iconRadius = (outerRadius + innerRadius) / 2;
              const x = centerX + iconRadius * Math.cos(angle);
              const y = centerY + iconRadius * Math.sin(angle);
              const isHovered = hoveredIndex === index;

              return (
                <motion.div
                  key={`icon-${index}`}
                  className="absolute pointer-events-none"
                  style={{
                    left: x - 30,
                    top: y - 30,
                    width: 60,
                    height: 60,
                  }}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{
                    scale: isHovered ? 1.2 : 1,
                    opacity: 1,
                  }}
                  transition={{
                    delay: index * 0.1 + 0.3,
                    type: "spring",
                    damping: 15,
                    stiffness: 300,
                  }}
                >
                  <div className="flex flex-col items-center justify-center h-full text-white drop-shadow-lg">
                    <div className="mb-1 relative">
                      {item.icon}
                      {item.badge && (
                        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-center">
                      {item.title}
                    </span>
                  </div>
                </motion.div>
              );
            })}

            {/* Center Circle - Fixed positioning */}
            <motion.div
              className="absolute"
              style={{
                top: centerY - (innerRadius === 40 ? 32 : 40),
                left: centerX - (innerRadius === 40 ? 32 : 40),
                width: innerRadius === 40 ? 64 : 80,
                height: innerRadius === 40 ? 64 : 80,
              }}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{
                delay: 0.4,
                type: "spring",
                damping: 20,
                stiffness: 300,
              }}
            >
              <div
                className={`w-full h-full rounded-full ${
                  theme === "light"
                    ? "bg-white/90 border-2 border-gray-300"
                    : "bg-gray-800/90 border-2 border-gray-600"
                } backdrop-blur-md flex flex-col items-center justify-center cursor-pointer hover:scale-110 transition-transform shadow-xl`}
                onClick={handleHomeClick}
              >
                <Home
                  size={isMobile ? 20 : 24}
                  className={theme === "light" ? "text-gray-700" : "text-white"}
                />
                <p className="text-[8px] max-w-[50px] font-extralight text-center xs:visible:none">
                  or press{" "}
                  <span className="font-extrabold text-red-600">Esc</span> key
                  on dekstop
                </p>
              </div>
            </motion.div>

            {/* Cursor Indicator (Desktop Only) */}
            {!isMobile && hoveredIndex !== null && (
              <motion.div
                className="absolute pointer-events-none z-20"
                style={{
                  left: centerX + mousePosition.x - 8,
                  top: centerY + mousePosition.y - 8,
                }}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", damping: 15, stiffness: 400 }}
              >
                <div className="relative">
                  <div className="w-4 h-4 bg-cyan-400 rounded-full animate-pulse shadow-lg shadow-cyan-400/50" />
                  <div className="absolute inset-0 w-4 h-4 bg-cyan-400 rounded-full animate-ping opacity-75" />
                </div>
              </motion.div>
            )}

            {/* Enhanced Sci-Fi Description Tooltip - Positioned closer to slice */}
            {hoveredIndex !== null && (
              <motion.div
                className="absolute z-30"
                style={{
                  // Position tooltip closer to the hovered slice
                  left: centerX + mousePosition.x * 1.8 - 80,
                  top: centerY + mousePosition.y * 1.8 - 50,
                }}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ type: "spring", damping: 20, stiffness: 300 }}
              >
                <div className="relative">
                  {/* Animated border container - removed backdrop-blur */}
                  <div className="relative overflow-hidden rounded-lg bg-slate-800/95 border border-cyan-500/30 shadow-2xl shadow-cyan-500/20">
                    {/* Animated border glow */}
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-cyan-400/20 to-transparent animate-pulse rounded-lg" />

                    {/* Corner accents */}
                    <div className="absolute top-0 left-0 w-3 h-3 border-l-2 border-t-2 border-cyan-400" />
                    <div className="absolute top-0 right-0 w-3 h-3 border-r-2 border-t-2 border-cyan-400" />
                    <div className="absolute bottom-0 left-0 w-3 h-3 border-l-2 border-b-2 border-cyan-400" />
                    <div className="absolute bottom-0 right-0 w-3 h-3 border-r-2 border-b-2 border-cyan-400" />

                    {/* Content */}
                    <div className="relative px-4 py-3">
                      {/* Header with title */}
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-1 h-1 bg-cyan-400 rounded-full animate-pulse" />
                        <span className="text-cyan-400 text-xs font-mono uppercase tracking-wider">
                          {menuItems[hoveredIndex].title}
                        </span>
                        <div className="flex-1 h-px bg-gradient-to-r from-cyan-400/50 to-transparent" />
                      </div>

                      {/* Description */}
                      <p className="text-gray-100 text-sm font-medium tracking-wide">
                        {menuItems[hoveredIndex].description}
                      </p>

                      {/* Bottom accent line */}
                      <div className="mt-2 flex items-center gap-1">
                        <div className="w-2 h-px bg-cyan-400" />
                        <div className="w-1 h-px bg-cyan-400/50" />
                        <div className="w-1 h-px bg-cyan-400/25" />
                      </div>
                    </div>

                    {/* Scanning line animation */}
                    <motion.div
                      className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent"
                      animate={{ x: ["-100%", "100%"] }}
                      transition={{
                        repeat: Infinity,
                        duration: 2,
                        ease: "linear",
                        repeatDelay: 1,
                      }}
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return typeof window !== "undefined"
    ? createPortal(modalContent, document.body)
    : null;
};
