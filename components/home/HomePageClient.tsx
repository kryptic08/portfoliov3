"use client";

import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import IntroAnimation from "@/components/IntroAnimation";
import Footer from "@/components/Footer";
import { NavbarMenuGlass } from "@/components/ui/navbar-menu-glass";
import AboutSection from "@/components/home/AboutSection";
import TechStackSection from "@/components/home/TechStackSection";
import QuoteSection from "@/components/home/QuoteSection";
import HeroDrop from "@/components/home/Hero+Drop";
import { useHomeState } from "@/hooks/useHomeState";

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

export default function HomePageClient() {
  const {
    isIntroAnimationFinished,
    isRadialMenuOpen,
    setIsRadialMenuOpen,
    handleIntroComplete,
    handleIntroSeventyFive,
    handleMenuToggle,
  } = useHomeState();

  return (
    <main className="relative min-h-screen w-full overflow-x-clip bg-gray-100 transition-colors duration-300 dark:bg-gray-950 flex flex-col">
      <IntroAnimation
        onComplete={handleIntroComplete}
        onSeventyFivePercent={handleIntroSeventyFive}
      />

      <div className="flex flex-col w-full">
        <HeroDrop />
        <AboutSection />
        <TechStackSection />
        <QuoteSection />
        <div id="footer" className="relative z-50 pt-10">
          <Footer />
        </div>
      </div>

      <AnimatePresence>
        {isIntroAnimationFinished && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <div className="pointer-events-none fixed top- left-0 right-0 z-[9999] flex items-center justify-center">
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
