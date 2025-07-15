"use client";
import React from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import {
  User,
  Mail,
  Code,
  BookOpen,
  HardHatIcon,
  Construction,
  CircleArrowOutUpRight,
  CircleArrowDown,
  ThumbsUp,
} from "lucide-react";
import { JetBrains_Mono } from "next/font/google";
import { ThemeToggle } from "./theme-toggle";
import { useTheme } from "@/context/ThemeProvider";

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
});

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
  badgeColor = "bg-yellow-500", // default color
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
          className={`${jetbrains.className} cursor-pointer ${
            theme === "light" ? "text-gray-800" : "text-white"
          } hover:opacity-[0.9] flex items-center gap-2 xs:gap-3 sm:gap-3 px-1.5 xs:px-2 sm:px-3 transition-colors duration-300`}
        >
          <span className="inline-block relative">
            {icon}
            {badge && (
              <span
                className={`sm:hidden absolute -top-1 -right-1 ${badgeColor} text-white text-[3px] px-0.5 py-0.25 rounded-full font-bold flex items-center justify-center min-w-[8px] min-h-[8px] group`}
              >
                {badge}
                {badgeTooltip && (
                  <span
                    className={`absolute invisible group-hover:visible ${
                      theme === "light"
                        ? "bg-gray-200 text-gray-800"
                        : "bg-gray-900 text-white"
                    } text-[8px] py-1 px-2 rounded-md whitespace-nowrap top-5 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10`}
                  >
                    {badgeTooltip}
                  </span>
                )}
              </span>
            )}
          </span>
          <span className="hidden sm:inline-block relative">
            {item}
            {badge && (
              <span
                className={`absolute -top-1 -right-1 ${badgeColor} text-white text-[3px] px-1 py-0.5 rounded-full font-bold flex items-center justify-center min-w-[12px] min-h-[12px] group`}
              >
                {badge}
                {badgeTooltip && (
                  <span
                    className={`absolute invisible group-hover:visible ${
                      theme === "light"
                        ? "bg-gray-200 text-gray-800"
                        : "bg-gray-900 text-white"
                    } text-[8px] py-1 px-2 rounded-md whitespace-nowrap top-5 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10`}
                  >
                    {badgeTooltip}
                  </span>
                )}
              </span>
            )}
          </span>
        </motion.div>
      </Link>
      {active !== null && children && (
        <motion.div
          initial={{ opacity: 0, scale: 0.85, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={transition}
        >
          {active === item && (
            <div className="absolute top-[100%] left-1/2 transform -translate-x-1/2">
              <div className="h-[20px] w-full" /> {/* Invisible hover bridge */}
              <motion.div
                transition={transition}
                layoutId="active"
                className={`${jetbrains.className} ${
                  theme === "light"
                    ? "bg-gray-50/80 border-gray-200/30"
                    : "bg-gray-950/80 border-white/30"
                } backdrop-blur-[180px] rounded-2xl overflow-hidden border transition-colors duration-300`}
              >
                <motion.div layout className="w-max h-full p-4">
                  {children}
                </motion.div>
              </motion.div>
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
    <nav
      onMouseLeave={() => setActive(null)}
      className="flex items-center justify-between px-1.5 xs:px-3 sm:px-4 w-full"
    >
      <Link
        href="/"
        className="flex-shrink-0 flex items-center space-x-1.5 xs:space-x-2 sm:space-x-3"
      >
        <div
          className={`relative flex items-center justify-center w-[24px] h-[24px] xs:w-[28px] xs:h-[28px] sm:w-[34px] sm:h-[34px] p-1 xs:p-1.5 sm:p-2 bg-transparent rounded-md border ${
            theme === "light" ? "border-gray-800" : "border-white/50"
          } transition-colors duration-300`}
        >
          <Image
            src="/kirby-icon-logo.svg"
            alt="Kirby Logo"
            width={22}
            height={22}
            className={`w-full h-full ${
              theme === "light"
                ? "brightness-0 invert-0"
                : "brightness-0 invert"
            } transition-colors duration-300`}
            priority
          />
        </div>
        <div className="flex items-center">
          <span
            className={`${jetbrains.className} ${
              theme === "light" ? "text-gray-800" : "text-white"
            } text-sm xs:text-lg sm:text-2xl truncate transition-colors duration-300 hidden sm:inline-block`}
          >
            {title}
          </span>
        </div>
      </Link>

      <div className="flex items-center justify-end gap-2 xs:gap-3 sm:gap-5">
        {children}
        <ThemeToggle className="ml-2 xs:ml-3 sm:ml-4" />
      </div>
    </nav>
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
    <Link href={href} className="flex space-x-2">
      <Image
        src={src}
        width={140}
        height={70}
        alt={title}
        className="shrink-0 rounded-md shadow-2xl"
      />
      <div>
        <h4
          className={`text-xl font-bold mb-1 ${
            theme === "light" ? "text-gray-800" : "text-white"
          } transition-colors duration-300`}
        >
          {title}
        </h4>
        <p
          className={`${
            theme === "light" ? "text-gray-600" : "text-neutral-300"
          } text-sm max-w-[10rem] transition-colors duration-300`}
        >
          {description}
        </p>
      </div>
    </Link>
  );
};

export const HoveredLink = ({ children, ...rest }: any) => {
  const { theme } = useTheme();

  return (
    <Link
      {...rest}
      className={`${
        theme === "light"
          ? "text-gray-800 hover:text-gray-600"
          : "text-white hover:text-white/70"
      } transition-colors duration-300`}
    >
      {children}
    </Link>
  );
};

export const NavbarMenu = ({ title = "Portfolio" }: { title?: string }) => {
  // Add title prop
  const [active, setActive] = React.useState<string | null>(null);

  return (
    <Menu setActive={setActive} title={title}>
      <div className="flex items-center space-x-1 xs:space-x-2 sm:space-x-4">
        <MenuItem
          setActive={setActive}
          active={active}
          item="About"
          href="/#about"
          icon={<User size={18} />}
        >
          <div className="flex flex-col space-y-4 p-2">
            <HoveredLink href="/#about">My Background</HoveredLink>
            <HoveredLink href="/#tech">Skills</HoveredLink>
            <HoveredLink href="/#skills">Experience</HoveredLink>
          </div>
        </MenuItem>

        <MenuItem
          setActive={setActive}
          active={active}
          item="Projects"
          href="/#projects"
          icon={<Code size={18} />}
        >
          <div className="flex flex-col space-y-4 p-2 min-w-[200px]">
            <HoveredLink href="/projects">More Projects</HoveredLink>
          </div>
          <div className="flex flex-col space-y-4 p-2 min-w-[200px]">
            <HoveredLink href="/certificates">Certificates</HoveredLink>
          </div>
        </MenuItem>

        <MenuItem
          setActive={setActive}
          active={active}
          item="Contact"
          href="/#contact"
          icon={<Mail size={18} />}
          badge={<ThumbsUp size={13} />}
          badgeColor="bg-green-500"
        >
          <div className="flex flex-col space-y-4 p-2">
            <HoveredLink href="#contact">Get in Touch</HoveredLink>
            <HoveredLink
              href="https://www.facebook.com/kirby.cope.37"
              target="_blank"
            >
              Facebook
            </HoveredLink>
            <HoveredLink href="https://github.com/kryptic08" target="_blank">
              GitHub
            </HoveredLink>
          </div>
        </MenuItem>

        <MenuItem
          setActive={setActive}
          active={active}
          item="Blog"
          href="https://blog.kirbycope.com/"
          icon={<BookOpen size={18} />}
          target="_blank"
          badge={<Construction size={13} />}
          badgeColor="bg-yellow-500"
          badgeTooltip="Undder Construction"
        />
      </div>
    </Menu>
  );
};
