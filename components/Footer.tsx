"use client";
import React, { useState } from "react";
import {
  Facebook,
  Instagram,
  Github,
  Mail,
  ExternalLink,
  Sparkle,
  Sparkles,
  Briefcase,
} from "lucide-react";
import Link from "next/link";
import { useTheme } from "@/context/ThemeProvider";

export default function Footer() {
  const { theme } = useTheme();
  const [copySuccess, setCopySuccess] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const email = "copeduturtle30@gmail.com"; // Replace with your actual email

  const copyToClipboard = () => {
    navigator.clipboard.writeText(email);
    setCopySuccess(true);
    setShowConfetti(true);
    setTimeout(() => {
      setCopySuccess(false);
      setShowConfetti(false);
    }, 2000);
  };

  return (
    <footer
      className={`w-full ${theme === "light" ? "bg-gray-100" : "bg-gray-950"} ${
        theme === "light" ? "border-gray-300/30" : "border-gray-800/30"
      } border-t py-12 transition-colors duration-300`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-10">
        {/* CTA Section */}
        <div
          className={`relative mb-16 p-8 rounded-2xl ${
            theme === "light"
              ? "border-gray-300/50 bg-gray-200/50"
              : "border-gray-800/50 bg-gray-900/50"
          } border backdrop-blur-sm transition-colors duration-300`}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 rounded-2xl pointer-events-none border-gray-100"></div>
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h3
                className={`text-2xl md:text-3xl font-bold ${
                  theme === "light" ? "text-gray-900" : "text-white"
                } mb-2 flex gap-2 transition-colors duration-300`}
              >
                Work with me!
                <Briefcase className="h-8 w-8" />
              </h3>
              <p
                className={`${
                  theme === "light" ? "text-gray-600" : "text-gray-400"
                } max-w-md transition-colors duration-300`}
              >
                Let's collaborate on something amazing together. I'm open to new
                opportunities and projects.
              </p>
            </div>
            <Link
              href="mailto:copeduturtle30@gmail.com"
              className={`px-6 py-3 ${
                theme === "light"
                  ? "bg-gray-800 text-white hover:bg-gray-700"
                  : "bg-white text-gray-900 hover:bg-gray-200"
              } rounded-lg font-medium flex items-center gap-2 transition-colors duration-300`}
            >
              Get in touch
              <Sparkles className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-start gap-8">
          {/* Logo/Name */}
          <Link
            href="https://www.facebook.com/kirby.cope.37"
            className="mr-4 flex items-center space-x-3"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <img
                src="/b1.png"
                alt="Kirby Cope"
                className={`h-24 w-24 sm:h-28 sm:w-28 rounded-full ${
                  theme === "light" ? "border-gray-300" : "border-gray-800"
                } border object-cover transition-colors duration-300`}
              />
              <div>
                <h2
                  className={`text-2xl sm:text-3xl font-bold ${
                    theme === "light" ? "text-gray-900" : "text-white"
                  } transition-colors duration-300`}
                >
                  Kirby Cope
                </h2>
                <p
                  className={`${
                    theme === "light" ? "text-gray-600" : "text-gray-400"
                  } mt-1 max-w-md transition-colors duration-300`}
                >
                  Computer Science Student, Graphic Designer & Future Developer
                </p>
                <div className="flex items-center gap-4 mt-3">
                  <img
                    src="/kirby-icon-logo.svg"
                    alt="Logo 1"
                    className={`h-8 w-8 ${
                      theme === "light" ? "" : "brightness-0 invert"
                    }`}
                  />
                  <img
                    src="/kirby-koc-logo.svg"
                    alt="Logo 2"
                    className={`h-12 w-12 ${
                      theme === "light" ? "" : "brightness-0 invert"
                    }`}
                  />
                  <img
                    src="/kirby-cope-logo.svg"
                    alt="Logo 3"
                    className={`h-10 w-auto ${
                      theme === "light" ? "" : "brightness-0 invert"
                    }`}
                  />
                </div>
              </div>
            </div>
          </Link>

          {/* Social Icons */}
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
        </div>

        {/* Copyright */}
        <div
          className={`mt-12 pt-6 ${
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
