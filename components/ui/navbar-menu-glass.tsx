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
import { cn } from "@/lib/utils";

// Hardware Physics: Fast, tactile, snappy, mimicking a physical spring-loaded button
const mechanicalSpring = { type: "spring", stiffness: 500, damping: 30, mass: 1 };
const slideSpring = { type: "spring", stiffness: 400, damping: 32, mass: 1 };

const NAV_LINKS =[
  { label: "Home", href: "/" },
  { label: "Projects", href: "/projects" },
  { label: "Tech", href: "/#tech" },
  { label: "About", href: "/#about" },
];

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
          className={cn(
            "relative z-10 flex items-center px-4 py-2 rounded-xl cursor-pointer transition-colors duration-200",
            isOpen 
              ? (theme === "light" ? "text-black" : "text-white") 
              : (theme === "light" ? "text-neutral-500 hover:text-black" : "text-neutral-400 hover:text-white")
          )}
        >
          <span className="text-[13px] font-bold tracking-wide whitespace-nowrap">
            {item}
          </span>
        </motion.div>
      </Link>
      
      {/* Physical Hardware "Cartridge" Popover */}
      {children && (
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.98 }}
              transition={mechanicalSpring}
              className="absolute top-[calc(100%+16px)] left-1/2 transform -translate-x-1/2 pointer-events-auto z-50"
            >
              {/* Invisible bridge */}
              <div className="absolute -top-4 left-0 right-0 h-4 bg-transparent" />
              
              {/* Solid Extruded Panel */}
              <div className={cn(
                "relative overflow-hidden rounded-[20px] p-2.5",
                theme === "light"
                  // Light Mode: Matte white plastic card, hard shadow, inset highlight
                  ? "bg-[#F5F5F7] shadow-[0_20px_40px_-10px_rgba(0,0,0,0.15),0_4px_12px_rgba(0,0,0,0.05),inset_0_2px_0_rgba(255,255,255,1)] ring-1 ring-black/[0.05]"
                  // Dark Mode: Machined dark metal, deep shadow
                  : "bg-[#1C1C1E] shadow-[0_20px_40px_-10px_rgba(0,0,0,0.7),0_4px_12px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-white/[0.08]"
              )}>
                <div className="relative z-10 w-max min-w-[220px]">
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

