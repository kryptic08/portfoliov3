"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useSpring,
  useMotionValueEvent,
} from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { ThemeToggle } from "./theme-toggle";
import { useTheme } from "@/context/ThemeProvider";
import { HamburgerMenu } from "./hamburger-menu";
import { MusicControls } from "./music-controls";
import { RolloverText } from "./EraMicro";
import { cn } from "@/lib/utils";

// Hardware Physics: Fast, tactile, snappy, mimicking a physical spring-loaded button
const mechanicalSpring = {
  type: "spring",
  stiffness: 600,
  damping: 25,
  mass: 1,
};
const slideSpring = { type: "spring", stiffness: 400, damping: 32, mass: 1 };

const NAV_LINKS = [
  { label: "Projects", href: "/projects" },
  { label: "Certificates", href: "/certificates" },
  { label: "Techstack", href: "/#tech" },
  { label: "Contact", href: "mailto:coding@kirbycope.com" },
];

// Reusable industrial Phillips head screw
const Screw = ({ className }: { className?: string }) => (
  <div
    className={cn(
      "absolute w-3 h-3 rounded-full bg-gradient-to-br from-zinc-400 to-zinc-600 shadow-[inset_0_1px_2px_rgba(255,255,255,0.6),0_1px_2px_rgba(0,0,0,0.5)] border border-zinc-700 flex items-center justify-center pointer-events-none z-10",
      className,
    )}
  >
    <div className="w-1.5 h-[1px] bg-zinc-800 rotate-45 shadow-[inset_0_1px_0_rgba(0,0,0,0.8)]" />
    <div className="w-1.5 h-[1px] bg-zinc-800 -rotate-45 absolute shadow-[inset_0_1px_0_rgba(0,0,0,0.8)]" />
  </div>
);

