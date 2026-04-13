"use client";
import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Code,
  Mail,
  BookOpen,
  Construction,
  ThumbsUp,
  Home,
  MailOpenIcon,
} from "lucide-react";
import { useTheme } from "@/context/ThemeProvider";
import { useSound } from "@/hooks/useSound";
import { useNavigation } from "@/context/NavigationProvider";
import { cn } from "@/lib/utils";

const menuItems = [
  {
    title: "Certificates",
    href: "/certificates",
    icon: <MailOpenIcon size={22} />,
    description: "Certifications & Achievements",
  },
  {
    title: "Projects",
    href: "/projects",
    icon: <Code size={22} />,
    description: "Latest Work & Creations",
  },
  {
    title: "Contact",
    href: "/#contact",
    icon: <Mail size={22} />,
    description: "Get In Touch",
    badge: <ThumbsUp size={10} />,
  },
  {
    title: "Blog",
    href: "https://blog.kirbycope.com/",
    icon: <BookOpen size={22} />,
    description: "Thoughts & Everything",
    badge: <Construction size={10} />,
    external: true,
  },
];

interface RadialMenuProps {
  isOpen: boolean;
  onClose: () => void;
  isMobile?: boolean;
}

function CircleSlice({
  centerX,
  centerY,
  radius,
  innerRadius,
  startAngle,
  endAngle,
  isHovered,
  isDark,
}: {
  centerX: number;
  centerY: number;
  radius: number;
  innerRadius: number;
  startAngle: number;
  endAngle: number;
  isHovered: boolean;
  isDark: boolean;
}) {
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

  // Styling maps based on theme to get that premium cinematic glass feel
  const fillAlpha = isHovered ? (isDark ? "0.15" : "0.5") : (isDark ? "0.05" : "0.2");
  const strokeColor = isDark 
    ? (isHovered ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.05)")
    : (isHovered ? "rgba(0,0,0,0.15)" : "rgba(0,0,0,0.05)");
    
  return (
    <motion.path
      d={pathData}
      fill={`translateZ(0)`} // Force GPU acceleration visually
      style={{
        fill: isDark ? `rgba(255,255,255,${fillAlpha})` : `rgba(255,255,255,${fillAlpha})`,
      }}
      stroke={strokeColor}
      strokeWidth={isHovered ? "1.5" : "1"}
      initial={{ scale: 0, opacity: 0 }}
      animate={{
        scale: isHovered ? 1.02 : 1,
        opacity: 1,
      }}
      transition={{
        type: "spring",
        damping: 20,
        stiffness: 300,
      }}
    />
  );
};