export function Menu({ children, isScrolled }: { children: React.ReactNode, isScrolled: boolean }) {
  const { theme } = useTheme();
  const[hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 400, damping: 40, restDelta: 0.001 });

  const navMaxWidth = isScrolled ? 680 : 850;
  const paddingY = isScrolled ? "py-1.5" : "py-2";

  return (
    <motion.div 
      layout
      transition={slideSpring}
      style={{ maxWidth: navMaxWidth }}
      className={cn(
        "relative flex items-center justify-between w-full rounded-full transition-all duration-300 mx-auto px-2.5 pointer-events-auto",
        paddingY,
        // The Chassis: Looks like a recessed track carved into the page
        theme === "light" 
          ? "bg-[#E9E9EE] shadow-[inset_0_2px_4px_rgba(0,0,0,0.08),inset_0_-2px_4px_rgba(255,255,255,0.8),0_15px_30px_rgba(0,0,0,0.05)] ring-1 ring-black/[0.03]" 
          : "bg-[#141415] shadow-[inset_0_2px_6px_rgba(0,0,0,0.6),inset_0_-1px_2px_rgba(255,255,255,0.05),0_15px_30px_rgba(0,0,0,0.5)] ring-1 ring-white/[0.05]"
      )}
    >
      {/* Recessed physical groove for the LED indicator */}
      <div className={cn(
        "absolute bottom-0 left-8 right-8 h-[3px] rounded-t-md overflow-hidden pointer-events-none z-20 shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)]",
        theme === "light" ? "bg-black/10" : "bg-black/40"
      )}>
        {/* Actual LED Light Strip inside the groove */}
        <motion.div 
          className="w-full h-full origin-left bg-[#FF5500] shadow-[0_0_8px_#FF5500]"
          style={{ scaleX }}
        />
      </div>

      {/* Physical Hardware Logo Button */}
      <Link href="/" className="relative z-10 flex items-center pl-3 pr-5 outline-none">
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.96, y: 2 }} // Physical press down
          transition={mechanicalSpring}
          className={cn(
            "flex items-center justify-center w-[32px] h-[32px] rounded-full",
            theme === "light" 
              ? "bg-gradient-to-b from-[#FFFFFF] to-[#F2F2F5] shadow-[0_3px_6px_rgba(0,0,0,0.1),inset_0_1px_0_white] ring-1 ring-black/[0.04]" 
              : "bg-gradient-to-b from-[#2A2A2C] to-[#1C1C1E] shadow-[0_3px_6px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.1)] ring-1 ring-white/10"
          )}
        >
          <Image
            src="/kirby-icon-logo.svg"
            alt="Logo"
            width={18}
            height={18}
            className={cn(
              "object-contain",
              theme === "light" ? "opacity-90" : "invert opacity-90"
            )}
            priority
          />
        </motion.div>
      </Link>

      {/* Main Nav Links */}
      <nav 
        className="hidden md:flex items-center gap-1.5 relative z-10"
        onMouseLeave={() => setHoveredIndex(null)}
      >
        {NAV_LINKS.map((link, i) => (
          <div key={link.label} className="relative" onMouseEnter={() => setHoveredIndex(i)}>
            <AnimatePresence>
              {hoveredIndex === i && (
                <motion.div
                  layoutId="nav-physical-slider"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={slideSpring}
                  className={cn(
                    "absolute inset-0 rounded-full -z-10",
                    // The sliding block looks like an extruded plastic button sliding on the recessed track
                    theme === "light" 
                      ? "bg-gradient-to-b from-[#FFFFFF] to-[#F2F2F5] shadow-[0_4px_8px_rgba(0,0,0,0.08),0_2px_4px_rgba(0,0,0,0.04),inset_0_1px_0_white] ring-1 ring-black/[0.03]" 
                      : "bg-gradient-to-b from-[#2C2C2E] to-[#1C1C1E] shadow-[0_4px_8px_rgba(0,0,0,0.4),0_2px_4px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)] ring-1 ring-white/10"
                  )}
                />
              )}
            </AnimatePresence>
            <Link href={link.href}>
              <motion.div
                whileTap={{ y: 2 }} // Physical compression on tap
                className={cn(
                  "px-4 py-2 transition-all duration-200",
                  theme === "light" 
                    ? hoveredIndex === i ? "text-black" : "text-neutral-500"
                    : hoveredIndex === i ? "text-white" : "text-neutral-400"
                )}
              >
                <span className="text-[13px] font-bold tracking-wide whitespace-nowrap">
                  {link.label}
                </span>
              </motion.div>
            </Link>
          </div>
        ))}
      </nav>

      {/* Right Action Icons (Physical Keys) */}
      <div className="relative z-10 flex items-center gap-1.5 pl-4 pr-1">
        {/* Recessed separation groove */}
        <div className={cn("h-5 w-[2px] mx-1 rounded-full shadow-[inset_0_1px_2px_rgba(0,0,0,0.2)]", theme === "light" ? "bg-black/10" : "bg-black/50")} />
        
        <div className="flex items-center gap-1.5">
          <motion.div whileHover={{ y: -1 }} whileTap={{ y: 2, scale: 0.95 }} transition={mechanicalSpring}>
            <MusicControls minimal className={cn(
              "rounded-full p-2.5 transition-all",
              theme === "light" 
                ? "bg-gradient-to-b from-[#FFFFFF] to-[#F2F2F5] shadow-[0_3px_6px_rgba(0,0,0,0.08),inset_0_1px_0_white] ring-1 ring-black/[0.04] text-neutral-600 hover:text-black" 
                : "bg-gradient-to-b from-[#2A2A2C] to-[#1C1C1E] shadow-[0_3px_6px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.1)] ring-1 ring-white/10 text-neutral-400 hover:text-white"
            )} />
          </motion.div>
          <motion.div whileHover={{ y: -1 }} whileTap={{ y: 2, scale: 0.95 }} transition={mechanicalSpring}>
            <ThemeToggle minimal className={cn(
              "rounded-full p-2.5 transition-all",
              theme === "light" 
                ? "bg-gradient-to-b from-[#FFFFFF] to-[#F2F2F5] shadow-[0_3px_6px_rgba(0,0,0,0.08),inset_0_1px_0_white] ring-1 ring-black/[0.04] text-neutral-600 hover:text-black" 
                : "bg-gradient-to-b from-[#2A2A2C] to-[#1C1C1E] shadow-[0_3px_6px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.1)] ring-1 ring-white/10 text-neutral-400 hover:text-white"
            )} />
          </motion.div>
          <motion.div whileHover={{ y: -1 }} whileTap={{ y: 2, scale: 0.95 }} transition={mechanicalSpring}>
            {children}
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
  const[isNavbarVisible, setIsNavbarVisible] = useState(true);
  const[isScrolled, setIsScrolled] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const lastYRef = useRef(0);

  useEffect(() => setIsClient(true),[]);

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
    <div className="fixed top-6 inset-x-0 z-[100] pointer-events-none flex justify-center px-4">
      <AnimatePresence mode="wait">
        {isNavbarVisible && forceVisible && (
          <motion.div
            // Drops down like a heavy mechanical part
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -100, opacity: 0 }}
            transition={slideSpring}
            className="w-full flex justify-center"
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
// Physical "Module" Popover Content Styling 
// ---------------------------------------------------------------------------------

