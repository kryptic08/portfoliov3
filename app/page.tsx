"use client";

// Force Node.js runtime for homepage to avoid Cloudflare Edge Runtime issues
export const runtime = "nodejs";

// Prevent static generation to avoid SSR issues with GSAP
export const dynamic = "force-dynamic";

import { useState, useEffect, useRef } from "react";
import { useTheme } from "@/context/ThemeProvider";
import { useLottie } from "@/context/LottieProvider";
import { useSound } from "@/hooks/useSound";
import { useNavigation } from "@/context/NavigationProvider";
import { usePathname } from "next/navigation";
import IntroAnimation from "@/components/IntroAnimation";
import { motion, AnimatePresence } from "framer-motion";
import { NavbarMenuGlass } from "@/components/ui/navbar-menu-glass";
import DecryptedText from "@/components/DecryptedText/DecryptedText";
import GlowingEffectDemoSecond from "@/components/GlowingEffectDemoSecond";
import nextDynamic from "next/dynamic";
import ScrollReveal from "@/components/ScrollReveal";
import { JetBrains_Mono } from "next/font/google";

// Dynamic import for CircularText to avoid SSR issues
const CircularText = nextDynamic(
  () => import("@/components/CircularText/CircularText"),
  {
    ssr: false,
    loading: () => (
      <div className="w-[70px] h-[70px] sm:w-[150px] sm:h-[150px] rounded-full border-2 border-white/20 animate-spin" />
    ),
  }
);

// Dynamic import for Three.js components to avoid SSR issues
const SkillsCards = nextDynamic(() => import("@/components/ui/skills-cards"), {
  ssr: false,
  loading: () => (
    <div className="min-h-[400px] flex items-center justify-center">
      Loading...
    </div>
  ),
});
import Footer from "@/components/Footer";

// Dynamic imports for SSR-problematic components
const SkyBackground = nextDynamic(
  () =>
    import("@/components/SkyDistortion/SkyDistortion").then((mod) => ({
      default: mod.SkyBackground,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="absolute inset-0 bg-gradient-to-b from-blue-200 to-blue-100" />
    ),
  }
);

const SkyForeground = nextDynamic(
  () =>
    import("@/components/SkyDistortion/SkyDistortion").then((mod) => ({
      default: mod.SkyForeground,
    })),
  {
    ssr: false,
    loading: () => <div className="absolute inset-0 pointer-events-none" />,
  }
);

const RadialMenu = nextDynamic(
  () =>
    import("@/components/ui/radial-menu").then((mod) => ({
      default: mod.RadialMenu,
    })),
  {
    ssr: false,
    loading: () => null,
  }
);

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
});

import { useScroll, useTransform } from "framer-motion";
const TextReveal = nextDynamic(() => import("@/components/TextReveal"), {
  ssr: false,
  loading: () => <div className="opacity-0" />,
});
import PageTransition from "@/components/page-transition";
import ScrollVelocity from "@/components/ScrollVelocity";
import TechMarquee from "@/components/TechMarquee";
const DotGrid = nextDynamic(() => import("@/components/DotGrid"), {
  ssr: false,
  loading: () => <div className="fixed w-[100vw] h-[100vh] z-[45]" />,
});
import { ArrowUpRight, Stars, Sun, UserPlus } from "lucide-react";
import GlassSurface from "@/components/ui/glass-surface";
import BlobTextReveal from "@/components/BlobTextReveal";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import ChatBot from "@/components/Chatbot/ChatBot";
import Lenis from "lenis";
import TextScroll from "@/components/TextScroll";
import WeatherCompact from "@/components/ui/WeatherCompact";
import TurbulentImage from "@/components/TurbulentImage";
import Link from "next/link";
import { TextShimmer } from "@/components/ui/TextShimmer";
import DraggableStar from "@/components/ui/DraggableStar";

