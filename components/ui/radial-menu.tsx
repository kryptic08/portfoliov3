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
    icon: <MailOpenIcon size={20} />,
    description: "Certifications",
  },
  {
    title: "Projects",
    href: "/projects",
    icon: <Code size={20} />,
    description: "Latest Work",
  },
  {
    title: "Contact",
    href: "/#contact",
    icon: <Mail size={20} />,
    description: "Get In Touch",
    badge: true,
  },
  {
    title: "Blog",
    href: "https://blog.kirbycope.com/",
    icon: <BookOpen size={20} />,
    description: "Thoughts & Ideas",
    external: true,
  },
];

interface RadialMenuProps {
  isOpen: boolean;
  onClose: () => void;
  isMobile?: boolean;
}

// A distinct Phillips head screw component to reinforce the hardware feel
const Screw = ({ className }: { className?: string }) => (
  <div
    className={cn(
      "absolute w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-gradient-to-br from-zinc-400 to-zinc-600 shadow-[inset_0_1px_2px_rgba(255,255,255,0.6),0_1px_2px_rgba(0,0,0,0.5)] border border-zinc-700 flex items-center justify-center pointer-events-none z-10",
      className,
    )}
  >
    <div className="w-2.5 h-[1.5px] sm:w-3.5 sm:h-[2px] bg-zinc-800 rotate-45 shadow-[inset_0_1px_0_rgba(0,0,0,0.8)]" />
    <div className="w-2.5 h-[1.5px] sm:w-3.5 sm:h-[2px] bg-zinc-800 -rotate-45 absolute shadow-[inset_0_1px_0_rgba(0,0,0,0.8)]" />
  </div>
);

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
  // Add a slight padding to angles to create mechanical tolerances (gaps) between buttons
  const pad = 0.03;
  const sAngle = startAngle + pad;
  const eAngle = endAngle - pad;

  const x1 = centerX + innerRadius * Math.cos(sAngle);
  const y1 = centerY + innerRadius * Math.sin(sAngle);
  const x2 = centerX + radius * Math.cos(sAngle);
  const y2 = centerY + radius * Math.sin(sAngle);
  const x3 = centerX + radius * Math.cos(eAngle);
  const y3 = centerY + radius * Math.sin(eAngle);
  const x4 = centerX + innerRadius * Math.cos(eAngle);
  const y4 = centerY + innerRadius * Math.sin(eAngle);

  const largeArc = eAngle - sAngle > Math.PI ? 1 : 0;

  const pathData = [
    `M ${x1} ${y1}`,
    `L ${x2} ${y2}`,
    `A ${radius} ${radius} 0 ${largeArc} 1 ${x3} ${y3}`,
    `L ${x4} ${y4}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${x1} ${y1}`,
    "Z",
  ].join(" ");

  // Teenage Engineering distinct color palette
  const baseFill = isDark ? "#2A2A2A" : "#F0F0EE";
  const hoverFill = "#FF5E00"; // Signature TE Orange
  const strokeColor = isDark ? "#111111" : "#D4D4D0";

  return (
    <>
      {/* Base shadow layer to give thickness */}
      <path
        d={pathData}
        fill={isDark ? "#0A0A0A" : "#C4C4C0"}
        transform="translate(0, 4)"
      />
      {/* Main button cap */}
      <motion.path
        d={pathData}
        fill={isHovered ? hoverFill : baseFill}
        stroke={strokeColor}
        strokeWidth="2"
        initial={{ y: 0 }}
        animate={{
          y: isHovered ? 2 : 0, // Physically depresses on hover/press
        }}
        transition={{
          type: "spring",
          damping: 20,
          stiffness: 400,
        }}
      />
    </>
  );
}

