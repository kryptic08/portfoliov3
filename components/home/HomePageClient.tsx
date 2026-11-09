"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import IntroAnimation from "@/components/IntroAnimation";
import { NavbarMenuGlass } from "@/components/ui/navbar-menu-glass";
import HeroDrop from "@/components/home/Hero+Drop";
import LineSidebar from "@/components/ui/line-sidebar";
import { useHomeState } from "@/hooks/useHomeState";

const AboutSection = dynamic(() => import("@/components/home/AboutSection"));
const TechStackSection = dynamic(() => import("@/components/home/TechStackSection"));
const QuoteSection = dynamic(() => import("@/components/home/QuoteSection"));
const Footer = dynamic(() => import("@/components/Footer"));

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
  { id: "about", label: "About" },
  { id: "tech-stack", label: "Tech Stack" },
  { id: "quote", label: "Quote" },
  { id: "footer", label: "Footer" },
];

export default function HomePageClient() {
  const {
    isIntroAnimationFinished,
    isRadialMenuOpen,
    setIsRadialMenuOpen,
    handleIntroComplete,
    handleIntroSeventyFive,
    handleMenuToggle,
  } = useHomeState();

  const [activeSectionIndex, setActiveSectionIndex] = useState<number | null>(0);

  const [mountBelowFold, setMountBelowFold] = useState(false);

  // Mount below-the-fold sections after intro reaches 75%, first scroll/interaction, or idle fallback
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isIntroAnimationFinished) {
      setMountBelowFold(true);
      return;
    }

    const triggerMount = () => setMountBelowFold(true);

    window.addEventListener("scroll", triggerMount, { passive: true, once: true });
    window.addEventListener("wheel", triggerMount, { passive: true, once: true });
    window.addEventListener("touchmove", triggerMount, { passive: true, once: true });
    window.addEventListener("keydown", triggerMount, { passive: true, once: true });

    return () => {
      window.removeEventListener("scroll", triggerMount);
      window.removeEventListener("wheel", triggerMount);
      window.removeEventListener("touchmove", triggerMount);
      window.removeEventListener("keydown", triggerMount);
    };
  }, [isIntroAnimationFinished]);

  // Scroll observer to update active section in LineSidebar
  useEffect(() => {
    if (typeof window === "undefined" || !mountBelowFold) return;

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
      { threshold: 0.3 }
    );

    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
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
    <main className="relative min-h-screen w-full overflow-x-clip bg-gray-100 transition-colors duration-300 dark:bg-gray-950 flex flex-col">
      <IntroAnimation
        onComplete={handleIntroComplete}
        onSeventyFivePercent={handleIntroSeventyFive}
      />

      {/* Floating LineSidebar navigation for each homepage section */}
      <AnimatePresence>
        {isIntroAnimationFinished && (
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="fixed left-6 top-1/2 -translate-y-1/2 z-40 hidden xl:block"
          >
            <LineSidebar
              items={SECTIONS.map((s) => s.label)}
              defaultActive={activeSectionIndex}
              onItemClick={handleSidebarClick}
              accentColor="#A855F7"
              textColor="#9CA3AF"
              markerColor="#4B5563"
              fontSize={0.95}
              itemGap={18}
              maxShift={20}
              showIndex={true}
              showMarker={true}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col w-full">
        <div id="hero" className="w-full">
          <HeroDrop />
        </div>
        <div id="about" className="w-full min-h-[70vh]">
          {mountBelowFold && <AboutSection />}
        </div>
        <div id="tech-stack" className="w-full min-h-[200vh]">
          {mountBelowFold && <TechStackSection />}
        </div>
        <div id="quote" className="w-full min-h-[50vh]">
          {mountBelowFold && <QuoteSection />}
        </div>
        <div id="footer" className="relative z-50 pt-10 w-full min-h-[40vh]">
          {mountBelowFold && <Footer />}
        </div>
      </div>

      <AnimatePresence>
        {isIntroAnimationFinished && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <div className="pointer-events-none fixed top-0 left-0 right-0 z-[9999] flex items-center justify-center">
              <div className="pointer-events-auto">
                <NavbarMenuGlass onMenuToggle={handleMenuToggle} />
              </div>
            </div>

            <div className="pointer-events-auto fixed bottom-6 right-6 z-[90]">
              <ChatBot position="right" />
            </div>

            <RadialMenu
              isOpen={isRadialMenuOpen}
              onClose={() => setIsRadialMenuOpen(false)}
              isMobile={false}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