export function MenuItem({
  setActive,
  active,
  item,
  children,
  href,
  target,
}: {
  setActive: (item: string | null) => void;
  active: string | null;
  item: string;
  children?: React.ReactNode;
  href: string;
  target?: string;
}) {
  const { theme } = useTheme();
  const isOpen = active === item;

  return (
    <div
      onMouseEnter={() => children && setActive(item)}
      onMouseLeave={() => children && setActive(null)}
      className="relative"
    >
      <Link href={href} target={target} onClick={() => setActive(null)}>
        <motion.div
          whileTap={{ y: 2 }} // Physical compression
          className="relative z-10 flex items-center px-4 py-2 cursor-pointer transition-colors duration-200"
        >
          <span
            className={cn(
              "text-[10px] md:text-[11px] font-mono font-bold tracking-[0.15em] uppercase whitespace-nowrap transition-colors duration-200",
              isOpen
                ? theme === "light"
                  ? "text-[#FF5E00]"
                  : "text-[#FF5E00]"
                : theme === "light"
                  ? "text-neutral-500 hover:text-black"
                  : "text-neutral-400 hover:text-white",
            )}
          >
            {item}
          </span>
        </motion.div>
      </Link>

      {/* Physical Hardware "Expansion Module" Popover */}
      {children && (
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.98 }}
              transition={mechanicalSpring}
              className="absolute top-[calc(100%+20px)] left-1/2 transform -translate-x-1/2 pointer-events-auto z-50"
            >
              {/* Mechanical bridge connecting module to chassis */}
              <div className="absolute -top-5 left-1/2 -translate-x-1/2 w-12 h-6 bg-zinc-800 border-x-2 border-black shadow-[inset_0_2px_10px_rgba(0,0,0,0.8)] -z-10 flex justify-center space-x-1 px-1">
                <div className="w-1 h-full bg-zinc-600 shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)]" />
                <div className="w-1 h-full bg-zinc-600 shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)]" />
                <div className="w-1 h-full bg-zinc-600 shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)]" />
              </div>

              {/* Solid Extruded Panel (Cartridge) */}
              <div
                className={cn(
                  "relative overflow-hidden rounded-[16px] p-4 border-2 w-max min-w-[240px]",
                  theme === "light"
                    ? "bg-[#EAEAE8] border-white shadow-[0_30px_60px_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.8)]"
                    : "bg-[#1C1C1C] border-[#333] shadow-[0_30px_60px_rgba(0,0,0,0.8),inset_0_2px_4px_rgba(255,255,255,0.05)]",
                )}
              >
                <Screw className="top-2 left-2 w-2.5 h-2.5" />
                <Screw className="top-2 right-2 w-2.5 h-2.5" />
                <Screw className="bottom-2 left-2 w-2.5 h-2.5" />
                <Screw className="bottom-2 right-2 w-2.5 h-2.5" />

                <div className="relative z-10 flex flex-col gap-2 mt-2">
                  {children}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}

export function Menu({
  children,
  isScrolled,
}: {
  children: React.ReactNode;
  isScrolled: boolean;
}) {
  const { theme } = useTheme();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 400,
    damping: 40,
    restDelta: 0.001,
  });

  const navMaxWidth = isScrolled ? 720 : 900;
  const paddingY = isScrolled ? "py-1.5" : "py-2";

  return (
    <motion.div
      layout
      transition={slideSpring}
      style={{ maxWidth: navMaxWidth }}
      className={cn(
        "relative flex items-center justify-between w-full mx-auto px-3 sm:px-4 pointer-events-auto border-2 border-t-0 rounded-b-[24px] transition-all duration-300 h-[64px] sm:h-[80px]",
        paddingY,
        // The Hardware Chassis
        theme === "light"
          ? "bg-[#EAEAE8] border-white shadow-[0_20px_50px_rgba(0,0,0,0.2),inset_0_-4px_8px_rgba(0,0,0,0.05),inset_0_2px_4px_rgba(255,255,255,0.8)]"
          : "bg-[#1C1C1C] border-[#333] shadow-[0_20px_50px_rgba(0,0,0,0.8),inset_0_-4px_8px_rgba(0,0,0,0.4),inset_0_2px_4px_rgba(255,255,255,0.05)]",
      )}
    >
      <Screw className="bottom-3 left-4 hidden sm:flex" />
      <Screw className="bottom-3 right-4 hidden sm:flex" />

      {/* Segmented LED Indicator Strip (Top Edge) */}
      <div className="absolute top-0 left-[10%] right-[10%] h-[4px] bg-black shadow-[inset_0_1px_3px_rgba(0,0,0,1)] rounded-b-md overflow-hidden flex z-20">
        <motion.div
          className="h-full bg-[#00FF66] shadow-[0_0_10px_#00FF66]"
          style={{ scaleX, transformOrigin: "left" }}
        />
        {/* Grill overlay for segmented LCD feel */}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent_4px,rgba(0,0,0,0.9)_4px)] bg-[size:5px_100%] pointer-events-none" />
      </div>

      {/* Main Hardware Display Module (Logo Container) */}
      <Link
        href="/"
        className="relative z-10 flex items-center outline-none sm:ml-4 group"
      >
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.95, y: 2 }} // Physical depression
          transition={mechanicalSpring}
          className={cn(
            "relative flex items-center justify-center w-[40px] h-[40px] sm:w-[48px] sm:h-[48px] rounded-[10px] border-2",
            theme === "light"
              ? "bg-[#D4D4D0] border-[#F0F0EE] shadow-[0_4px_8px_rgba(0,0,0,0.1),inset_0_2px_4px_rgba(0,0,0,0.1)]"
              : "bg-[#111] border-[#2A2A2C] shadow-[0_4px_8px_rgba(0,0,0,0.5),inset_0_2px_4px_rgba(0,0,0,0.8)]",
          )}
        >
          {/* LCD Screen Internal Bezel */}
          <div
            className={cn(
              "absolute inset-1 rounded-sm flex items-center justify-center overflow-hidden",
              theme === "light"
                ? "bg-[#8b9a8b] shadow-[inset_0_2px_6px_rgba(0,0,0,0.4)]"
                : "bg-[#0A0A0A] shadow-[inset_0_2px_6px_rgba(0,0,0,1)]",
            )}
          >
            {/* Scanlines overlay */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.05)_1px,transparent_1px)] bg-[size:100%_2px] pointer-events-none z-10" />
            <Image
              src="/kirby-icon-logo.svg"
              alt="Logo"
              width={20}
              height={20}
              className={cn(
                "object-contain z-0 transition-opacity duration-300",
                theme === "light"
                  ? "opacity-90 grayscale brightness-50 sepia-[0.2]"
                  : "invert opacity-90 sepia-[1] hue-rotate-[70deg] saturate-[300%] brightness-[1.2]", // Make logo look green on dark mode LCD
              )}
              priority
            />
          </div>
        </motion.div>
      </Link>

      {/* Main Nav Links */}
      <nav
        className="era-hover-group hidden md:flex items-center gap-2 relative z-10"
        onMouseLeave={() => setHoveredIndex(null)}
      >
        {NAV_LINKS.map((link, i) => (
          <div
            key={link.label}
            className={cn(
              "era-hover-item relative",
              link.label === "Contact" && "is-active",
            )}
            onMouseEnter={() => setHoveredIndex(i)}
          >
            <AnimatePresence>
              {(hoveredIndex === i || (hoveredIndex === null && link.label === "Contact")) && (
                <motion.div
                  layoutId="nav-physical-slider"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={slideSpring}
                  className={cn(
                    "absolute inset-0 rounded-[8px] -z-10 border-2",
                    // Extruded plastic slider block (Teenage Engineering Orange)
                    theme === "light"
                      ? "bg-[#FF5E00] border-[#FF7D33] shadow-[0_4px_8px_rgba(255,94,0,0.3),inset_0_1px_1px_rgba(255,255,255,0.4)]"
                      : "bg-[#FF5E00] border-[#CC4B00] shadow-[0_4px_12px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(255,255,255,0.3)]",
                  )}
                />
              )}
            </AnimatePresence>
            <Link href={link.href} className="group block">
              <motion.div
                whileTap={{ y: 2 }} // Physical compression on tap
                className="px-4 py-2 transition-all duration-200"
              >
                <span
                  className={cn(
                    "text-[11px] font-mono tracking-[0.15em] uppercase whitespace-nowrap",
                    hoveredIndex === i || (hoveredIndex === null && link.label === "Contact")
                      ? theme === "dark"
                        ? "text-white font-extrabold"
                        : "text-neutral-900 font-extrabold"
                      : theme === "light"
                        ? "text-neutral-500 font-bold"
                        : "text-neutral-400 font-bold",
                  )}
                >
                  <RolloverText>{link.label}</RolloverText>
                </span>
              </motion.div>
            </Link>
          </div>
        ))}
      </nav>

      {/* Right Action Icons (Physical Keys) */}
      <div className="relative z-10 flex items-center gap-2 sm:gap-3 sm:pr-4">
        {/* Recessed separation groove */}
        <div
          className={cn(
            "h-8 w-[3px] mx-1 rounded-full shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)]",
            theme === "light" ? "bg-zinc-300" : "bg-black",
          )}
        />

        <div className="flex items-center gap-2">
          <motion.div
            whileHover={{ y: -1 }}
            whileTap={{ y: 2, scale: 0.95 }}
            transition={mechanicalSpring}
            className={cn(
              "flex items-center justify-center w-[36px] h-[36px] sm:w-[40px] sm:h-[40px] rounded-full cursor-pointer border",
              theme === "light"
                ? "bg-gradient-to-b from-[#F9F9F9] to-[#E0E0E0] border-[#FFF] shadow-[0_4px_6px_rgba(0,0,0,0.1),inset_0_1px_2px_rgba(255,255,255,1)] text-neutral-600 hover:text-black"
                : "bg-gradient-to-b from-[#3A3A3C] to-[#1C1C1E] border-[#444] shadow-[0_4px_6px_rgba(0,0,0,0.5),inset_0_1px_2px_rgba(255,255,255,0.1)] text-neutral-400 hover:text-white",
            )}
          >
            <MusicControls minimal className="bg-transparent" />
          </motion.div>

          <motion.div
            whileHover={{ y: -1 }}
            whileTap={{ y: 2, scale: 0.95 }}
            transition={mechanicalSpring}
            className={cn(
              "flex items-center justify-center w-[36px] h-[36px] sm:w-[40px] sm:h-[40px] rounded-full cursor-pointer border",
              theme === "light"
                ? "bg-gradient-to-b from-[#F9F9F9] to-[#E0E0E0] border-[#FFF] shadow-[0_4px_6px_rgba(0,0,0,0.1),inset_0_1px_2px_rgba(255,255,255,1)] text-neutral-600 hover:text-black"
                : "bg-gradient-to-b from-[#3A3A3C] to-[#1C1C1E] border-[#444] shadow-[0_4px_6px_rgba(0,0,0,0.5),inset_0_1px_2px_rgba(255,255,255,0.1)] text-neutral-400 hover:text-white",
            )}
          >
            <ThemeToggle minimal className="bg-transparent" />
          </motion.div>

          <motion.div
            whileHover={{ y: -1 }}
            whileTap={{ y: 2, scale: 0.95 }}
            transition={mechanicalSpring}
            className={cn(
              "flex items-center justify-center w-[36px] h-[36px] sm:w-[40px] sm:h-[40px] rounded-full cursor-pointer border",
              theme === "light"
                ? "bg-gradient-to-b from-[#F9F9F9] to-[#E0E0E0] border-[#FFF] shadow-[0_4px_6px_rgba(0,0,0,0.1),inset_0_1px_2px_rgba(255,255,255,1)] text-neutral-600 hover:text-black"
                : "bg-gradient-to-b from-[#3A3A3C] to-[#1C1C1E] border-[#444] shadow-[0_4px_6px_rgba(0,0,0,0.5),inset_0_1px_2px_rgba(255,255,255,0.1)] text-neutral-400 hover:text-white",
            )}
          >
            <div className="flex">{children}</div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}

