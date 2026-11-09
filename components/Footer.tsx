"use client";

import React, { useState } from "react";
import {
  Facebook,
  Instagram,
  Github,
  Mail,
  Briefcase,
  ArrowUpIcon,
  Terminal,
} from "lucide-react";
import Link from "next/link";
import { useTheme } from "@/context/ThemeProvider";
import { motion } from "framer-motion";
import { TextShimmer } from "./ui/TextShimmer";
import { cn } from "@/lib/utils";

// Mechanical Hardware Physics
const mechanicalSpring = {
  type: "spring",
  stiffness: 600,
  damping: 25,
  mass: 1,
};

// Reusable industrial Phillips head screw
const Screw = ({ className }: { className?: string }) => (
  <div
    className={cn(
      "absolute w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-gradient-to-br from-zinc-400 to-zinc-600 shadow-[inset_0_1px_2px_rgba(255,255,255,0.6),0_1px_2px_rgba(0,0,0,0.5)] border border-zinc-700 flex items-center justify-center pointer-events-none z-10",
      className,
    )}
  >
    <div className="w-2 h-[1px] sm:h-[1.5px] bg-zinc-800 rotate-45 shadow-[inset_0_1px_0_rgba(0,0,0,0.8)]" />
    <div className="w-2 h-[1px] sm:h-[1.5px] bg-zinc-800 -rotate-45 absolute shadow-[inset_0_1px_0_rgba(0,0,0,0.8)]" />
  </div>
);

// TE Style Tape Label
const TapeLabel = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => (
  <div
    className={cn(
      "absolute bg-[#f4f4f0] text-black font-mono text-[9px] sm:text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 shadow-sm transform -rotate-2 z-20 pointer-events-none mix-blend-luminosity opacity-90",
      className,
    )}
    style={{
      clipPath: "polygon(2% 0, 98% 2%, 100% 98%, 0 100%)",
      border: "1px solid rgba(0,0,0,0.1)",
    }}
  >
    {children}
  </div>
);