export function ProductItem({ title, description, href, src }: { title: string; description: string; href: string; src: string; }) {
  const { theme } = useTheme();
  return (
    <Link href={href} className="block group">
      <motion.div 
        whileTap={{ y: 2 }} // Physical press
        className={cn(
          "flex items-start gap-4 p-3 rounded-[16px] transition-all duration-200",
          // The hover state acts as a raised button
          theme === "light" 
            ? "hover:bg-[#FFFFFF] hover:shadow-[0_4px_12px_rgba(0,0,0,0.06),0_2px_4px_rgba(0,0,0,0.04),inset_0_1px_0_white] hover:ring-1 hover:ring-black/[0.04]" 
            : "hover:bg-[#2C2C2E] hover:shadow-[0_4px_12px_rgba(0,0,0,0.3),0_2px_4px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.05)] hover:ring-1 hover:ring-white/[0.08]"
        )}
      >
        <div className={cn(
          "relative flex-shrink-0 w-12 h-12 rounded-[12px] overflow-hidden",
          // The image container looks like a recessed screen
          theme === "light" 
            ? "shadow-[inset_0_2px_4px_rgba(0,0,0,0.1)] ring-1 ring-black/5" 
            : "shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)] ring-1 ring-black"
        )}>
          <Image src={src} alt={title} fill className="object-cover" />
        </div>
        <div className="flex-1 min-w-0 pt-0.5">
          <h3 className={cn("text-[14px] font-bold tracking-wide mb-0.5", theme === "light" ? "text-neutral-900" : "text-white")}>
            {title}
          </h3>
          <p className={cn("text-[13px] line-clamp-2 leading-relaxed font-medium", theme === "light" ? "text-neutral-500" : "text-neutral-400")}>
            {description}
          </p>
        </div>
      </motion.div>
    </Link>
  );
}

export function HoveredLink({ children, ...rest }: React.ComponentProps<typeof Link>) {
  const { theme } = useTheme();
  return (
    <Link {...rest} className="block group">
      <motion.div
        whileTap={{ y: 2 }}
        className={cn(
          "flex items-center justify-between px-4 py-3 rounded-[12px] text-[13.5px] font-bold tracking-wide transition-all duration-200",
          theme === "light" 
            ? "text-neutral-600 hover:text-black hover:bg-[#FFFFFF] hover:shadow-[0_4px_12px_rgba(0,0,0,0.06),0_2px_4px_rgba(0,0,0,0.04),inset_0_1px_0_white] hover:ring-1 hover:ring-black/[0.04]" 
            : "text-neutral-400 hover:text-white hover:bg-[#2C2C2E] hover:shadow-[0_4px_12px_rgba(0,0,0,0.3),0_2px_4px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.05)] hover:ring-1 hover:ring-white/[0.08]"
        )}
      >
        {children}
        <motion.svg 
          className={cn(
            "w-4 h-4 transition-transform duration-300 -translate-x-3 group-hover:translate-x-0",
            theme === "light" ? "text-black" : "text-white"
          )} 
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </motion.svg>
      </motion.div>
    </Link>
  );
}