export function NavbarMenuGlass({
  onMenuToggle,
  isVisible: forceVisible = true,
}: {
  onMenuToggle?: () => void;
  isVisible?: boolean;
}) {
  const { scrollY } = useScroll();
  const [isNavbarVisible, setIsNavbarVisible] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const lastYRef = useRef(0);

  useEffect(() => setIsClient(true), []);

  useMotionValueEvent(scrollY, "change", (latest) => {
    if (latest > 60) setIsScrolled(true);
    else setIsScrolled(false);

    const direction = latest - lastYRef.current;
    if (latest < 100) {
      setIsNavbarVisible(true);
    } else {
      if (direction > 10) setIsNavbarVisible(false);
      else if (direction < -15) setIsNavbarVisible(true);
    }

    lastYRef.current = latest;
  });

  if (!isClient) return null;

  return (
    <div className="fixed top-0 inset-x-0 z-[100] pointer-events-none flex justify-center">
      <AnimatePresence mode="wait">
        {isNavbarVisible && forceVisible && (
          <motion.div
            // Drops down like a heavy mechanical chassis rail
            initial={{ y: -120, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -120, opacity: 0 }}
            transition={slideSpring}
            className="w-full flex justify-center px-2 sm:px-4"
          >
            <Menu isScrolled={isScrolled}>
              <HamburgerMenu onToggle={onMenuToggle} />
            </Menu>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---------------------------------------------------------------------------------
// Physical "Module" Popover Content Styling (LCD / Rugged aesthetics)
// ---------------------------------------------------------------------------------

export function ProductItem({
  title,
  description,
  href,
  src,
}: {
  title: string;
  description: string;
  href: string;
  src: string;
}) {
  const { theme } = useTheme();
  return (
    <Link href={href} className="block group outline-none">
      <motion.div
        whileTap={{ y: 2, scale: 0.98 }} // Physical mechanical press
        className={cn(
          "flex items-start gap-4 p-3 rounded-[12px] border transition-all duration-200",
          theme === "light"
            ? "bg-[#F9F9F8] border-[#D4D4D0] shadow-[inset_0_1px_1px_rgba(255,255,255,1),0_2px_4px_rgba(0,0,0,0.05)] hover:bg-white hover:border-[#FF5E00] hover:shadow-[0_4px_10px_rgba(255,94,0,0.15)]"
            : "bg-[#111] border-[#2A2A2C] shadow-[inset_0_1px_1px_rgba(255,255,255,0.05),0_2px_4px_rgba(0,0,0,0.3)] hover:bg-[#1A1A1A] hover:border-[#FF5E00] hover:shadow-[0_4px_12px_rgba(255,94,0,0.2)]",
        )}
      >
        <div
          className={cn(
            "relative flex-shrink-0 w-12 h-12 rounded-[8px] overflow-hidden border-2",
            // The image container looks like a secondary mini-screen or module
            theme === "light"
              ? "border-[#EAEAE8] shadow-[inset_0_2px_4px_rgba(0,0,0,0.2)]"
              : "border-[#0A0A0A] shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)]",
          )}
        >
          <Image src={src} alt={title} fill className="object-cover" />
          {/* Subtle screen scanline overlay */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.1)_1px,transparent_1px)] bg-[size:100%_2px] pointer-events-none mix-blend-overlay" />
        </div>
        <div className="flex-1 min-w-0 flex flex-col justify-center h-12">
          <h3
            className={cn(
              "text-[11px] font-mono font-bold tracking-[0.1em] uppercase mb-1 truncate",
              theme === "light"
                ? "text-neutral-900 group-hover:text-[#FF5E00]"
                : "text-white group-hover:text-[#FF5E00]",
            )}
          >
            {title}
          </h3>
          <p
            className={cn(
              "text-[10px] font-mono uppercase tracking-wider line-clamp-1 opacity-70",
              theme === "light" ? "text-neutral-600" : "text-neutral-400",
            )}
          >
            {description}
          </p>
        </div>
      </motion.div>
    </Link>
  );
}

export function HoveredLink({
  children,
  ...rest
}: React.ComponentProps<typeof Link>) {
  const { theme } = useTheme();
  return (
    <Link {...rest} className="block group outline-none">
      <motion.div
        whileTap={{ y: 2 }}
        className={cn(
          "flex items-center justify-between px-4 py-3 rounded-[8px] border transition-all duration-200 relative overflow-hidden",
          theme === "light"
            ? "bg-[#F9F9F8] border-[#D4D4D0] shadow-[inset_0_1px_1px_rgba(255,255,255,1),0_2px_4px_rgba(0,0,0,0.05)] hover:bg-[#FF5E00] hover:border-[#CC4B00] hover:text-black"
            : "bg-[#111] border-[#2A2A2C] shadow-[inset_0_1px_1px_rgba(255,255,255,0.05),0_2px_4px_rgba(0,0,0,0.3)] hover:bg-[#FF5E00] hover:border-[#CC4B00] hover:text-black",
        )}
      >
        <span
          className={cn(
            "text-[11px] font-mono font-bold tracking-[0.15em] uppercase z-10 transition-colors",
            theme === "light"
              ? "text-neutral-700 group-hover:text-black"
              : "text-neutral-300 group-hover:text-black", // Black text on orange hover is very TE
          )}
        >
          <RolloverText>{children}</RolloverText>
        </span>
        <motion.svg
          className={cn(
            "w-4 h-4 transition-all duration-300 -translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 z-10 text-black",
          )}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={3}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </motion.svg>
      </motion.div>
    </Link>
  );
}