export default function Footer() {
  const { theme } = useTheme();
  const [copySuccess, setCopySuccess] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const email = "coding@kirbycope.com";

  const isLight = theme === "light";

  const copyToClipboard = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(email)
        .then(() => {
          setCopySuccess(true);
          setShowConfetti(true);
          setTimeout(() => {
            setCopySuccess(false);
            setShowConfetti(false);
          }, 2000);
        })
        .catch((err) => {
          console.error("Failed to copy email: ", err);
          setCopySuccess(false);
          setShowConfetti(false);
        });
    } else {
      const textArea = document.createElement("textarea");
      textArea.value = email;
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        const successful = document.execCommand("copy");
        setCopySuccess(true);
        setShowConfetti(true);
        setTimeout(() => {
          setCopySuccess(false);
          setShowConfetti(false);
        }, 2000);
      } catch (err) {
        console.error("Fallback: Could not copy email: ", err);
        setCopySuccess(false);
        setShowConfetti(false);
      } finally {
        document.body.removeChild(textArea);
      }
    }
  };

  return (
    <footer
      className={cn(
        "relative overflow-hidden w-full py-16 transition-colors duration-300 border-t-[3px]",
        isLight
          ? "bg-[#EAEAE8] border-white shadow-[inset_0_20px_20px_rgba(0,0,0,0.05)]"
          : "bg-[#141415] border-[#2A2A2C] shadow-[inset_0_20px_20px_rgba(0,0,0,0.4)]",
      )}
    >
      {/* Pegboard / Speaker Grill Texture */}
      <div
        className="pointer-events-none absolute inset-0 opacity-40 z-0"
        style={{
          backgroundImage: isLight
            ? "radial-gradient(#C4C4C0 1.5px, transparent 1.5px)"
            : "radial-gradient(#000000 1.5px, transparent 1.5px)",
          backgroundSize: "16px 16px",
          backgroundPosition: "0 0",
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-8 relative z-10">
        {/* Top Header Section (Quote & Return Switch) */}
        <div
          id="contact"
          className="flex flex-col sm:flex-row items-end justify-end gap-6 mb-12 border-b-2 pb-6 border-dashed border-gray-400/30"
        >
          <div className="flex flex-col items-end gap-1.5 text-right flex-1">
            <TextShimmer
              className={cn(
                "font-mono text-[10px] sm:text-xs uppercase tracking-widest font-bold",
                isLight ? "text-neutral-500" : "text-neutral-400",
              )}
              duration={3}
            >
              // As we try to reach for the greater heights
            </TextShimmer>
            <TextShimmer
              className={cn(
                "font-mono text-[10px] sm:text-xs uppercase tracking-widest font-bold",
                isLight ? "text-neutral-500" : "text-neutral-400",
              )}
              duration={3}
            >
              // Gravity keeps us grounded. Let's defy gravity.
            </TextShimmer>
          </div>

          {/* Mechanical Back to Top Eject Button */}
          <Link href="/" aria-label="Back to top" className="outline-none group">
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ y: 4, scale: 0.95 }}
              transition={mechanicalSpring}
              className={cn(
                "relative flex items-center justify-center w-14 h-14 rounded-lg border-2",
                isLight
                  ? "bg-[#FF5E00] border-[#CC4B00] shadow-[0_4px_0_#CC4B00,0_8px_15px_rgba(0,0,0,0.2),inset_0_2px_2px_rgba(255,255,255,0.4)]"
                  : "bg-[#FF5E00] border-[#993800] shadow-[0_4px_0_#993800,0_8px_15px_rgba(0,0,0,0.6),inset_0_2px_2px_rgba(255,255,255,0.3)]",
              )}
            >
              <ArrowUpIcon
                className="h-7 w-7 text-white drop-shadow-md"
                strokeWidth={3}
              />
            </motion.div>
          </Link>
        </div>

        {/* Action Panel Module (Work With Me) */}
        <div
          className={cn(
            "relative mb-8 p-6 sm:p-10 rounded-[24px] border-2",
            isLight
              ? "bg-[#D4D4D0] border-[#F0F0EE] shadow-[inset_0_4px_10px_rgba(0,0,0,0.1),0_10px_20px_rgba(0,0,0,0.05)]"
              : "bg-[#1C1C1E] border-[#333] shadow-[inset_0_4px_10px_rgba(0,0,0,0.6),0_10px_20px_rgba(0,0,0,0.4)]",
          )}
        >
          <Screw className="top-4 left-4" />
          <Screw className="top-4 right-4" />
          <Screw className="bottom-4 left-4" />
          <Screw className="bottom-4 right-4" />

          <div className="relative z-10 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-8">
            <div className="flex-1 space-y-4">
              {/* Status Indicator */}
              <div className="flex items-center gap-3">
                <div className="relative flex items-center justify-center w-4 h-4 rounded-full bg-black shadow-[inset_0_1px_3px_rgba(0,0,0,0.8)]">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#FF1A1A] animate-pulse shadow-[0_0_8px_#FF1A1A,inset_0_1px_2px_rgba(255,255,255,0.5)]" />
                </div>
                <p
                  className={cn(
                    "font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.2em] font-bold",
                    isLight ? "text-neutral-600" : "text-neutral-400",
                  )}
                >
                  Status: Available for Freelance
                </p>
              </div>

              {/* LCD Display Element */}
              <div
                className={cn(
                  "relative p-4 rounded-md overflow-hidden border-[3px] max-w-lg",
                  isLight
                    ? "bg-[#8b9a8b] border-[#3a4035]"
                    : "bg-[#0A0A0A] border-[#111]",
                )}
              >
                <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.05)_1px,transparent_1px)] bg-[size:100%_3px] pointer-events-none opacity-50 z-10" />
                <h3
                  className={cn(
                    "relative z-0 font-mono text-xl sm:text-2xl font-bold uppercase tracking-widest flex items-center gap-3",
                    isLight ? "text-[#2B3324]" : "text-[#00FF66]",
                  )}
                >
                  <Terminal size={24} />
                  Work With Me
                </h3>
                <p
                  className={cn(
                    "relative z-0 font-mono text-xs mt-2 opacity-80 uppercase tracking-wider",
                    isLight ? "text-[#2B3324]" : "text-[#00FF66]",
                  )}
                >
                  &gt; Let's collaborate on something amazing together. Open to
                  new opportunities.
                </p>
              </div>
            </div>

            {/* Giant Hardware Trigger Button */}
            <Link
              href="mailto:coding@kirbycope.com"
              className="outline-none group self-start md:self-center shrink-0"
            >
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ y: 6, scale: 0.98 }}
                transition={mechanicalSpring}
                className={cn(
                  "relative flex flex-col items-center justify-center px-10 py-6 rounded-xl border-2 cursor-pointer",
                  isLight
                    ? "bg-gradient-to-b from-[#FFF] to-[#EAEAE8] border-white shadow-[0_6px_0_#A0A0A0,0_15px_20px_rgba(0,0,0,0.1)] text-black"
                    : "bg-gradient-to-b from-[#333] to-[#111] border-[#444] shadow-[0_6px_0_#000,0_15px_20px_rgba(0,0,0,0.5)] text-white",
                )}
              >
                <TapeLabel className="-top-3 -right-2 bg-yellow-200">
                  Email Me!
                </TapeLabel>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm sm:text-base font-bold tracking-[0.2em] uppercase">
                    Get In Touch
                  </span>
                  <Briefcase className="w-5 h-5 opacity-70" />
                </div>
                {/* Grip indentations */}
                <div className="absolute bottom-2 flex gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-black/20 dark:bg-white/10 shadow-inner" />
                  <div className="w-1.5 h-1.5 rounded-full bg-black/20 dark:bg-white/10 shadow-inner" />
                  <div className="w-1.5 h-1.5 rounded-full bg-black/20 dark:bg-white/10 shadow-inner" />
                </div>
              </motion.div>
            </Link>
          </div>
        </div>

        {/* Main Routing / IO Panel */}
        <div
          className={cn(
            "relative z-10 p-6 sm:p-10 rounded-[24px] border-2",
            isLight
              ? "bg-[#D4D4D0] border-[#F0F0EE] shadow-[inset_0_4px_10px_rgba(0,0,0,0.1),0_10px_20px_rgba(0,0,0,0.05)]"
              : "bg-[#1C1C1E] border-[#333] shadow-[inset_0_4px_10px_rgba(0,0,0,0.6),0_10px_20px_rgba(0,0,0,0.4)]",
          )}
        >
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 relative z-10">
            {/* Operator ID Badge */}
            <div className="flex items-start space-x-4">
              <div className="flex flex-col sm:flex-row items-center gap-5 w-full">
                <div
                  className={cn(
                    "p-1.5 rounded-lg border-2 shadow-[inset_0_4px_8px_rgba(0,0,0,0.3)] shrink-0",
                    isLight
                      ? "bg-[#EAEAE8] border-white"
                      : "bg-[#111] border-[#222]",
                  )}
                >
                  <img
                    src="/b1.png"
                    alt="Kirby Cope"
                    loading="lazy"
                    decoding="async"
                    className="h-20 w-20 sm:h-24 sm:w-24 rounded-sm object-cover filter contrast-125 saturate-50 pointer-events-none"
                  />
                </div>
                <div className="space-y-1.5 text-center sm:text-left">
                  <TapeLabel className="-top-4 -left-2 bg-blue-100">
                    OPERATOR ID
                  </TapeLabel>
                  <h2
                    className={cn(
                      "font-mono text-xl sm:text-2xl font-bold uppercase tracking-widest",
                      isLight ? "text-black" : "text-white",
                    )}
                  >
                    Kirby Cope
                  </h2>
                  <p
                    className={cn(
                      "font-mono text-[9px] sm:text-[10px] uppercase tracking-wider",
                      isLight ? "text-neutral-600" : "text-neutral-400",
                    )}
                  >
                    CS Student
                    <br />
                    Multimedia Artist
                    <br />
                    Developer
                  </p>
                </div>
              </div>
            </div>

            {/* Sitemap Routing Panel */}
            <nav className="flex-1">
              <div className="flex items-center gap-2 mb-6 border-b-2 pb-2 border-dashed border-gray-400/30">
                <div className="w-2 h-2 rounded-full bg-[#00FF66] shadow-[0_0_5px_#00FF66]" />
                <h3
                  className={cn(
                    "font-mono text-xs uppercase font-bold tracking-widest",
                    isLight ? "text-black" : "text-white",
                  )}
                >
                  Site Map
                </h3>
              </div>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-3">
                {[
                  { name: "Home", href: "/" },
                  { name: "About", href: "#about" },
                  { name: "Tech Stack", href: "#tech-stack" },
                  { name: "Projects", href: "/projects" },
                  { name: "Contact", href: "#contact" },
                  { name: "Certificates", href: "/certificates" },
                  { name: "Blog", href: "https://blog.kirbycope.com" },
                ].map((item) => (
                  <li key={item.name}>
                    <Link
                      href={item.href}
                      className="group flex items-center gap-3 outline-none"
                    >
                      <div
                        className={cn(
                          "w-2.5 h-2.5 rounded-full shadow-inner transition-colors border",
                          isLight
                            ? "bg-gray-300 border-gray-400 group-hover:bg-[#FF5E00]"
                            : "bg-gray-800 border-gray-600 group-hover:bg-[#FF5E00]",
                        )}
                      />
                      <span
                        className={cn(
                          "font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-widest transition-colors",
                          isLight
                            ? "text-neutral-600 group-hover:text-black"
                            : "text-neutral-400 group-hover:text-white",
                        )}
                      >
                        {item.name}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            {/* I/O Connect Panel */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2 mb-2 border-b-2 pb-2 border-dashed border-gray-400/30">
                <div className="w-2 h-2 rounded-full bg-[#FF5E00] shadow-[0_0_5px_#FF5E00]" />
                <h3
                  className={cn(
                    "font-mono text-xs uppercase font-bold tracking-widest",
                    isLight ? "text-black" : "text-white",
                  )}
                >
                  I/O Socials
                </h3>
              </div>

              <div className="flex items-center gap-3">
                <SocialIcon
                  href="https://www.facebook.com/kirby.cope.37"
                  icon={<Facebook className="h-4 w-4" />}
                  label="Facebook"
                  theme={theme}
                />
                <SocialIcon
                  href="https://github.com/kryptic08"
                  icon={<Github className="h-4 w-4" />}
                  label="GitHub"
                  theme={theme}
                />

                {/* Email Trigger Module */}
                <div className="relative">
                  {showConfetti && (
                    <div
                      className="absolute z-50 pointer-events-none"
                      style={{
                        top: "-30px",
                        left: "50%",
                        transform: "translateX(-50%)",
                        width: "80px",
                        height: "80px",
                      }}
                    >
                      <img
                        src="/confetti.gif"
                        alt="Confetti"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}
                  <motion.button
                    whileTap={{ y: 2, scale: 0.95 }}
                    onClick={copyToClipboard}
                    className={cn(
                      "relative h-10 w-10 sm:h-12 sm:w-12 flex items-center justify-center rounded-[8px] border-2 cursor-pointer outline-none transition-colors",
                      isLight
                        ? "bg-[#EAEAE8] border-white shadow-[0_4px_6px_rgba(0,0,0,0.1),inset_0_1px_2px_rgba(0,0,0,0.05)] text-neutral-800 hover:bg-white"
                        : "bg-[#1C1C1E] border-[#333] shadow-[0_4px_6px_rgba(0,0,0,0.4),inset_0_1px_2px_rgba(0,0,0,0.8)] text-neutral-300 hover:text-white",
                    )}
                    aria-label="Copy email"
                  >
                    <Mail className="h-4 w-4" />

                    {/* LCD Tooltip */}
                    {copySuccess && (
                      <span
                        className={cn(
                          "absolute -top-10 left-1/2 -translate-x-1/2 font-mono text-[9px] py-1 px-2 rounded-sm whitespace-nowrap z-40 border-2 uppercase font-bold tracking-widest animate-pulse",
                          isLight
                            ? "bg-[#8b9a8b] border-[#3a4035] text-[#2B3324]"
                            : "bg-[#0A0A0A] border-[#111] text-[#00FF66]",
                        )}
                      >
                        Copied_
                      </span>
                    )}
                  </motion.button>
                </div>
              </div>

              <div className="mt-2">
                <Link
                  href="mailto:coding@kirbycope.com"
                  className={cn(
                    "font-mono text-[10px] sm:text-xs uppercase tracking-widest font-bold underline transition-colors",
                    isLight
                      ? "text-black hover:text-[#FF5E00]"
                      : "text-white hover:text-[#FF5E00]",
                  )}
                >
                  {email}
                </Link>
                <div className="relative w-max mt-4">
                  <p
                    className={cn(
                      "font-mono text-[9px] uppercase tracking-widest mt-2 opacity-60",
                      isLight ? "text-black" : "text-white",
                    )}
                  >
                    &gt; If you see this, hello hehe 👋
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Imprinted Logos Overlay */}
        <div className="absolute inset-0 pointer-events-none z-[1] overflow-hidden">
          <div className="absolute left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2 flex flex-row items-center justify-center gap-4 scale-[2] md:scale-[3] opacity-[0.05] mix-blend-multiply dark:mix-blend-screen filter blur-[1px]">
            <img
              src="/kirby-icon-logo.svg"
              alt=""
              aria-hidden="true"
              className={cn(
                "h-16 w-16",
                isLight ? "grayscale" : "brightness-0 invert",
              )}
            />
            <div
              className={cn(
                "w-2 h-16 border-l-4 border-dashed",
                isLight ? "border-black" : "border-white",
              )}
            />
            <img
              src="/kirby-koc-logo.svg"
              alt=""
              aria-hidden="true"
              className={cn(
                "h-20 w-20",
                isLight ? "grayscale" : "brightness-0 invert",
              )}
            />
          </div>
        </div>

        {/* Hardware Serial Bottom Bar */}
        <div
          className={cn(
            "relative z-10 mt-12 pt-6 border-t-2 border-dashed flex justify-between items-center text-[9px] sm:text-[10px] font-mono uppercase tracking-widest font-bold",
            isLight
              ? "border-gray-400/30 text-neutral-500"
              : "border-gray-600/30 text-neutral-500",
          )}
        >
          <span>© {new Date().getFullYear()} Kirby Cope.</span>
          <span>kryptic.VER_2.4.1 // ALL_RIGHTS_RESERVED.</span>
        </div>
      </div>
    </footer>
  );
}

interface SocialIconProps {
  href: string;
  icon: React.ReactNode;
  label: string;
  theme: "light" | "dark";
}

function SocialIcon({ href, icon, label, theme }: SocialIconProps) {
  const isLight = theme === "light";
  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="outline-none"
    >
      <motion.div
        whileTap={{ y: 2, scale: 0.95 }}
        className={cn(
          "h-10 w-10 sm:h-12 sm:w-12 flex items-center justify-center rounded-[8px] border-2 cursor-pointer transition-colors",
          isLight
            ? "bg-[#EAEAE8] border-white shadow-[0_4px_6px_rgba(0,0,0,0.1),inset_0_1px_2px_rgba(0,0,0,0.05)] text-neutral-800 hover:bg-white"
            : "bg-[#1C1C1E] border-[#333] shadow-[0_4px_6px_rgba(0,0,0,0.4),inset_0_1px_2px_rgba(0,0,0,0.8)] text-neutral-300 hover:text-white",
        )}
        aria-label={label}
      >
        {icon}
      </motion.div>
    </Link>
  );
}
