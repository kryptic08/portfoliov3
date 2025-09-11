"use client";
import React, { useState } from "react";
import {
  Facebook,
  Instagram,
  Github,
  Mail,
  Sparkle,
  Sparkles,
  Briefcase,
  ArrowUpIcon,
} from "lucide-react";
import Link from "next/link";
import { useTheme } from "@/context/ThemeProvider";
import ScrollReveal from "./ScrollReveal";
import { TextShimmer } from "./ui/TextShimmer";

export default function Footer() {
  const { theme } = useTheme();
  const [copySuccess, setCopySuccess] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const email = "coding@kirbycope.com";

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
      // Fallback for browsers that don't support clipboard API
      const textArea = document.createElement("textarea");
      textArea.value = email;
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        const successful = document.execCommand("copy");
        const msg = successful ? "successful" : "unsuccessful";
        console.log("Fallback: Copying text command was " + msg);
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
      className={`relative overflow-hidden w-full ${
        theme === "light" ? "bg-gray-100" : "bg-gray-950"
      } ${
        theme === "light" ? "border-gray-300/30" : "border-gray-800/30"
      } border-t py-12 transition-colors duration-300`}
    >
      {/* Subtle background grid */}
      <div
        className="pointer-events-none absolute inset-0 -z-20"
        style={{
          backgroundImage:
            theme === "light"
              ? "radial-gradient(rgba(0,0,0,0.06) 1px, transparent 1px)"
              : "radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
          backgroundPosition: "0 0",
        }}
      />

      <div className="max-w-7xl mx-auto px-5 sm:px-10 ">
        {/* CTA Section - reduced blur */}
        <div
          className={`relative mb-16 p-8 md:p-12 rounded-3xl ${
            theme === "light"
              ? "border-gray-300/30 bg-white/25"
              : "border-gray-800/30 bg-gray-900/25"
          } border backdrop-blur-sm  bg-clip-padding shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_10px_30px_rgba(0,0,0,0.12)] transition-colors duration-300 z-10`}
        >
          <div id="contact" className="flex flex-row justify-end gap-2">
            <div className="flex flex-col items-end gap-2">
              <TextShimmer
                className="font-inter-tight font-medium "
                duration={3}
              >
                As we try to reach for the greater heights, gravity keeps us
                grounded.
              </TextShimmer>
              <TextShimmer
                className="font-inter-tight font-medium "
                duration={3}
              >
                Let's defy gravity, fly me to the top!
              </TextShimmer>
            </div>
            <Link className="my-2 bg-blue-700 rounded-full p-2" href={"/"}>
              <ArrowUpIcon className="h-5 w-5" />
            </Link>
          </div>

          <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-6 md:gap-10">
            <div className="flex-1">
              <p
                className={`font-inter-tight text-xs uppercase tracking-wider mb-2 ${
                  theme === "light" ? "text-gray-700" : "text-gray-300"
                }`}
              >
                Available for freelance
              </p>
              <h3
                className={`font-inter-tight text-2xl md:text-3xl font-bold ${
                  theme === "light" ? "text-gray-900" : "text-white"
                } mb-3 flex gap-2 items-center transition-colors duration-300`}
              >
                Work with me
                <Briefcase className="h-7 w-7 md:h-8 md:w-8" />
              </h3>
              <p
                className={`${
                  theme === "light" ? "text-gray-600" : "text-gray-400"
                } max-w-xl transition-colors duration-300`}
              >
                Let’s collaborate on something amazing together. I’m open to new
                opportunities and projects.
              </p>
            </div>
            <Link
              href="mailto:coding@kirbycope.com"
              className="group relative inline-flex items-center justify-center rounded-xl px-6 py-3"
            >
              <span className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 opacity-90 group-hover:opacity-100 transition-opacity" />
              <span className="absolute inset-0 rounded-xl ring-1 ring-white/20" />
              <span className="relative font-inter-tight text-white flex items-center gap-2">
                Get in touch
                <Sparkles className="h-4 w-4" />
              </span>
            </Link>
          </div>
        </div>

        {/* Glass container with brand, sitemap, and social/contact - with background logos positioned behind sitemap */}
        <div
          className={`relative z-10 p-8 md:p-12 rounded-3xl ${
            theme === "light"
              ? "border-gray-300/30 bg-white/25"
              : "border-gray-800/30 bg-gray-900/25"
          } border backdrop-blur-sm  bg-clip-padding shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_10px_30px_rgba(0,0,0,0.12)] transition-colors duration-300`}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-12 items-start relative z-10">
            {/* Column 1: Brand */}
            <Link
              href="https://www.facebook.com/kirby.cope.37"
              className="mr-4 flex items-center space-x-3"
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
                <img
                  src="/b1.png"
                  alt="Kirby Cope"
                  className={`h-24 w-24 sm:h-28 sm:w-28 rounded-full ${
                    theme === "light" ? "border-gray-300" : "border-gray-800"
                  } border object-cover transition-colors duration-300`}
                />
                <div className="space-y-2">
                  <h2
                    className={`font-inter-tight text-2xl sm:text-3xl font-bold ${
                      theme === "light" ? "text-gray-900" : "text-white"
                    } transition-colors duration-300`}
                  >
                    Kirby Cope
                  </h2>
                  <p
                    className={`${
                      theme === "light" ? "text-gray-600" : "text-gray-400"
                    } max-w-md transition-colors duration-300`}
                  >
                    Computer Science Student, Graphic Designer & Future
                    Developer
                  </p>
                </div>
              </div>
            </Link>

            {/* Column 2: Sitemap - glass effect over background logos */}
            <nav className="flex-1">
              <h4
                className={`font-inter-tight text-lg font-semibold ${
                  theme === "light" ? "text-gray-900" : "text-white"
                } mb-4 relative z-10`}
              >
                Sitemap
              </h4>
              <ul
                className={`grid grid-cols-2 gap-4 ${
                  theme === "light" ? "text-gray-700" : "text-gray-300"
                } relative z-10`}
              >
                <li>
                  <Link href="/" className="font-inter-tight hover:underline">
                    Home
                  </Link>
                </li>
                <li>
                  <Link
                    href="#about"
                    className="font-inter-tight hover:underline"
                  >
                    About
                  </Link>
                </li>
                <li>
                  <Link
                    href="#tech-stack"
                    className="font-inter-tight hover:underline"
                  >
                    Tech Stack
                  </Link>
                </li>
                <li>
                  <Link
                    href="/projects"
                    className="font-inter-tight hover:underline"
                  >
                    Projects
                  </Link>
                </li>
                <li>
                  <Link
                    href="#contact"
                    className="font-inter-tight hover:underline"
                  >
                    Contact
                  </Link>
                </li>
                <li>
                  <Link
                    href="/certificates"
                    className="font-inter-tight hover:underline"
                  >
                    Certificates
                  </Link>
                </li>
                <li>
                  <Link
                    href="https://blog.kirbycope.com"
                    className="font-inter-tight hover:underline"
                  >
                    Blog
                  </Link>
                </li>
              </ul>
            </nav>

            {/* Column 3: Social + email copy */}
            <div className="flex flex-col gap-4">
              <h4
                className={`font-inter-tight text-lg font-semibold ${
                  theme === "light" ? "text-gray-900" : "text-white"
                }`}
              >
                Connect
              </h4>
              <div className="flex items-center gap-4">
                <SocialIcon
                  href="https://www.facebook.com/kirby.cope.37"
                  icon={<Facebook className="h-5 w-5" />}
                  label="Facebook"
                  theme={theme}
                />
                <SocialIcon
                  href="https://github.com/kryptic08"
                  icon={<Github className="h-5 w-5" />}
                  label="GitHub"
                  theme={theme}
                />
                {/* ...existing email copy button... */}
                <div className="relative">
                  {showConfetti && (
                    <div
                      className="absolute z-50 pointer-events-none"
                      style={{
                        top: "-30px",
                        left: "50%",
                        transform: "translateX(-50%)",
                        width: "100px",
                        height: "100px",
                      }}
                    >
                      <img
                        src="/confetti.gif"
                        alt="Confetti"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}
                  <button
                    onClick={copyToClipboard}
                    className={`relative h-10 w-10 flex items-center justify-center rounded-md ${
                      theme === "light"
                        ? "border-gray-300/20 bg-gray-100/50 text-gray-800 hover:bg-gray-200/70"
                        : "border-white/20 bg-gray-900/50 text-white hover:bg-white/10"
                    } border transition-all`}
                    aria-label="Copy email"
                  >
                    <Mail className="h-5 w-5" />
                    {copySuccess && (
                      <span
                        className={`absolute -top-10 left-1/2 -translate-x-1/2 ${
                          theme === "light"
                            ? "bg-gray-200 text-gray-800"
                            : "bg-gray-800 text-white"
                        } text-xs py-1 px-2 rounded whitespace-nowrap z-40 transition-colors duration-300`}
                      >
                        Email copied!
                      </span>
                    )}
                  </button>
                </div>
              </div>
              <Link
                href="mailto:coding@kirbycope.com"
                className={`font-inter-tight inline-block mt-1 text-sm underline ${
                  theme === "light" ? "text-gray-800" : "text-gray-300"
                }`}
              >
                {email}
              </Link>
              <h1 className="font-inter-tight font-light ">
                If you see this, hello hehe{" "}
                <span className="font-bold">👋</span>
              </h1>
            </div>
          </div>
        </div>
        {/* Large background logos positioned specifically behind the sitemap column */}
        <div className="absolute inset-0 pointer-events-none z-[1]">
          {/* Position logos to align with sitemap column (middle third of container) */}
          <div className="absolute left-1/2 top-[40vh] -translate-x-1/2 -translate-y-1/2 flex flex-row items-center justify-center gap-2 md:gap-3 scale-[2.5] md:scale-[3.5] opacity-[0.25]">
            <img
              src="/kirby-icon-logo.svg"
              alt=""
              aria-hidden="true"
              className={`h-12 w-12 md:h-16 md:w-16 ${
                theme === "light" ? "" : "brightness-0 invert"
              }`}
            />
            <div className="w-px h-12 md:h-16 bg-gradient-to-b from-transparent via-gray-400/60 to-transparent" />
            <img
              src="/kirby-koc-logo.svg"
              alt=""
              aria-hidden="true"
              className={`h-16 w-16 md:h-20 md:w-20 ${
                theme === "light" ? "" : "brightness-0 invert"
              }`}
            />
            <div className="w-px h-12 md:h-16 bg-gradient-to-b from-transparent via-gray-400/60 to-transparent" />
            <img
              src="/kirby-cope-logo.svg"
              alt=""
              aria-hidden="true"
              className={`h-12 w-auto md:h-16 md:w-auto max-w-[200px] md:max-w-[280px] ${
                theme === "light" ? "" : "brightness-0 invert"
              }`}
            />
          </div>
        </div>
        {/* Copyright */}
        <div
          className={`relative z-10 mt-12 pt-6 ${
            theme === "light"
              ? "border-gray-300/30 text-gray-600"
              : "border-gray-800/30 text-gray-500"
          } border-t text-center text-sm transition-colors duration-300`}
        >
          © {new Date().getFullYear()} Kirby Cope. All rights reserved.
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
  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`h-10 w-10 flex items-center justify-center rounded-md ${
        theme === "light"
          ? "border-gray-300/20 bg-gray-100/50 text-gray-800 hover:bg-gray-200/70"
          : "border-white/20 bg-gray-900/50 text-white hover:bg-white/10"
      } border transition-all`}
      aria-label={label}
    >
      {icon}
    </Link>
  );
}
