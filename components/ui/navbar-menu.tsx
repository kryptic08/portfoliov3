"use client";
import React from "react";
import { motion } from "motion/react";
import Link from "next/link";
import Image from "next/image";
import { User, Mail, Code, BookOpen } from "lucide-react";
import { JetBrains_Mono } from "next/font/google";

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
}: {
  setActive: (item: string) => void;
  active: string | null;
  item: string;
  children?: React.ReactNode;
  icon?: React.ReactNode;
  href: string;
}) => {
  return (
    <div onMouseEnter={() => setActive(item)} className="relative ">
      <Link href={href}>
        <motion.div
          transition={{ duration: 0.3 }}
          className={`${jetbrains.className} cursor-pointer text-white hover:opacity-[0.9] flex items-center gap-2`}
        >
          {icon && <span className="hidden sm:inline-block">{icon}</span>}
          <span className="hidden sm:inline-block">{item}</span>
          <span className="sm:hidden">{icon}</span>
        </motion.div>
      </Link>
      {active !== null && (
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
                className={`${jetbrains.className} bg-white dark:bg-black backdrop-blur-sm rounded-2xl overflow-hidden border border-black/[0.2] dark:border-white/[0.2] shadow-xl`}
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
}: {
  setActive: (item: string | null) => void;
  children: React.ReactNode;
}) => {
  return (
    <nav
      onMouseLeave={() => setActive(null)}
      className="flex items-center justify-between px-4"
    >
      <Link href="/" className="mr-4 flex items-center space-x-3">
        <div className="relative flex items-center justify-center w-[44px] h-[44px] p-2 bg-transparent rounded-lg border border-white/50 overflow-hidden">
          <Image
            src="/Kirby Icon Logo .svg"
            alt="Kirby Logo"
            width={32}
            height={32}
            className="w-full h-full brightness-0 invert"
          />
        </div>
        <div className="hidden md:flex items-center">
          <span className={`${jetbrains.className} text-white text-xl`}>
            Portfolio
          </span>
        </div>
      </Link>
      <div className="flex justify-center space-x-4 items-center">
        {children}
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
        <h4 className="text-xl font-bold mb-1 text-black dark:text-white">
          {title}
        </h4>
        <p className="text-neutral-700 text-sm max-w-[10rem] dark:text-neutral-300">
          {description}
        </p>
      </div>
    </Link>
  );
};

export const HoveredLink = ({ children, ...rest }: any) => {
  return (
    <Link
      {...rest}
      className="text-black hover:text-black/70 transition-colors dark:text-white dark:hover:text-white/70"
    >
      {children}
    </Link>
  );
};

export const NavbarMenu = () => {
  const [active, setActive] = React.useState<string | null>(null);

  return (
    <Menu setActive={setActive}>
      <MenuItem
        setActive={setActive}
        active={active}
        item="About"
        href="#about"
        icon={<User size={18} />}
      >
        <div className="flex flex-col space-y-4 p-2">
          <HoveredLink href="/about">My Background</HoveredLink>
          <HoveredLink href="/about/skills">Skills</HoveredLink>
          <HoveredLink href="/about/experience">Experience</HoveredLink>
        </div>
      </MenuItem>

      <MenuItem
        setActive={setActive}
        active={active}
        item="Projects"
        href="#projects"
        icon={<Code size={18} />}
      >
        <div className="flex flex-col space-y-4 p-2 min-w-[200px]">
          <HoveredLink href="/projects">All Projects</HoveredLink>
          <HoveredLink href="/projects/featured">Featured Work</HoveredLink>
          <HoveredLink href="/projects/open-source">Open Source</HoveredLink>
        </div>
      </MenuItem>

      <MenuItem
        setActive={setActive}
        active={active}
        item="Contact"
        href="#contact"
        icon={<Mail size={18} />}
      >
        <div className="flex flex-col space-y-4 p-2">
          <HoveredLink href="/contact">Get in Touch</HoveredLink>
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
        item="Blog (Soon)"
        href="#"
        icon={<BookOpen size={18} />}
      >
        <div className="flex flex-col space-y-4 p-2">
          <p className="text-sm text-neutral-500">Coming soon!</p>
        </div>
      </MenuItem>
    </Menu>
  );
};