function ParallaxFallingVideo() {
  // Read page scroll progress [0..1]
  const { scrollYProgress } = useScroll();

  // Map scroll progress to a smooth fall distance (px)
  // Tweaked to feel natural: starts barely moving then accelerates subtly
  const y = useTransform(
    scrollYProgress,
    [0, 0.15, 0.4, 0.8, 1],
    [0, 20, 120, 260, 360]
  );
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.992]);

  return (
    <motion.video
      className="w-[195vw] sm:w-[120vw] md:w-[100vw] lg:w-[960px] max-w-[960px] max-h-[78vh] sm:max-h-[76vh] object-contain rounded-xl"
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      initial={{ y: -500 }} // Start higher for a more dramatic drop
      animate={{ y: 0 }}
      transition={{
        y: {
          duration: 1.2, // Faster duration for a quick drop
          ease: [0.19, 1, 0.21, 1], // Custom cubic-bezier for smooth, natural fall
        },
      }}
      style={{ y, willChange: "transform" }}
    >
      <source src="/lottie-scroll/Solo 3 seconds.webm" type="video/webm" />
      <source
        src="https://video.kirbycope.com/Public/Mefall.webm"
        type="video/mp4"
      />
    </motion.video>
  );
}

function getAcademicStatus() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-11 (January is 0, August is 7)

  // Academic year changes in August.
  // If it's before August, we consider it the previous academic year.
  const academicYear = month >= 7 ? year : year - 1;

  // Base year for 3rd year status (Academic Year 2025-2026)
  const thirdYearStart = 2025;

  if (academicYear < thirdYearStart) {
    // This case is for before 3rd year, can be adjusted if needed.
    return "3rd Year";
  } else if (academicYear === thirdYearStart) {
    return "3rd Year";
  } else if (academicYear === thirdYearStart + 1) {
    return "4th Year";
  } else {
    return "Graduate";
  }
}

