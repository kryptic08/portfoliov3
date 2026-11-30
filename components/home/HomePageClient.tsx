"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import IntroAnimation from "@/components/IntroAnimation";
import { EraNavbar } from "@/components/home/EraNavbar";
import HeroDrop from "@/components/home/Hero+Drop";
import LineSidebar from "@/components/ui/line-sidebar";
import { useHomeState } from "@/hooks/useHomeState";
import { useTheme } from "@/context/ThemeProvider";

const AboutSection = dynamic(() => import("@/components/home/AboutSection"));
const ProjectsShowcaseSection = dynamic(
  () => import("@/components/home/ProjectsShowcaseSection"),
);
const TechStackSection = dynamic(() => import("@/components/home/TechStackSection"));
const QuoteSection = dynamic(() => import("@/components/home/QuoteSection"));
const GrassFooter = dynamic(() => import("@/components/GrassFooter"), {
  ssr: false,
});

const ChatBot = dynamic(() => import("@/components/Chatbot/ChatBot"), {
  ssr: false,
  loading: () => null,
});

const RadialMenu = dynamic(
  () => import("@/components/ui/radial-menu").then((mod) => mod.RadialMenu),
  {
    ssr: false,
    loading: () => null,
  },
);

const SECTIONS = [
  { id: "hero", label: "Hero" },
  { id: "ocean-orbit", label: "Ocean" },
  { id: "bus-ride", label: "Bus Ride" },
  { id: "about", label: "About" },
  { id: "projects", label: "Projects" },
  { id: "tech-stack", label: "Tech Stack" },
  { id: "quote", label: "Quote" },
  { id: "footer", label: "Footer" },
];

export default function HomePageClient() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const {
    isIntroAnimationFinished,
    isRadialMenuOpen,
    setIsRadialMenuOpen,
    handleIntroComplete,
    handleIntroSeventyFive,
    handleMenuToggle,
  } = useHomeState();

  const [activeSectionIndex, setActiveSectionIndex] = useState<number | null>(0);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  const [mountBelowFold, setMountBelowFold] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobileViewport(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Mount below-the-fold sections after intro reaches 75%, first scroll/interaction, or idle fallback
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isIntroAnimationFinished) {
      setMountBelowFold(true);
      return;
    }

    const triggerMount = () => setMountBelowFold(true);

    const idleTimer = setTimeout(triggerMount, 1800);

    window.addEventListener("scroll", triggerMount, { passive: true, once: true });
    window.addEventListener("wheel", triggerMount, { passive: true, once: true });
    window.addEventListener("touchmove", triggerMount, { passive: true, once: true });
    window.addEventListener("keydown", triggerMount, { passive: true, once: true });

    return () => {
      clearTimeout(idleTimer);
      window.removeEventListener("scroll", triggerMount);
      window.removeEventListener("wheel", triggerMount);
      window.removeEventListener("touchmove", triggerMount);
      window.removeEventListener("keydown", triggerMount);
    };
  }, [isIntroAnimationFinished]);

  // Scroll observer to update active section in LineSidebar (handles dynamic chunks)
  useEffect(() => {
    if (typeof window === "undefined" || !mountBelowFold) return;

    const observed = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = SECTIONS.findIndex((s) => s.id === entry.target.id);
            if (idx !== -1) {
              setActiveSectionIndex(idx);
            }
          }
        });
      },
      { rootMargin: "-40% 0px -40% 0px", threshold: 0 }
    );

    const bindSections = () => {
      let allFound = true;
      SECTIONS.forEach((s) => {
        const el = document.getElementById(s.id);
        if (el) {
          if (!observed.has(el)) {
            observed.add(el);
            observer.observe(el);
          }
        } else {
          allFound = false;
        }
      });
      return allFound;
    };

    let mo: MutationObserver | null = null;
    if (!bindSections()) {
      mo = new MutationObserver(() => {
        if (bindSections()) {
          mo?.disconnect();
          mo = null;
        }
      });
      mo.observe(document.body, { childList: true, subtree: true });
    }

    return () => {
      mo?.disconnect();
      observer.disconnect();
    };
  }, [mountBelowFold]);

  const handleSidebarClick = (index: number) => {
    const targetSection = SECTIONS[index];
    if (!targetSection) return;
    const el = document.getElementById(targetSection.id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <main className="relative min-h-screen w-full overflow-x-clip bg-[#F4F7FA] text-[#001427] transition-colors duration-300 dark:bg-[#001427] dark:text-[#F5F7FA] flex flex-col">
      <IntroAnimation
        onComplete={handleIntroComplete}
        onSeventyFivePercent={handleIntroSeventyFive}
      />

      {/* Floating LineSidebar navigation + Era 00-100 scroll progress rail (zero fixed mix-blend barrier over WebGL) */}
      <AnimatePresence>
        {isIntroAnimationFinished && (
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.35, ease: [0.25, 1, 0.5, 1] }}
            className="fixed left-6 top-1/2 -translate-y-1/2 z-[82] hidden xl:block"
          >
            <LineSidebar
              items={SECTIONS.map((s) => s.label)}
              defaultActive={activeSectionIndex}
              onItemClick={handleSidebarClick}
              accentColor={isDark ? "#FFFFFF" : "#001427"}
              textColor={isDark ? "rgba(245,247,250,0.68)" : "rgba(0,20,39,0.65)"}
              markerColor={isDark ? "rgba(245,247,250,0.30)" : "rgba(0,20,39,0.30)"}
              fontSize={0.92}
              itemGap={15}
              maxShift={18}
              showIndex={true}
              showMarker={true}
              showScrollProgress={true}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col w-full">
        <div id="hero" className="w-full">
          <HeroDrop />
        </div>
        <div className="relative z-[32] w-full">
          {mountBelowFold && <AboutSection />}
        </div>
        <div className="relative z-[33] w-full">
          {mountBelowFold && <ProjectsShowcaseSection />}
        </div>
        <div className="relative w-full">
          <div id="tech-stack" className="w-full min-h-[120vh] md:min-h-[160vh] lg:min-h-[200vh]">
            {mountBelowFold && <TechStackSection />}
          </div>
          <div id="quote" className="w-full min-h-[40vh] sm:min-h-[50vh]">
            {mountBelowFold && <QuoteSection />}
          </div>
        </div>
        <div className="relative z-40 w-full">
          {mountBelowFold && <GrassFooter />}
        </div>
      </div>

      {isIntroAnimationFinished && (
        <EraNavbar activeSectionId={SECTIONS[activeSectionIndex ?? 0]?.id ?? "hero"} />
      )}

      <AnimatePresence>
        {isIntroAnimationFinished && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <div className="pointer-events-auto fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[90]">
              <ChatBot position="right" />
            </div>

            <RadialMenu
              isOpen={isRadialMenuOpen}
              onClose={() => setIsRadialMenuOpen(false)}
              isMobile={isMobileViewport}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