export function RadialMenu({
  isOpen,
  onClose,
  isMobile = false,
}: RadialMenuProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isAnimating, setIsAnimating] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const router = useRouter();
  const { play } = useSound();
  const { setNavigationSource, setShouldTriggerTransition } = useNavigation();

  const isDark = theme === "dark";
  const outerRadius = isMobile ? 120 : 220;
  const innerRadius = isMobile ? 45 : 75;
  const centerX = outerRadius + 50;
  const centerY = outerRadius + 50;

  const angleStep = (2 * Math.PI) / menuItems.length;
  // Rotate slightly to make it beautifully symmetrical (diamond alignment instead of square)
  const startAngle = -Math.PI / 2 - Math.PI / 4; 

  useEffect(() => {
    const handleEscapeKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    if (isOpen) document.addEventListener("keydown", handleEscapeKey);
    return () => document.removeEventListener("keydown", handleEscapeKey);
  }, [isOpen, onClose]);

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

      // Snap logic
      if (distance > innerRadius && distance < outerRadius + 20) {
        let angle = Math.atan2(mouseY, mouseX);
        angle = (angle - startAngle + Math.PI * 2) % (Math.PI * 2);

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
    play("button-click");
    setNavigationSource("route-change");
    setShouldTriggerTransition(true);
    onClose();
    setTimeout(() => {
      if (item.external) {
        window.open(item.href, "_blank");
      } else {
        router.push(item.href);
      }
    }, 150);
  };

  const handleHomeClick = () => {
    play("button-click");
    setNavigationSource("route-change");
    setShouldTriggerTransition(true);
    onClose();
    setTimeout(() => {
      router.push("/");
    }, 150);
  };

  useEffect(() => {
    if (isOpen) {
      play("modal-open");
      setIsAnimating(true);
      const timer = setTimeout(() => setIsAnimating(false), 600);
      return () => clearTimeout(timer);
    } else {
      play("modal-close");
    }
  }, [isOpen, play]);

  const modalContent = (
    <AnimatePresence mode="wait">
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-0"
          onClick={onClose}
        >
          {/* Subtle cinematic blur backdrop */}
          <motion.div
            initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
            animate={{ opacity: 1, backdropFilter: "blur(12px)" }}
            exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
            transition={{ duration: 0.5 }}
            className={cn(
              "absolute inset-0 transition-colors",
              isDark ? "bg-black/60" : "bg-white/40"
            )}
          />

          <motion.div
            ref={menuRef}
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 10 }}
            transition={{
              type: "spring",
              damping: 25,
              stiffness: 250,
              duration: 0.5,
            }}
            className="relative flex flex-col items-center justify-center"
            style={{
              width: (outerRadius + 50) * 2,
              height: (outerRadius + 50) * 2,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Minimal SVG Layout */}
            <svg
              width={(outerRadius + 50) * 2}
              height={(outerRadius + 50) * 2}
              className="absolute inset-0 pointer-events-none drop-shadow-2xl"
            >
              <defs>
                <filter id="premium-glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="8" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              {menuItems.map((item, index) => {
                const sliceStartAngle = startAngle + index * angleStep;
                const sliceEndAngle = startAngle + (index + 1) * angleStep;
                const isHovered = hoveredIndex === index;

                return (
                  <g key={`slice-${index}`} className="pointer-events-auto">
                    <CircleSlice
                      centerX={centerX}
                      centerY={centerY}
                      radius={outerRadius}
                      innerRadius={innerRadius}
                      startAngle={sliceStartAngle}
                      endAngle={sliceEndAngle}
                      isHovered={isHovered}
                      isDark={isDark}
                    />
                    <path
                      d={[
                        `M ${centerX + innerRadius * Math.cos(sliceStartAngle)} ${centerY + innerRadius * Math.sin(sliceStartAngle)}`,
                        `L ${centerX + outerRadius * Math.cos(sliceStartAngle)} ${centerY + outerRadius * Math.sin(sliceStartAngle)}`,
                        `A ${outerRadius} ${outerRadius} 0 ${angleStep > Math.PI ? 1 : 0} 1 ${centerX + outerRadius * Math.cos(sliceEndAngle)} ${centerY + outerRadius * Math.sin(sliceEndAngle)}`,
                        `L ${centerX + innerRadius * Math.cos(sliceEndAngle)} ${centerY + innerRadius * Math.sin(sliceEndAngle)}`,
                        `A ${innerRadius} ${innerRadius} 0 ${angleStep > Math.PI ? 1 : 0} 0 ${centerX + innerRadius * Math.cos(sliceStartAngle)} ${centerY + innerRadius * Math.sin(sliceStartAngle)}`,
                        "Z"
                      ].join(" ")}
                      fill="transparent"
                      className="cursor-pointer"
                      onClick={() => handleSliceClick(item, index)}
                      onMouseEnter={() => {
                        setHoveredIndex(index);
                        if (!isMobile) play("button-click");
                      }}
                      onMouseLeave={() => setHoveredIndex(null)}
                    />
                  </g>
                );
              })}
            </svg>

            {/* Menu Items (Icons & Text) */}
            {menuItems.map((item, index) => {
              const angle = startAngle + (index + 0.5) * angleStep;
              const iconRadius = (outerRadius + innerRadius) / 2;
              const x = centerX + iconRadius * Math.cos(angle);
              const y = centerY + iconRadius * Math.sin(angle);
              const isHovered = hoveredIndex === index;

              return (
                <motion.div
                  key={`content-${index}`}
                  className="absolute pointer-events-none flex flex-col items-center justify-center"
                  style={{ left: x, top: y, x: "-50%", y: "-50%" }}
                  initial={{ scale: 0, opacity: 0, x: "-50%", y: "-50%" }}
                  animate={{
                    scale: isHovered ? 1.15 : 1,
                    opacity: 1,
                    x: "-50%",
                    y: isHovered ? "calc(-50% - 4px)" : "-50%",
                  }}
                  transition={{
                    delay: index * 0.05 + 0.1,
                    type: "spring",
                    damping: 20,
                    stiffness: 300,
                  }}
                >
                  <div className={cn(
                    "relative transition-colors duration-300",
                    isHovered ? (isDark ? "text-white" : "text-black") : (isDark ? "text-white/60" : "text-black/60")
                  )}>
                    {item.icon}
                    {item.badge && (
                      <span className="absolute -top-1.5 -right-2 bg-emerald-500 text-white rounded-full w-3.5 h-3.5 flex items-center justify-center shadow-lg transform rotate-12">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span className={cn(
                    "mt-2 text-[11px] font-instrument-sans font-semibold tracking-wider uppercase transition-colors duration-300",
                    isHovered ? (isDark ? "text-white" : "text-black") : (isDark ? "text-white/40" : "text-black/40")
                  )}>
                    {item.title}
                  </span>
                </motion.div>
              );
            })}

            {/* Center Home Orb */}
            <motion.div
              className="absolute"
              style={{ top: "50%", left: "50%", x: "-50%", y: "-50%" }}
              initial={{ scale: 0, rotate: -180, x: "-50%", y: "-50%" }}
              animate={{ scale: 1, rotate: 0, x: "-50%", y: "-50%" }}
              transition={{
                delay: 0.2,
                type: "spring",
                damping: 25,
                stiffness: 250,
              }}
            >
              <div
                className={cn(
                  "rounded-full flex flex-col items-center justify-center cursor-pointer transition-all duration-300 shadow-2xl backdrop-blur-xl",
                  "hover:scale-[1.15] active:scale-95 group",
                  isMobile ? "w-20 h-20" : "w-24 h-24",
                  isDark 
                    ? "bg-zinc-900/80 border-[0.5px] border-white/10 hover:bg-zinc-800/90 hover:border-white/20 hover:shadow-[0_0_30px_rgba(255,255,255,0.1)]" 
                    : "bg-white/80 border-[0.5px] border-black/5 hover:bg-white hover:border-black/10 hover:shadow-[0_0_30px_rgba(0,0,0,0.05)]"
                )}
                onClick={handleHomeClick}
              >
                <div className="relative">
                  <Home
                    size={isMobile ? 22 : 26}
                    strokeWidth={1.5}
                    className={cn(
                      "transition-colors duration-300",
                      isDark ? "text-white/80 group-hover:text-white" : "text-black/80 group-hover:text-black"
                    )}
                  />
                  <div className="absolute inset-0 bg-emerald-400 blur-xl opacity-0 group-hover:opacity-20 transition-opacity duration-300" />
                </div>
              </div>
            </motion.div>

            {/* Subtle Tracker Orb (Desktop Only) */}
            {!isMobile && hoveredIndex !== null && (
              <motion.div
                className="absolute pointer-events-none z-20"
                style={{
                  left: "50%",
                  top: "50%",
                  x: `calc(-50% + ${mousePosition.x}px)`,
                  y: `calc(-50% + ${mousePosition.y}px)`,
                }}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", damping: 20, stiffness: 400 }}
              >
                <div className={cn(
                  "w-3 h-3 rounded-full backdrop-blur-sm shadow-xl flex items-center justify-center",
                  isDark ? "bg-white/20 border border-white/30" : "bg-black/10 border border-black/20"
                )}>
                  <div className={cn("w-1 h-1 rounded-full", isDark ? "bg-white/90" : "bg-black/80")} />
                </div>
              </motion.div>
            )}

            {/* Floating Tooltip Card */}
            <AnimatePresence>
              {hoveredIndex !== null && (
                <motion.div
                  className="absolute z-30 pointer-events-none w-max"
                  style={{
                    left: "50%",
                    bottom: "-4rem",
                    x: "-50%"
                  }}
                  initial={{ opacity: 0, y: 10, scale: 0.95, x: "-50%" }}
                  animate={{ opacity: 1, y: 0, scale: 1, x: "-50%" }}
                  exit={{ opacity: 0, y: 10, scale: 0.95, x: "-50%" }}
                  transition={{ type: "spring", damping: 20, stiffness: 300 }}
                >
                  <div className={cn(
                    "px-6 py-4 rounded-2xl backdrop-blur-2xl border min-w-[220px] shadow-2xl relative overflow-hidden",
                    isDark 
                      ? "bg-zinc-900/60 border-white/10 shadow-black/50" 
                      : "bg-white/70 border-gray-200/50 shadow-gray-200/50"
                  )}>
                    {/* Subtle internal gradient splash */}
                    <div className={cn(
                      "absolute -top-10 -right-10 w-24 h-24 blur-[40px] rounded-full pointer-events-none",
                      isDark ? "bg-emerald-500/20" : "bg-emerald-400/20"
                    )} />
                    
                    <div className="relative z-10 flex flex-col items-center text-center gap-1">
                      <h4 className={cn(
                        "font-instrument-sans font-semibold tracking-wide flex items-center gap-2",
                        isDark ? "text-white" : "text-black"
                      )}>
                        <span className={cn(
                          "w-1.5 h-1.5 rounded-full animate-pulse",
                          isDark ? "bg-emerald-400" : "bg-emerald-500"
                        )} />
                        {menuItems[hoveredIndex].title}
                      </h4>
                      <p className={cn(
                        "text-xs font-medium tracking-wide",
                        isDark ? "text-zinc-400" : "text-gray-500"
                      )}>
                        {menuItems[hoveredIndex].description}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return typeof window !== "undefined"
    ? createPortal(modalContent, document.body)
    : null;
};