export default function Home() {
  // Add SSR safety check
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    // Only initialize Lenis on client side
    if (!isClient) return;

    const lenis = new Lenis();
    function raf(time: any) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
    };
  }, [isClient]);

  const { theme } = useTheme();
  const { play } = useSound();
  const { setNavigationSource, setShouldTriggerTransition } = useNavigation();
  const pathname = usePathname();
  const {
    setStartLottie,
    setTheme: setLottieTheme,
    setIntroComplete,
    setScrollableHeight,
  } = useLottie();
  const [isIntroAnimationFinished, setIsIntroAnimationFinished] =
    useState(false);
  const [isRadialMenuOpen, setIsRadialMenuOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const spacerRef = useRef<HTMLDivElement>(null);

  // Handle window resize to determine if desktop
  useEffect(() => {
    // Only run on client side
    if (typeof window === "undefined" || !isClient) return;

    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 768);
    };

    // Set initial value
    handleResize();

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [isClient]);

  useEffect(() => {
    setLottieTheme(theme === "dark" ? "dark" : "light");
  }, [theme, setLottieTheme]);

  useEffect(() => {
    if (isIntroAnimationFinished && spacerRef.current) {
      // Use a longer delay to ensure layout is stable
      const timeoutId = setTimeout(() => {
        if (spacerRef.current) {
          setScrollableHeight(spacerRef.current.offsetHeight);
        }
      }, 500); // Increased delay

      return () => clearTimeout(timeoutId);
    }
  }, [isIntroAnimationFinished, setScrollableHeight]);

  const handleIntroComplete = () => {
    setIsIntroAnimationFinished(true);
    setIntroComplete(true);
    // Remove the automatic scroll to top that might interfere
  };

  const handleIntroSeventyFive = () => {
    setStartLottie(true);
  };

  // ESC key listener for desktop radial menu only
  useEffect(() => {
    // Only run on client side
    if (typeof window === "undefined" || !isClient) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isDesktop && isIntroAnimationFinished) {
        // Set navigation source to modal toggle to prevent transitions and scroll reset
        setNavigationSource("modal-toggle");
        setShouldTriggerTransition(false);
        setIsRadialMenuOpen(!isRadialMenuOpen);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [
    isRadialMenuOpen,
    isIntroAnimationFinished,
    isDesktop,
    setNavigationSource,
    setShouldTriggerTransition,
    isClient, // Add isClient dependency
  ]);

  const handleMenuToggle = () => {
    // Set navigation source to modal toggle to prevent transitions
    setNavigationSource("modal-toggle");
    setShouldTriggerTransition(false);
    setIsRadialMenuOpen(!isRadialMenuOpen);
  };

  return (
    <>
      {/* Fixed navbar and music controls - centered together */}
      {isIntroAnimationFinished && (
        <div className="fixed bottom-4 left-4 right-4 z-[9999] flex justify-center items-center gap-4 pointer-events-none">
          <div className="pointer-events-auto absolute left-10 bottom-1/16 transform -translate-y-1/2">
            <NavbarMenuGlass onMenuToggle={handleMenuToggle} />
          </div>
        </div>
      )}

      <PageTransition>
        <main className="min-h-screen w-full bg-gray-100 dark:bg-gray-950 transition-colors duration-300 relative">
          <IntroAnimation
            onComplete={handleIntroComplete}
            onSeventyFivePercent={handleIntroSeventyFive}
          />

          <AnimatePresence>
            {/* Chat assistant floating */}
            <div className="pointer-events-auto fixed bottom-6 right-6 z-[90]">
              <ChatBot position="right" />
            </div>
            {isIntroAnimationFinished && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
              >
                {/* ================= HERO SECTION ================= */}
                <section
                  id="hero"
                  className="relative w-full min-h-screen overflow-hidden"
                >
                  {/* Background */}
                  <SkyBackground
                    className="absolute inset-0 z-0 pointer-events-auto"
                    distortion={true}
                  />
                  {/* Dot Grid (decor) */}
                  <div className="pointer-events-none fixed inset-0 z-10">
                    <DotGrid
                      dotSize={1}
                      gap={15}
                      baseColor="#b3b9c9/60"
                      activeColor="#b3b9c9"
                      proximity={150}
                      shockRadius={250}
                      shockStrength={5}
                      resistance={750}
                      returnDuration={1.5}
                    />
                  </div>
                  {/* Video + Interactive Star */}
                  <div className="relative flex items-center justify-center w-full h-full z-20 px-3 sm:px-6">
                    {/* Draggable Star placed above video and centered */}
                    <div
                      className="pointer-events-auto absolute top-[30vh] left-1/2 -translate-x-1/2 z-50"
                      aria-label="Scroll trigger"
                    >
                      <DraggableStar size={40} maxDragDistance={10} />
                    </div>
                    <motion.div
                      className="w-full flex justify-center fixed top-[16vh] sm:top-[16vh] md:top-[18vh] lg:top-[20vh] px-3 sm:px-6 pointer-events-none"
                      initial={{ opacity: 1 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.4, ease: "easeOut" }}
                    >
                      <ParallaxFallingVideo />
                    </motion.div>
                  </div>
                  {/* Foreground atmospheric layer */}
                  <SkyForeground
                    className="pointer-events-none absolute inset-0 z-30"
                    distortion={true}
                  />
                  {/* Circular Scroll Indicator */}
                  <div className="fixed top-1/2 right-2 lg:right-20 sm:right-5 md:right-6 -translate-y-1/2 z-10 scale-90 sm:scale-100 pointer-events-none">
                    <ScrollReveal variant="scale" delay={0.2}>
                      <CircularText
                        className="font-jetbrains-mono"
                        text="Scroll Down For More -"
                        spinDuration={30}
                      />
                    </ScrollReveal>
                  </div>
                  {/* Scroll button */}
                  <button
                    onClick={() => {
                      const footerElement = document.querySelector("#footer");
                      if (footerElement) {
                        footerElement.scrollIntoView({
                          behavior: "smooth",
                          block: "start",
                          inline: "nearest",
                        });
                      } else {
                        window.scrollTo({
                          top: document.documentElement.scrollHeight,
                          behavior: "smooth",
                        });
                      }
                    }}
                    className="absolute bottom-[18vh] left-1/2 -translate-x-1/2 z-50"
                  ></button>
                  {/* HERO Text Left */}
                  <div className="absolute top-5 left-0 z-50 p-4 sm:p-8 lg:p-10">
                    {/* Theme toggle (kept near original visual position) */}
                    <div className="absolute top-4 right-4 z-9999">
                      <ThemeToggle />
                    </div>
                    <TextReveal
                      key={`portfolio-${pathname}`}
                      delay={0.3}
                      duration={1.0}
                    >
                      <h1 className="font-inter-tight font-semibold text-center md:text-left text-[clamp(2.5rem,12vw,5rem)] text-white drop-shadow-lg">
                        PORTFOLIO
                      </h1>
                      <p className="font-inter-tight font-semibold text-2xl lg:text-sm sm:text-base md:text-lg text-white drop-shadow-lg text-center sm:text-left">
                        <span className="italic">V3, Redesigned.</span>
                        <br className="hidden sm:block lg:hidden" />
                        <span className="ml-2">
                          CS {getAcademicStatus()}
                          <span className="font-inter-tight font-extrabold italic">
                            {" "}
                            - Falling into the AI World
                          </span>
                        </span>
                      </p>
                    </TextReveal>
                  </div>
                  {/* HERO Text Right */}
                  <div className="absolute bottom-[13vh] right-[5vw] z-50 p-4 sm:p-8 lg:p-10">
                    <TextReveal
                      key={`kirby-${pathname}`}
                      threshold="top 100%"
                      delay={0.6}
                      duration={1.0}
                    >
                      <h1 className="font-inter-tight font-semibold text-[clamp(2.5rem,12vw,5rem)] text-white drop-shadow-lg">
                        KIRBY COPE
                      </h1>
                      <p className="font-inter-tight font-semibold text-sm sm:text-base md:text-lg text-white drop-shadow-lg">
                        Trying to not get replaced by AI — just press tab to add
                        more text
                      </p>
                    </TextReveal>
                    <div className="mt-4">
                      <WeatherCompact city="Bicol" />
                    </div>
                  </div>
                  {/* Transition cloud overlays (kept absolute, lowered z) */}
                </section>

                {/* ================= ABOUT SECTION ================= */}
                <section
                  id="about"
                  className="relative bg-gray-100 dark:bg-gray-950 z-40 pt-[25vh]"
                >
                  <div className="absolute lg:top-[-55vh] xs:top-[-48vh] left-0 w-full h-[95vh] z-30 pointer-events-none select-none">
                    <TurbulentImage
                      className="w-full h-full relative scale-125"
                      baseFrequency={0.02}
                      numOctaves={5}
                      scale={10}
                      animationSpeed={0.25}
                    >
                      <img
                        className="w-full h-full object-cover"
                        src="/Sky/Transi.png"
                        alt="transition cloud"
                      />
                    </TurbulentImage>
                  </div>
                  <section
                    className={`w-full ${
                      theme === "light" ? "bg-gray-100" : "bg-gray-950"
                    } transition-colors duration-300`}
                  >
                    <div className="static bottom-2 pt-40">
                      <ScrollVelocity
                        texts={["WEB DEVELOPER", "DESIGNER", "ANIMATOR"]}
                        velocity={60}
                        className="pb-1 font-inter-tight custom-scroll-text"
                      />
                    </div>
                    <div
                      id="about"
                      className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-16 md:py-24 relative z-90"
                    >
                      <ScrollReveal variant="slideUp" duration={0.4}>
                        <div className="w-full text-center mb-10 md:mb-14 pt-4 md:pt-10">
                          <div
                            className={`w-full h-px mb-6 md:mb-8 bg-gradient-to-r ${
                              theme === "light"
                                ? "from-gray-300/20 via-gray-500/50 to-gray-300/20"
                                : "from-gray-700/20 via-gray-500/50 to-gray-700/20"
                            } transition-colors duration-300`}
                          />
                          <ScrollReveal variant="slideUp" delay={0.2}>
                            <h1
                              className={`font-inter-tight text-[clamp(3rem,12vw,6.5rem)] font-semibold uppercase ${
                                theme === "light"
                                  ? "text-gray-800"
                                  : "text-white"
                              } flex items-center justify-center gap-2 transition-colors duration-300 tracking-wide`}
                            >
                              ABOUT ME
                            </h1>
                          </ScrollReveal>
                          <ScrollReveal variant="slideUp" delay={0.2}>
                            <div className="flex flex-col items-center justify-center mb-8">
                              <img
                                src="/Sky/Sculpt.png"
                                alt="Me as a sculpture"
                                className="absolute w-[180vw] max-w-full top-[-10vh] sm:max-w-none sm:w-[120vw] sm:top-[-15vh] md:w-[100vw] md:top-[-20vh] lg:w-[1080px] lg:top-[-35vh] max-h-[78vh] sm:max-h-[76vh] object-contain rounded-xl pointer-events-none "
                              />
                            </div>
                          </ScrollReveal>
                        </div>
                      </ScrollReveal>
                      <div className="max-w-full mx-auto px-2 sm:px-6 md:px-10">
                        <ScrollReveal variant="slideUp" delay={0.2}>
                          <DecryptedText
                            text="I Mix Design, Animation, and Code to create a unique digital experience that converts. User Interface and Experience that drops!"
                            speed={10}
                            maxIterations={45}
                            sequential={true}
                            revealDirection="start"
                            className="font-inter-tight text-gray-900 dark:text-white text-[clamp(1.5rem,5vw,2.8rem)] font-bold uppercase transition-colors duration-300"
                            encryptedClassName="text-gray-500"
                            parentClassName="text-justify mb-12 md:mb-20 max-w-[100vw] mx-auto sm:max-w-none"
                            textSize=""
                          />
                        </ScrollReveal>

                        <div className="relative w-[100%] py-9 center object-center origin-center">
                          <ScrollReveal variant="scale" threshold={0.2}>
                            <GlowingEffectDemoSecond />
                          </ScrollReveal>
                        </div>
                      </div>
                      <div className="w-[100%] mx-auto min-h-screen bg-gray-100 dark:bg-gray-950 flex items-center justify-center">
                        <ScrollReveal variant="slideUp">
                          <div
                            id="tech-stack"
                            className="lg:scale-100 flex flex-grow relative h-[100vh] w-full items-center justify-center"
                          >
                            <TechMarquee />
                          </div>
                        </ScrollReveal>
                      </div>
                    </div>
                  </section>
                </section>

                {/* ================= TECH STACK SECTION ================= */}
                <section
                  id="tech-stack"
                  className={`w-full ${
                    theme === "light" ? "bg-gray-100" : "bg-gray-950"
                  } transition-colors duration-300`}
                >
                  <h1 className="font-inter-tight text-gray-900 dark:text-white font-semibold uppercase text-center text-lg sm:text-xl md:text-2xl">
                    Technologies I Use in creating this portfolio
                  </h1>
                  <div className="flex md:flex-row flex-col scale-75 md:scale-[90%] left-1/2 -translate-x-1/2 h-[60vh] sm:h-[70vh] md:h-[90vh] w-[95vw] z-[150] relative ">
                    <BlobTextReveal
                      text="<Next.js/> <Tailwind/> <Framer Motion/> <GSAP/> <Supabase/> <Lenis/> <Lucide/>"
                      className="flex font-inter-tight text-gray-900 max-w-full md:max-w-[75%] dark:text-white font-bold uppercase justify-items-start xs:left-1/2"
                      skeletonColor="hsl(200 20% 30%)"
                      paddingX={60}
                      paddingY={1}
                      fontSize="50px"
                      revealSpeed={5} // Faster reveal
                      cascadeDelay={0.2} // 200ms delay between each word
                    />
                    <BlobTextReveal
                      text="After Effects Blender Illustrator Photoshop"
                      className="font-inter-tight text-gray-900 max-w-full md:max-w-[90%] dark:text-white font-semibold ml-2 items-center justify-center xs:left-1/2"
                      skeletonColor="hsl(200 20% 30%)"
                      paddingX={15}
                      paddingY={1}
                      fontSize="25px"
                      revealSpeed={5} // Faster reveal
                      cascadeDelay={0.2} // 200ms delay between each word
                    />
                  </div>
                  <div className="my-[20vh] sm:my-[20vh] md:my-[20vh]"></div>
                </section>
                {/* ================= AI QUOTE SECTION ================= */}
                <section
                  className={`w-full ${
                    theme === "light" ? "bg-gray-100" : "bg-gray-950"
                  } transition-colors duration-300 z-40`}
                >
                  <div className="flex flex-row xs:flex-col xs:scale-[0.75] max-w-[full-30%] lg:max-h-[60%] font-inter-tight font-semibold uppercase my-2 ">
                    <TextScroll
                      enableBlur={true}
                      baseOpacity={0.15}
                      baseRotation={-3}
                      textClassName="sticky text-red-900 dark:text-red-900 text-center text-[clamp(2.5rem,10vw,8.75rem)] text-justify max-w-full "
                    >
                      "AI will replace you"
                    </TextScroll>
                    <TextScroll
                      enableBlur={true}
                      baseOpacity={0.15}
                      baseRotation={2}
                      blurStrength={30}
                      textClassName="text-gray-900 dark:text-white text-right text-[clamp(2.5rem,10vw,8.75rem)] text-center max-w-full "
                    >
                      Why fall against your will,
                    </TextScroll>
                  </div>
                  <div className="flex flex-row max-w-full xs:scale-[0.75] justify-items-center gap-4 font-inter-tight font-semibold justify-center uppercase my-2 mx-4 ">
                    <TextScroll
                      enableBlur={true}
                      baseOpacity={0.15}
                      baseRotation={2}
                      blurStrength={30}
                      textClassName="text-purple-900 dark:text-purple text-center text-[clamp(2.5rem,10vw,8.75rem)] text-center justify-center max-w-full "
                    >
                      when you can rise above it?
                    </TextScroll>
                  </div>
                </section>
                <div className="absolute xs:bottom-[93vh] lg:bottom-[80vh] xl:bottom-[50vh] md:bottom-[35vh] bottom-[-100vh] left-0 w-full h-[100vh] z-30 pointer-events-none select-none">
                  <TurbulentImage
                    className="w-full h-full relative scale-125"
                    baseFrequency={0.02}
                    numOctaves={5}
                    scale={10}
                    animationSpeed={0.25}
                  >
                    <img
                      className="w-full h-full object-cover"
                      src="/Sky/Transi.png"
                      alt="transition cloud"
                    />
                  </TurbulentImage>
                </div>

                {/* ================= FOOTER SECTION ================= */}
                <footer className="relative w-full z-50 pt-32">
                  <Footer />
                </footer>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Single Radial Menu instance - shows for both mobile and desktop */}
          {isIntroAnimationFinished && (
            <RadialMenu
              isOpen={isRadialMenuOpen}
              onClose={() => setIsRadialMenuOpen(false)}
              isMobile={!isDesktop}
            />
          )}
        </main>
      </PageTransition>
    </>
  );
}
