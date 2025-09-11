"use client";
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import {
  User,
  Mail,
  Code,
  BookOpen,
  Construction,
  ThumbsUp,
} from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { useTheme } from "@/context/ThemeProvider";
import GlassSurface from "./glass-surface";
import { HamburgerMenu } from "./hamburger-menu";
import { MusicControls } from "./music-controls";

const transition = {
  type: "spring",
  mass: 0.5,
  damping: 11.5,
  stiffness: 100,
  restDelta: 0.001,
  restSpeed: 0.001,
};

export const MenuItem = ({
  setActive,
  active,
  item,
  children,
  icon,
  href,
  target,
  badge,
  badgeColor = "bg-yellow-500",
  badgeTooltip,
}: {
  setActive: (item: string) => void;
  active: string | null;
  item: string;
  children?: React.ReactNode;
  icon?: React.ReactNode;
  href: string;
  target?: string;
  badge?: React.ReactNode;
  badgeColor?: string;
  badgeTooltip?: string;
}) => {
  const { theme } = useTheme();

  return (
    <div onMouseEnter={() => children && setActive(item)} className="relative">
      <Link href={href} target={target}>
        <motion.div
          transition={{ duration: 0.3 }}
          className={`font-inter-tight cursor-pointer ${
            theme === "light" ? "text-gray-800" : "text-white"
          } hover:opacity-[0.9] flex items-center gap-2 px-2 sm:px-3 transition-colors duration-300`}
        >
          {icon && <span className="text-lg">{icon}</span>}
          <span className="text-sm sm:text-base font-medium">{item}</span>
          {badge && (
            <span
              className={`flex items-center justify-center w-5 h-5 rounded-full text-white text-xs font-semibold ${badgeColor}`}
              title={badgeTooltip}
            >
              {badge}
            </span>
          )}
        </motion.div>
      </Link>
      {active !== null && children && (
        <motion.div
          initial={{ opacity: 0, scale: 0.85, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={transition}
        >
          {active === item && (
            <div className="absolute bottom-[100%] left-1/2 transform -translate-x-1/2 mb-4">
              <GlassSurface
                width={200}
                height="auto"
                borderRadius={12}
                opacity={0.95}
                blur={8}
                className="overflow-hidden"
              >
                <motion.div layout className="w-max h-full p-3">
                  {children}
                </motion.div>
              </GlassSurface>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
};

export const Menu = ({
  setActive,
  children,
  title = "Portfolio",
}: {
  setActive: (item: string | null) => void;
  children: React.ReactNode;
  title?: string;
}) => {
  const { theme } = useTheme();

  return (
    <GlassSurface
      width="auto"
      height="auto"
      borderRadius={80}
      borderWidth={0.0103}
      opacity={90}
      blueOffset={5}
      redOffset={19}
      greenOffset={10}
      blur={10}
      displace={0.16}
      className="px-6 my-0.5 sm:my-1 sm:px-6"
    >
      <nav
        onMouseLeave={() => setActive(null)}
        className="flex items-left p-1 sm:p-4 gap-1 sm:gap-12 w-full justify-between"
      >
        <Link href="/" className="flex items-center space-x-2 sm:space-x-10">
          <div
            className={`relative flex items-center justify-center w-[45px] h-[45px] sm:w-[50px] sm:h-[50px] p-2 sm:p-3 bg-transparent rounded-full border ${
              theme === "light" ? "border-gray-400/50" : "border-white/50"
            } transition-colors duration-300`}
          >
            <Image
              src="/kirby-icon-logo.svg"
              alt="Kirby Logo"
              width={50}
              height={50}
              className={`w-full h-full ${
                theme === "light" ? "brightness-0" : "brightness-0 invert"
              } transition-colors duration-300`}
              priority
            />
          </div>
          <div className="flex items-center">
            <span
              className={`font-inter-tight ${
                theme === "light" ? "text-gray-800" : "text-white"
              } text-lg sm:text-xl font-semibold uppercase truncate transition-colors duration-300 hidden sm:inline-block`}
            >
              {title}
            </span>
          </div>
        </Link>
        <div className="flex items-center justify-end gap-3 sm:gap-4">
          {children}
          <div className="pointer-events-auto">
            <MusicControls />
          </div>
        </div>
      </nav>
    </GlassSurface>
  );
};

export const ProductItem = ({
  title,
  description,
  href,
  src,
}: {
  title: string;
  description: string;
  href: string;
  src: string;
}) => {
  const { theme } = useTheme();
  return (
    <Link
      href={href}
      className="group block p-4 sm:p-5 rounded-lg transition-all duration-300"
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 relative rounded-lg overflow-hidden">
          <Image
            src={src}
            alt={title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </div>
        <div className="flex-1 min-w-0">
          <h3
            className={`text-base sm:text-lg font-semibold mb-1 transition-colors duration-300 ${
              theme === "light" ? "text-gray-800" : "text-white"
            }`}
          >
            {title}
          </h3>
          <p
            className={`text-sm sm:text-base line-clamp-2 ${
              theme === "light" ? "text-gray-600" : "text-white/80"
            }`}
          >
            {description}
          </p>
        </div>
      </div>
    </Link>
  );
};

export const HoveredLink = ({ children, ...rest }: any) => {
  const { theme } = useTheme();
  return (
    <Link
      {...rest}
      className={`font-jetbrains-mono ${
        theme === "light"
          ? "text-gray-800 hover:text-gray-600"
          : "text-white hover:text-white/70"
      } transition-colors duration-300 text-sm`}
    >
      {children}
    </Link>
  );
};

export const NavbarMenuGlass = ({
  title = "Portfolio",
  alwaysExpanded = false,
  onMenuToggle,
  isVisible = true,
}: {
  title?: string;
  alwaysExpanded?: boolean;
  onMenuToggle?: () => void;
  isVisible?: boolean;
}) => {
  const [active, setActive] = React.useState<string | null>(null);
  const [isNavbarVisible, setIsNavbarVisible] = useState(true);
  const [isClient, setIsClient] = useState(false);

  // SSR safety
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Handle navbar scroll hide/show logic
  useEffect(() => {
    if (typeof window === "undefined" || !isClient) return;

    let timeoutId: NodeJS.Timeout;
    let lastY = 0;

    const handleScroll = () => {
      // Clear previous timeout
      if (timeoutId) clearTimeout(timeoutId);

      // Debounce the scroll handler
      timeoutId = setTimeout(() => {
        const currentScrollY = window.scrollY;

        // Simple navbar visibility logic
        if (currentScrollY < 50) {
          // Always show at top
          setIsNavbarVisible(true);
        } else {
          // Check scroll direction
          const scrollingDown = currentScrollY > lastY;
          const scrollingUp = currentScrollY < lastY;

          if (scrollingDown && currentScrollY > 100) {
            setIsNavbarVisible(false);
          } else if (scrollingUp) {
            setIsNavbarVisible(true);
          }
        }

        lastY = currentScrollY;
      }, 10);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [isClient]);

  return (
    <motion.div
      initial={{ y: 0, opacity: 1, scale: 1 }}
      animate={{
        y: isNavbarVisible && isVisible ? 0 : 20,
        opacity: isNavbarVisible && isVisible ? 1 : 0,
        scale: isNavbarVisible && isVisible ? 1 : 0.95,
      }}
      transition={{
        duration: isNavbarVisible && isVisible ? 0.4 : 0.2, // Faster hide, slower show
        ease:
          isNavbarVisible && isVisible
            ? [0.34, 1.56, 0.64, 1] // Bouncy entrance
            : [0.4, 0, 1, 1], // Sharp, quick exit
      }}
    >
      <Menu setActive={setActive} title={title}>
        <HamburgerMenu onToggle={onMenuToggle} />
      </Menu>
    </motion.div>
  );
};
