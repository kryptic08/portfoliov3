"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUp, ArrowUpRight, Check, Copy } from "lucide-react";
import { useTheme } from "@/context/ThemeProvider";
import {
  LnRolloverText,
  LnTopographyPattern,
} from "@/components/home/LnBrandPrimitives";
import { SvgArrowLine } from "@/components/ui/EraMicro";

// Real standalone site pages only (no in-page scroll sections)
const PAGES_LINKS = [
  { label: "HOME", href: "/" },
  { label: "PROJECTS", href: "/projects" },
  { label: "CERTIFICATES", href: "/certificates" },
];

const FOLLOW_LINKS = [
  { label: "GITHUB", href: "https://github.com/kryptic08", external: true },
  {
    label: "FACEBOOK",
    href: "https://www.facebook.com/kirby.cope.37",
    external: true,
  },
  { label: "BLOG", href: "https://blog.kirbycope.com", external: true },
];

const MARQUEE_ITEMS = [
  "NEXT.JS",
  "THREE.JS",
  "TYPESCRIPT",
  "FRAMER MOTION",
  "GSAP",
  "REACT",
  "TAILWIND CSS",
  "BLENDER 3D",
  "AFTER EFFECTS",
];

export default function GrassFooter() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [copySuccess, setCopySuccess] = useState(false);

  const email = "coding@kirbycope.com";

  const copyToClipboard = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    let copied = false;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(email);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied && typeof document !== "undefined") {
      try {
        const ta = document.createElement("textarea");
        ta.value = email;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        // Silent fallback if clipboard is blocked
      }
    }

    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2600);
  };

  const scrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Matches QuoteSection bottom handoff (#EAEFF5 in Light, #001020 in Dark)
  const haloBg = isDark ? "#001020" : "#EAEFF5";
  const outerText = isDark ? "text-[#8FA3B8]" : "text-[#001427]";

  return (
    <footer
      id="footer"
      className="relative z-30 w-full px-3 sm:px-6 pb-4 pt-[88px] sm:pt-[96px] transition-colors duration-700"
      style={{ backgroundColor: haloBg }}
    >
      {/* Sharp-edged Architectural Rim Layer (1px hairline, zero outer glow) */}
      <div className="mx-auto w-full max-w-[1380px]">
        <div
          className="ln-plaque-clip p-[1px] transition-colors duration-700"
          style={{
            background: isDark
              ? "rgba(255,255,255,0.14)"
              : "rgba(0,20,39,0.14)",
          }}
        >
          {/* Main Sharp-Edged Architectural Plaque Stage (Pure White Light / Deep #001427 Dark) */}
          <div
            className={`ln-plaque-clip relative w-full overflow-hidden transition-colors duration-700 ${
              isDark
                ? "bg-[#001427] text-[#F5F7FA]"
                : "bg-[#FFFFFF] text-[#001427]"
            }`}
          >
            {/* Topographic Contour Lines */}
            <LnTopographyPattern
              stroke={isDark ? "#132D46" : "#DCE3EC"}
              className={`absolute inset-0 h-full w-full ${
                isDark ? "opacity-45" : "opacity-65"
              }`}
            />

            {/* Ghost Watermark Logos behind Headline */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute top-20 inset-x-0 mx-auto max-w-4xl flex items-center justify-between px-10 select-none ${
                isDark ? "opacity-[0.035]" : "opacity-[0.04]"
              }`}
            >
              <img
                src="/kirby-icon-logo.svg"
                alt=""
                className={`w-40 sm:w-56 h-40 sm:h-56 object-contain ${
                  isDark ? "brightness-0 invert" : "brightness-0"
                }`}
              />
              <img
                src="/kirby-koc-logo.svg"
                alt=""
                className={`w-48 sm:w-64 h-40 sm:h-56 object-contain ${
                  isDark ? "brightness-0 invert" : "brightness-0"
                }`}
              />
            </div>

            {/* TOP CENTER: Crest Emblem inside Sharp Gable Crown + Authentic Portfolio Copy */}
            <div className="relative z-20 mx-auto max-w-4xl px-6 sm:px-16 md:px-20 pt-9 sm:pt-12 text-center flex flex-col items-center">
              <img
                src="/kirby-icon-logo.svg"
                alt="Kirby emblem"
                className={`h-5 w-5 sm:h-6 sm:w-6 object-contain opacity-85 mb-2.5 ${
                  isDark ? "brightness-0 invert" : "brightness-0"
                }`}
              />

              <div className="flex items-center justify-center gap-2 sm:gap-3 mb-3 opacity-80">
                <span
                  className={`h-[1px] w-4 sm:w-10 ${
                    isDark ? "bg-white/25" : "bg-[#001427]/25"
                  }`}
                />
                <span
                  className={`whitespace-nowrap font-inter-tight text-[9px] sm:text-[11px] font-semibold uppercase tracking-[0.18em] sm:tracking-[0.26em] ${
                    isDark ? "text-[#8FA3B8]" : "text-[#4A5E75]"
                  }`}
                >
                  Gravity keeps us grounded
                </span>
                <span
                  className={`h-[1px] w-4 sm:w-10 ${
                    isDark ? "bg-white/25" : "bg-[#001427]/25"
                  }`}
                />
              </div>

              <h2 className="tracking-[-0.035em]">
                <span className="block text-[clamp(1.28rem,min(5.9vw,4.5rem),4.5rem)] leading-[0.94]">
                  <span
                    className={`font-inter-tight font-black uppercase tracking-[-0.04em] ${
                      isDark ? "text-[#F5F7FA]" : "text-[#001427]"
                    }`}
                  >
                    REACH HIGHER{" "}
                  </span>
                  <span
                    className={`font-instrument-serif italic font-normal ${
                      isDark ? "text-[#8FA3B8]" : "text-[#4A5E75]"
                    }`}
                  >
                    together,
                  </span>
                </span>
                <span className="block text-[clamp(1.28rem,min(5.9vw,4.5rem),4.5rem)] leading-[0.94] mt-0.5">
                  <span
                    className={`font-inter-tight font-black uppercase tracking-[-0.04em] ${
                      isDark ? "text-[#F5F7FA]" : "text-[#001427]"
                    }`}
                  >
                    LET&apos;S DEFY{" "}
                  </span>
                  <span
                    className={`font-instrument-serif italic font-normal ${
                      isDark ? "text-white" : "text-[#001427]"
                    }`}
                  >
                    gravity.
                  </span>
                </span>
              </h2>
            </div>

            {/* MIDDLE 3-COLUMN STAGE: Left Wing (PAGES) | Center Portrait (/ME.png) | Right Wing (FOLLOW ON) */}
            <div className="relative z-20 mx-auto max-w-6xl px-6 sm:px-12 md:px-16 lg:px-20 mt-6 md:mt-2 grid grid-cols-2 md:grid-cols-12 items-start md:items-center gap-y-8">
              {/* Left Wing: PAGES (real site pages only) */}
              <div className="col-span-1 md:col-span-3 order-1 flex flex-col items-center text-center md:pb-14">
                <span
                  className={`font-inter-tight text-[10px] font-semibold uppercase tracking-[0.26em] mb-3.5 ${
                    isDark ? "text-[#8FA3B8]" : "text-[#4A5E75]"
                  }`}
                >
                  PAGES
                </span>
                <ul className="flex flex-col items-center gap-2 sm:gap-2.5">
                  {PAGES_LINKS.map((item) => (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        className={`ln-trigger inline-block font-inter-tight text-lg sm:text-[23px] font-black uppercase tracking-[-0.03em] leading-[1.06] transition-colors ${
                          isDark
                            ? "text-[#F5F7FA] hover:text-[#8FA3B8]"
                            : "text-[#001427] hover:text-[#C1121F]"
                        }`}
                      >
                        <LnRolloverText text={item.label} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Center Stage: Large Studio Cutout Portrait + Crisp Bottom Keel Actions */}
              <div className="col-span-2 md:col-span-6 order-3 md:order-2 relative flex flex-col items-center justify-end md:-mt-4">
                <div className="relative z-20 w-[265px] sm:w-[320px] lg:w-[405px] flex items-end justify-center">
                  <img
                    src="/ME.webp?v=2"
                    alt="Kirby O. Cope"
                    width={900}
                    height={1015}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-auto object-contain object-bottom select-none"
                  />
                </div>

                {/* Full-Width Seamless Bottom Vignette clearing lower pointed keel */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-12 h-24 z-20"
                  style={{
                    background: isDark
                      ? "linear-gradient(to top, #001427 14%, rgba(0,20,39,0.75) 55%, transparent 100%)"
                      : "linear-gradient(to top, #FFFFFF 14%, rgba(255,255,255,0.78) 55%, transparent 100%)",
                  }}
                />

                {/* Crisp Angular Action Anchor inside the lower crest peak — #C1121F Crimson */}
                <div className="relative z-30 -mt-10 sm:-mt-12 mb-12 sm:mb-16 flex flex-col items-center gap-2.5">
                  <a
                    href={`mailto:${email}`}
                    className={`ln-trigger group relative inline-flex items-center gap-2.5 overflow-hidden px-7 sm:px-8 py-3.5 font-inter-tight text-xs sm:text-[13px] font-black uppercase tracking-[0.14em] transition-all duration-300 hover:-translate-y-0.5 bg-[#C1121F] text-white ${
                      isDark ? "hover:text-[#001427]" : "hover:text-white"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 translate-y-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 ${
                        isDark ? "bg-white" : "bg-[#001427]"
                      }`}
                    />
                    <span className="relative z-10 inline-flex items-center gap-2">
                      <LnRolloverText text="GET IN TOUCH" />
                      <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </a>

                  <span
                    className={`font-inter-tight text-[10px] font-semibold tracking-[0.18em] uppercase ${
                      isDark ? "text-[#8FA3B8]" : "text-[#4A5E75]"
                    }`}
                  >
                    {email}
                  </span>
                </div>
              </div>

              {/* Right Wing: FOLLOW ON + Clean Copy Email */}
              <div className="col-span-1 md:col-span-3 order-2 md:order-3 flex flex-col items-center text-center md:pb-14">
                <span
                  className={`font-inter-tight text-[10px] font-semibold uppercase tracking-[0.26em] mb-3.5 ${
                    isDark ? "text-[#8FA3B8]" : "text-[#4A5E75]"
                  }`}
                >
                  FOLLOW ON
                </span>
                <ul className="flex flex-col items-center gap-2 sm:gap-2.5">
                  {FOLLOW_LINKS.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`ln-trigger inline-block font-inter-tight text-lg sm:text-[23px] font-black uppercase tracking-[-0.03em] leading-[1.06] transition-colors ${
                          isDark
                            ? "text-[#F5F7FA] hover:text-[#8FA3B8]"
                            : "text-[#001427] hover:text-[#C1121F]"
                        }`}
                      >
                        <LnRolloverText text={link.label} />
                      </a>
                    </li>
                  ))}
                  <li className="mt-1">
                    <button
                      type="button"
                      onClick={copyToClipboard}
                      aria-label="Copy email address"
                      className={`ln-trigger inline-flex items-center gap-1.5 border rounded-[6px] px-3 py-1.5 font-inter-tight text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                        copySuccess
                          ? isDark
                            ? "border-white bg-white text-[#001427]"
                            : "border-[#001427] bg-[#001427] text-white"
                          : isDark
                            ? "border-white/20 bg-[#061D33] text-[#F5F7FA] hover:bg-white hover:border-white hover:text-[#001427]"
                            : "border-[#001427]/20 bg-[#F4F7FA] text-[#001427] hover:bg-[#001427] hover:border-[#001427] hover:text-white"
                      }`}
                    >
                      {copySuccess ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>COPIED EMAIL</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 opacity-80" />
                          <LnRolloverText text="COPEMAIL" />
                        </>
                      )}
                    </button>
                  </li>
                </ul>
              </div>
            </div>

            {/* Background Tech Stack Marquee gliding cleanly behind shoulders */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 bottom-20 sm:bottom-24 z-10 overflow-hidden py-2 ${
                isDark ? "opacity-25" : "opacity-30"
              }`}
            >
              <div className="ln-marquee-track flex shrink-0 items-center gap-10 sm:gap-14 pr-10 sm:pr-14">
                {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map(
                  (item, idx) => (
                    <React.Fragment key={`${item}-${idx}`}>
                      <span
                        className={`font-inter-tight text-xs sm:text-sm font-black uppercase tracking-[0.26em] whitespace-nowrap ${
                          isDark ? "text-[#8FA3B8]" : "text-[#001427]"
                        }`}
                      >
                        {item}
                      </span>
                      <span
                        className={`h-1.5 w-1.5 shrink-0 ${
                          isDark ? "bg-white/35" : "bg-[#001427]/35"
                        }`}
                      />
                    </React.Fragment>
                  ),
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Outer Bottom Frame Row (clear of LineSidebar on left and ChatBot on right) */}
      <div
        className={`mx-auto max-w-[1380px] px-4 sm:px-8 xl:pl-40 pr-20 sm:pr-24 pt-3.5 pb-1 flex flex-wrap items-center justify-between gap-4 text-[11px] ${outerText}`}
      >
        <div className="flex items-center gap-2 font-instrument-sans">
          <img
            src="/kirby-icon-logo.svg"
            alt=""
            aria-hidden="true"
            className={`h-3.5 w-3.5 object-contain ${
              isDark ? "brightness-0 invert opacity-75" : "brightness-0 opacity-75"
            }`}
          />
          <span>
            <strong className="font-inter-tight font-extrabold uppercase">
              &copy; {new Date().getFullYear()} Kirby Cope.
            </strong>{" "}
            All rights reserved
          </span>
        </div>

        <SvgArrowLine
          direction="both-x"
          tipSize={10}
          className="hidden md:inline-flex flex-1 max-w-xs opacity-35"
        />

        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Scroll back to top"
          className={`ln-trigger group inline-flex items-center gap-1.5 rounded-[6px] border px-3 py-1.5 font-inter-tight text-[11px] font-extrabold uppercase tracking-[0.14em] transition-colors cursor-pointer ${
            isDark
              ? "border-white/20 bg-[#061D33] text-white hover:bg-white hover:border-white hover:text-[#001427]"
              : "border-[#001427]/20 bg-white text-[#001427] hover:bg-[#001427] hover:border-[#001427] hover:text-white"
          }`}
        >
          <LnRolloverText text="BACK TO TOP" />
          <ArrowUp className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-y-0.5" />
        </button>
      </div>
    </footer>
  );
}