export function RadialMenu({
  isOpen,
  onClose,
  isMobile = false,
}: RadialMenuProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [, setIsAnimating] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const router = useRouter();
  const { play } = useSound();
  const { setNavigationSource, setShouldTriggerTransition } = useNavigation();

  const isDark = theme === "dark";
  const [viewportWidth, setViewportWidth] = useState<number>(
    typeof window !== "undefined" ? window.innerWidth : 1200,
  );

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    if (typeof window !== "undefined") {
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }
  }, []);

  // Compute radii for the mechanical dial structure
  const outerRadius = isMobile
    ? Math.max(90, Math.min(130, Math.floor((viewportWidth - 80) / 2) - 10))
    : 160;
  const innerRadius = isMobile ? Math.floor(outerRadius * 0.45) : 75;

  const centerX = outerRadius;
  const centerY = outerRadius;

  const angleStep = (2 * Math.PI) / menuItems.length;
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

      // Adjust calculation since menuRef is the dial container
      const centerXScreen = rect.left + rect.width / 2;
      const centerYScreen = rect.top + rect.height / 2;
      const mouseX = e.clientX - centerXScreen;
      const mouseY = e.clientY - centerYScreen;
      const distance = Math.sqrt(mouseX * mouseX + mouseY * mouseY);

      if (distance > innerRadius && distance < outerRadius) {
        let angle = Math.atan2(mouseY, mouseX);
        angle = (angle - startAngle + Math.PI * 2) % (Math.PI * 2);
        const sliceIndex = Math.floor(angle / angleStep) % menuItems.length;
        setHoveredIndex(sliceIndex);
      } else if (distance <= innerRadius || distance >= outerRadius) {
        setHoveredIndex(null);
      }
    },
    [isOpen, isMobile, outerRadius, innerRadius, angleStep, startAngle],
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
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-[200] flex items-center justify-center p-4"
          onClick={onClose}
        >
          {/* Subtle dimming backdrop instead of heavy blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/40"
          />

          {/* Skeuomorphic Hardware Housing */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{
              type: "spring",
              damping: 25,
              stiffness: 350,
            }}
            className={cn(
              "relative flex flex-col items-center justify-center p-6 sm:p-10 rounded-[32px] sm:rounded-[40px] shadow-[0_30px_60px_rgba(0,0,0,0.6)] border-2",
              isDark
                ? "bg-[#1C1C1C] border-[#333] shadow-[inset_0_2px_4px_rgba(255,255,255,0.05),0_20px_50px_rgba(0,0,0,0.8)]"
                : "bg-[#EAEAE8] border-white shadow-[inset_0_2px_4px_rgba(255,255,255,0.8),0_20px_50px_rgba(0,0,0,0.3)]",
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <Screw className="top-4 left-4 sm:top-6 sm:left-6" />
            <Screw className="top-4 right-4 sm:top-6 sm:right-6" />
            <Screw className="bottom-4 left-4 sm:bottom-6 sm:left-6" />
            <Screw className="bottom-4 right-4 sm:bottom-6 sm:right-6" />

            {/* Hardware LCD Screen */}
            <div
              className={cn(
                "relative w-full max-w-[280px] sm:max-w-[320px] h-16 sm:h-20 border-[3px] rounded-md shadow-[inset_0_4px_10px_rgba(0,0,0,0.5),0_1px_0_rgba(255,255,255,0.2)] mb-8 flex flex-col items-center justify-center overflow-hidden z-10",
                isDark
                  ? "bg-[#0A0A0A] border-[#111]"
                  : "bg-[#8b9a8b] border-[#3a4035]",
              )}
            >
              {/* LCD Gloss/Glass Reflection */}
              <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />
              {/* LCD Scanlines */}
              <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.05)_1px,transparent_1px)] bg-[size:100%_3px] pointer-events-none opacity-50" />

              <div className="relative z-10 flex flex-col items-center justify-center w-full px-4">
                {hoveredIndex !== null ? (
                  <>
                    <span
                      className={cn(
                        "font-mono text-sm sm:text-base font-bold tracking-widest uppercase truncate w-full text-center",
                        isDark ? "text-[#00FF66]" : "text-[#2B3324]",
                      )}
                    >
                      {menuItems[hoveredIndex].title}
                    </span>
                    <span
                      className={cn(
                        "font-mono text-[10px] sm:text-xs tracking-widest uppercase truncate w-full text-center mt-1",
                        isDark ? "text-[#00FF66]/70" : "text-[#2B3324]/70",
                      )}
                    >
                      {menuItems[hoveredIndex].description}
                    </span>
                  </>
                ) : (
                  <span
                    className={cn(
                      "font-mono text-xs sm:text-sm font-bold tracking-widest uppercase animate-pulse",
                      isDark ? "text-[#00FF66]/50" : "text-[#2B3324]/50",
                    )}
                  >
                    Select Module
                  </span>
                )}
              </div>
            </div>

            {/* Radial Dial Area */}
            <div
              ref={menuRef}
              className="relative rounded-full shadow-[inset_0_5px_15px_rgba(0,0,0,0.2)] bg-black/5"
              style={{
                width: outerRadius * 2,
                height: outerRadius * 2,
              }}
            >
              <svg
                width={outerRadius * 2}
                height={outerRadius * 2}
                className="absolute inset-0 pointer-events-none"
              >
                {menuItems.map((item, index) => {
                  const sliceStartAngle = startAngle + index * angleStep;
                  const sliceEndAngle = startAngle + (index + 1) * angleStep;
                  const isHovered = hoveredIndex === index;

                  return (
                    <g key={`slice-${index}`}>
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
                      {/* Transparent overlay specifically for interaction capturing */}
                      <path
                        d={[
                          `M ${centerX + innerRadius * Math.cos(sliceStartAngle)} ${centerY + innerRadius * Math.sin(sliceStartAngle)}`,
                          `L ${centerX + outerRadius * Math.cos(sliceStartAngle)} ${centerY + outerRadius * Math.sin(sliceStartAngle)}`,
                          `A ${outerRadius} ${outerRadius} 0 ${angleStep > Math.PI ? 1 : 0} 1 ${centerX + outerRadius * Math.cos(sliceEndAngle)} ${centerY + outerRadius * Math.sin(sliceEndAngle)}`,
                          `L ${centerX + innerRadius * Math.cos(sliceEndAngle)} ${centerY + innerRadius * Math.sin(sliceEndAngle)}`,
                          `A ${innerRadius} ${innerRadius} 0 ${angleStep > Math.PI ? 1 : 0} 0 ${centerX + innerRadius * Math.cos(sliceStartAngle)} ${centerY + innerRadius * Math.sin(sliceStartAngle)}`,
                          "Z",
                        ].join(" ")}
                        fill="transparent"
                        className="cursor-pointer pointer-events-auto"
                        onClick={() => handleSliceClick(item, index)}
                        onPointerDown={() => setHoveredIndex(index)}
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

              {/* Menu Labels & Icons (Hardware Printed Style) */}
              {menuItems.map((item, index) => {
                const angle = startAngle + (index + 0.5) * angleStep;
                const iconRadius = (outerRadius + innerRadius) / 2;
                const x = centerX + iconRadius * Math.cos(angle);
                const y = centerY + iconRadius * Math.sin(angle);
                const isHovered = hoveredIndex === index;

                // Adjust label position downwards if button is depressed
                const yOffset = isHovered ? 2 : 0;

                return (
                  <motion.div
                    key={`content-${index}`}
                    className="absolute pointer-events-none flex flex-col items-center justify-center"
                    style={{
                      left: x,
                      top: y,
                      x: "-50%",
                      y: `calc(-50% + ${yOffset}px)`,
                    }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <div
                      className={cn(
                        "relative flex items-center justify-center transition-colors duration-200",
                        isHovered
                          ? "text-[#111]" // High contrast on bright orange
                          : isDark
                            ? "text-[#999]"
                            : "text-[#555]",
                      )}
                    >
                      {item.icon}
                      {item.badge && (
                        // Skeuomorphic Red LED status light
                        <span className="absolute -top-1 -right-2 w-2.5 h-2.5 rounded-full bg-[#FF1A1A] shadow-[0_0_6px_#FF1A1A,inset_0_1px_2px_rgba(255,255,255,0.4)] border border-[#800000]" />
                      )}
                    </div>
                    <span
                      className={cn(
                        "mt-1 sm:mt-2 text-[9px] sm:text-[11px] font-mono font-bold tracking-widest uppercase transition-colors duration-200",
                        isHovered
                          ? "text-[#111]"
                          : isDark
                            ? "text-[#777]"
                            : "text-[#666]",
                      )}
                    >
                      {item.title}
                    </span>
                  </motion.div>
                );
              })}

              {/* Central Metallic Knob (Home) */}
              <div
                className="absolute"
                style={{
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                }}
              >
                <motion.button
                  className={cn(
                    "rounded-full flex items-center justify-center cursor-pointer active:scale-95 transition-transform duration-150 z-50",
                    "shadow-[0_8px_16px_rgba(0,0,0,0.5),inset_0_2px_4px_rgba(255,255,255,0.5)]",
                  )}
                  style={{
                    width: innerRadius * 1.5,
                    height: innerRadius * 1.5,
                    background: isDark
                      ? "linear-gradient(135deg, #444 0%, #1a1a1a 100%)"
                      : "linear-gradient(135deg, #fff 0%, #c4c4c0 100%)",
                    border: isDark ? "2px solid #111" : "2px solid #999",
                  }}
                  onClick={handleHomeClick}
                  whileTap={{
                    boxShadow:
                      "0_2px_4px_rgba(0,0,0,0.5),inset_0_4px_8px_rgba(0,0,0,0.6)",
                  }}
                >
                  <div
                    className={cn(
                      "w-[70%] h-[70%] rounded-full shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] flex items-center justify-center",
                      isDark
                        ? "bg-gradient-to-br from-[#111] to-[#333]"
                        : "bg-gradient-to-br from-[#d4d4d0] to-[#f4f4f0]",
                    )}
                  >
                    <Home
                      size={isMobile ? 20 : 24}
                      strokeWidth={2}
                      className={cn(isDark ? "text-white/80" : "text-black/70")}
                    />
                  </div>
                </motion.button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return typeof window !== "undefined"
    ? createPortal(modalContent, document.body)
    : null;
}
