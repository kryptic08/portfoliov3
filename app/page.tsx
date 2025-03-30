"use client";
import { useState, useEffect, lazy, Suspense } from "react";
import Hello, { CopeText } from "@/components/Hello";
import IntroAnimation from "@/components/IntroAnimation";
import { NavbarMenu } from "@/components/ui/navbar-menu";
import { GlowingEffect } from "@/components/ui/glowing-effect";
import { GlowingButton } from "@/components/ui/glowing-button";
import { GlassButton } from "@/components/ui";
import { JetBrains_Mono } from "next/font/google";
import TechMarquee from "@/components/TechMarquee";
import {
  Box,
  Lock,
  Search,
  Settings,
  Sparkles,
  MapPin,
  Cpu,
  Pin,
  PenTool,
  InfoIcon,
  Github,
  Linkedin,
  Mail,
  ExternalLink,
  FileCode,
  Code,
  Briefcase,
  ArrowBigUpDash,
  ArrowBigDownDash,
} from "lucide-react";
import { FiArrowRight } from "react-icons/fi";
import CircularText from "@/components/CircularText/CircularText";
import DecryptedText from "@/components/DecryptedText/DecryptedText";
import ProjectsGrid from "@/components/projects-grid";
import { getProjects } from "@/data/projects";
import { featuredProjects } from "@/data/featured-projects";
import Footer from "@/components/Footer";
import SkillsCards from "@/components/ui/skills-cards";
import GlowingEffectDemoSecond from "@/components/GlowingEffectDemoSecond";
import ImageWithPriority from "@/components/ImageWithPriority";
import { FeaturedProjectsSection } from "@/components/featured-projects-section";
import { Project } from "@/components/projects-grid";
import { useTheme } from "@/context/ThemeProvider";
import ScrollReveal from "@/components/ScrollReveal";
import ChatBot from "@/components/Chatbot/ChatBot";

// Preload Lanyard immediately rather than lazy-loading it
import Lanyard from "@/components/Lanyard/Lanyard";
import { motion } from "framer-motion";

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
});

export default function Home() {
  const { theme } = useTheme();
  const [introComplete, setIntroComplete] = useState(false);
  const [startMainAnimations, setStartMainAnimations] = useState(false);
  const [startLanyardAnimation, setStartLanyardAnimation] = useState(false);
  const [contentLoaded, setContentLoaded] = useState(false);
  const [assetsReady, setAssetsReady] = useState(false);
  const [startIntro, setStartIntro] = useState(false);
  const [navbarHeight, setNavbarHeight] = useState(70); // Default height in pixels
  const [initialProjects, setInitialProjects] = useState<Project[]>([]); // Fix the typing here

  // Check if critical assets are loaded before starting intro
  useEffect(() => {
    if (typeof window !== "undefined") {
      if (window.criticalAssetsLoaded) {
        console.log("Assets already loaded - starting intro");
        setAssetsReady(true);
        setStartIntro(true);
      } else {
        console.log("Waiting for assets to load before starting intro");
        const handleAssetsLoaded = () => {
          console.log("Assets now loaded - starting intro");
          setAssetsReady(true);
          setStartIntro(true);
        };
        window.addEventListener("criticalAssetsLoaded", handleAssetsLoaded);
        // Failsafe - start intro after 2s max
        const timer = setTimeout(() => {
          console.log("Failsafe: Starting intro after timeout");
          setAssetsReady(true);
          setStartIntro(true);
        }, 2000);

        return () => {
          window.removeEventListener(
            "criticalAssetsLoaded",
            handleAssetsLoaded
          );
          clearTimeout(timer);
        };
      }
    }
  }, []);

  // Measure navbar height on component mount
  useEffect(() => {
    if (typeof window !== "undefined" && introComplete) {
      const navbar = document.querySelector(".navbar-container");
      if (navbar) {
        const height = navbar.getBoundingClientRect().height;
        setNavbarHeight(height);
      }
    }
  }, [introComplete]);

  // After intro completes, start main animations immediately
  useEffect(() => {
    if (introComplete) {
      // Start main UI animations immediately
      setStartMainAnimations(true);

      // Start Lanyard animation after a short delay
      const lanyardTimer = setTimeout(() => {
        setStartLanyardAnimation(true);
      }, 400); // Reduced from 800ms for faster display

      return () => {
        clearTimeout(lanyardTimer);
      };
    }
  }, [introComplete]);

  // Initialize with empty array, then fetch projects
  useEffect(() => {
    async function loadInitialProjects() {
      try {
        // Fetch featured projects from database instead of using static import
        const projectData = await getProjects();
        setInitialProjects(projectData);

        // No need to use the static featuredProjects import
        // The FeaturedProjectsSection component will fetch directly from the database
      } catch (error) {
        console.error("Error loading projects:", error);
      }
    }

    loadInitialProjects();
  }, []);

  return (
    <main
      className={`${jetbrains.className} relative min-h-screen w-full ${
        theme === "light"
          ? "bg-gray-50 text-purple-900"
          : "bg-gray-950 text-white"
      } flex flex-col scrollbar-hide transition-colors duration-300`}
    >
      {/* Only show intro animation when assets are ready */}
      {startIntro && (
        <IntroAnimation onComplete={() => setIntroComplete(true)} />
      )}

      {/* Show skip intro button if assets are loaded but intro isn't complete */}
      {assetsReady && !introComplete && (
        <button
          onClick={() => setIntroComplete(true)}
          className={`fixed bottom-4 right-4 z-[100] ${
            theme === "light"
              ? "bg-gray-200 text-purple-900 hover:bg-gray-300"
              : "bg-gray-800 text-white hover:bg-gray-700"
          } px-4 py-2 rounded-md text-sm transition-colors`}
        >
          Skip Intro
        </button>
      )}

      {/* Navbar - this stays fixed */}
      <div
        className={`fixed top-0 left-0 right-0 w-full py-4 px-5 sm:px-10 z-50 ${
          theme === "light"
            ? "bg-gray-50/60 backdrop-blur-md border-b border-gray-200/20"
            : "bg-gray-950/60 backdrop-blur-md border-b border-gray-800/20"
        } navbar-container transition-colors duration-300`}
      >
        <NavbarMenu title="Portfolio" />
      </div>

      {/* Add padding to prevent content from going under navbar */}
      <div className="pt-[70px] flex flex-col w-full overflow-hidden scrollbar-hide">
        {/* Header section with Lanyard - this scrolls out */}
        <div className="relative h-[100vh] w-full overflow-hidden scrollbar-hide">
          <div className="relative h-full w-full scrollbar-hide">
            {/* Background Image Layer */}
            <div
              className="absolute inset-0 pointer-events-none select-none z-0 background-image-layer"
              style={{
                backgroundImage: "url('/BG.png')",
                backgroundPosition: "center bottom",
                backgroundSize: "120% auto",
                backgroundRepeat: "no-repeat",
                opacity: theme === "light" ? 0.3 : 0.5,
              }}
              aria-hidden="true"
            />
            {/* Create stacking contexts with explicit z-indices */}
            <div className="relative w-full h-full overflow-hidden">
              {/* Removed the glass SVG logo as requested */}

              <div
                id="home"
                className="absolute inset-0 z-[5] pointer-events-none h-full"
              >
                <Hello shouldAnimate={startMainAnimations} />
              </div>

              {/* Always load Lanyard component upfront, just control animation */}
              <Lanyard
                shouldAnimate={startLanyardAnimation}
                navbarHeight={navbarHeight}
              />

              {/* Centered glass container with text and button - improved responsive positioning */}
              <motion.div
                className="absolute 
                  top-[45%] left-[10%] 
                  transform 
                  -translate-x-1/2 translate-y-[40%]
                  z-[45] pointer-events-auto
                  w-auto max-w-[80%] sm:max-w-md"
                initial={{ opacity: 0, y: 20 }}
                animate={
                  startMainAnimations
                    ? { opacity: 1, y: 0 }
                    : { opacity: 0, y: 20 }
                }
                transition={{ delay: 1.4, duration: 0.5 }}
              >
                <div
                  className={`relative overflow-hidden backdrop-blur-md ${
                    theme === "light" ? "bg-purple-800/30" : "bg-black/10"
                  } rounded-tr-2xl rounded-br-2xl rounded-bl-2xl 
                  p-1.5 sm:p-5 
                  border ${
                    theme === "light"
                      ? "border-purple-300/40"
                      : "border-white/10"
                  } shadow-xl 
                  scale-[0.55] sm:scale-100 origin-top-left`}
                >
                  {/* Shine effect */}
                  <div className="absolute -inset-1 bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-[15deg] animate-shine opacity-95" />

                  <div className="relative z-10">
                    <h3 className="text-left text-white text-xs sm:text-lg mb-1 sm:mb-3 font-semibold">
                      Yo! What's up?
                    </h3>
                    <p className="text-left text-white/80 text-[0.6rem] sm:text-sm mb-1 sm:mb-4">
                      Let's work together! I'm always open to new opportunities!
                    </p>
                    <div className="flex justify-left">
                      <GlassButton
                        text="Let's work!"
                        endIcon={ArrowBigDownDash}
                        iconPosition="end"
                        variant="accent"
                        size="sm"
                        onClick={() => {
                          const contactSection =
                            document.getElementById("contact");
                          if (contactSection) {
                            contactSection.scrollIntoView({
                              behavior: "smooth",
                            });
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Replace GlassIcon examples with direct glass SVG social icons */}
              <motion.div
                className="absolute bottom-12 right-10 z-[45] flex gap-6 items-center"
                initial={{ opacity: 0, y: 20 }}
                animate={
                  startMainAnimations
                    ? { opacity: 1, y: 0 }
                    : { opacity: 0, y: 20 }
                }
                transition={{ delay: 1.8, duration: 0.5 }}
              >
                {/* Github with glass effect */}
                <div
                  className="relative cursor-pointer hover:scale-110 transition-transform"
                  onClick={() =>
                    window.open("https://github.com/kirbycope", "_blank")
                  }
                >
                  <div className="absolute inset-0 opacity-40 blur-[2px]">
                    <Github
                      size={28}
                      color={
                        theme === "light"
                          ? "rgba(0, 0, 0, 0.5)"
                          : "rgba(255, 255, 255, 0.2)"
                      }
                      strokeWidth={0.5}
                    />
                  </div>
                  <div className="relative z-10">
                    <Github
                      size={24}
                      color={
                        theme === "light" ? "white" : "rgba(255, 255, 255, 0.9)"
                      }
                      className="drop-shadow-md animate-bounce"
                      style={{
                        animationDuration: "1.5s",
                        filter: `drop-shadow(0 0 2px ${
                          theme === "light"
                            ? "rgba(255, 255, 255, 0.9)"
                            : "rgba(255, 255, 255, 0.8)"
                        })`,
                      }}
                    />
                  </div>
                </div>

                {/* LinkedIn with glass effect */}
                <div
                  className="relative cursor-pointer hover:scale-110 transition-transform"
                  onClick={() =>
                    window.open("https://linkedin.com/in/kirbycope", "_blank")
                  }
                >
                  <div className="absolute inset-0 opacity-40 blur-[2px]">
                    <Linkedin
                      size={28}
                      color={
                        theme === "light"
                          ? "rgba(0, 0, 0, 0.5)"
                          : "rgba(180, 180, 180, 0.2)"
                      }
                      strokeWidth={0.5}
                    />
                  </div>
                  <div className="relative z-10">
                    <Linkedin
                      size={24}
                      color={
                        theme === "light" ? "white" : "rgba(180, 180, 180, 0.9)"
                      }
                      className="drop-shadow-md"
                      style={{
                        filter: `drop-shadow(0 0 2px ${
                          theme === "light"
                            ? "rgba(255, 255, 255, 0.9)"
                            : "rgba(180, 180, 180, 0.8)"
                        })`,
                      }}
                    />
                  </div>
                </div>

                {/* Mail with glass effect */}
                <div
                  className="relative cursor-pointer hover:scale-110 transition-transform"
                  onClick={() =>
                    window.open("mailto:kirbycope@gmail.com", "_blank")
                  }
                >
                  <div className="absolute inset-0 opacity-40 blur-[2px]">
                    <Mail
                      size={28}
                      color={
                        theme === "light"
                          ? "rgba(147, 51, 234, 0.5)"
                          : "rgba(147, 51, 234, 0.3)"
                      }
                      strokeWidth={0.5}
                    />
                  </div>
                  <div className="relative z-10">
                    <Mail
                      size={24}
                      color={
                        theme === "light" ? "white" : "rgba(216, 180, 254, 0.9)"
                      }
                      className="drop-shadow-md animate-oscillate"
                      style={{
                        animationDuration: "2s",
                        filter: `drop-shadow(0 0 2px ${
                          theme === "light"
                            ? "rgba(216, 180, 254, 0.9)"
                            : "rgba(216, 180, 254, 0.9)"
                        })`,
                      }}
                    />
                  </div>
                </div>
              </motion.div>

              <div className="absolute inset-0 z-[30] pointer-events-none">
                <CopeText shouldAnimate={startMainAnimations} />
              </div>

              {/* Add CircularText here - Updated positioning for better mobile experience */}
              <div
                className={`absolute top-1/2 right-4 z-[40] flex items-end justify-end pointer-events-auto 
                        sm:top-1/4 sm:right-20 
                        md:top-1/4 md:right-24
                        lg:top-1/4 lg:right-28
                        scale-75 sm:scale-90 md:scale-100
                        transition-transform duration-300 hover:scale-110 hover:rotate-12
                        ${
                          startMainAnimations ? "opacity-100" : "opacity-0"
                        } transition-opacity duration-500`}
              >
                <CircularText text="KIRBYCOPE * PORTFOLIO " />
              </div>
            </div>
          </div>
        </div>

        {/* Visual connector between sections - increased height for smoother transition */}
        <div
          className={`h-48 ${
            theme === "light"
              ? "bg-gradient-to-b from-gray-50 to-gray-50/50"
              : "bg-gradient-to-b from-gray-950 to-gray-950/50"
          } relative w-full transition-colors duration-300`}
        >
          {" "}
          <div
            id="about"
            className={`absolute inset-x-0 top-0 h-px ${
              theme === "light"
                ? "bg-gradient-to-r from-transparent via-gray-300/20 to-transparent"
                : "bg-gradient-to-r from-transparent via-gray-400/20 to-transparent"
            }`}
          ></div>
        </div>

        {/* About Me section - now properly structured with ID */}
        <section
          className={`w-full ${
            theme === "light" ? "bg-gray-50/30" : "bg-gray-950/30"
          } backdrop-blur-sm min-h-screen transition-colors duration-300`}
        >
          {/* Section header with separator line */}
          <ScrollReveal variant="slideUp" duration={0.7}>
            <div className="w-full text-center mb-16 pt-12">
              {/* Themed separator line above section heading - thinner but full width */}
              <div
                className={`w-full h-[1px] mb-8 ${
                  theme === "light"
                    ? "bg-gradient-to-r from-purple-200/20 via-purple-400/50 to-purple-200/20"
                    : "bg-gradient-to-r from-gray-700/20 via-gray-500/50 to-gray-700/20"
                } transition-colors duration-300`}
              />
              <h1
                className={`text-3xl md:text-4xl font-bold ${
                  theme === "light" ? "text-purple-900" : "text-white"
                } flex items-center justify-center gap-2 transition-colors duration-300`}
              >
                About Me
                <InfoIcon className="h-6 w-6 md:h-7 md:w-7" />
              </h1>
            </div>
          </ScrollReveal>

          <div className="max-w-5xl mx-auto px-5 sm:px-10">
            <ScrollReveal variant="fadeIn" delay={0.2}>
              <DecryptedText
                text="Hello My Name is Kirby Cope I am currently a 2nd Year Computer Science Student, I am proficient both in design, animation, and has a deep/intermidiate understanding about coding, eagerly learning more every day and always updated to latest tech news"
                speed={10}
                maxIterations={45}
                sequential={true}
                revealDirection="start"
                className={`${
                  theme === "light" ? "text-purple-900" : "text-white"
                } text-4xl md:text-5xl lg:text-6xl font-bold transition-colors duration-300`}
                encryptedClassName={`${
                  theme === "light" ? "text-purple-400" : "text-gray-500"
                }`}
                parentClassName="text-center mb-20"
                showImageOnHover={true}
                imageUrl="/b1.png"
                textSize="1em"
                hoverMedia={[
                  {
                    word: "design",
                    media: "/overall-champs.png",
                    type: "image",
                    alt: "Design work",
                  },
                  {
                    word: "animation",
                    media: "/wallpaper-parie.mp4",
                    type: "video",
                  },
                  {
                    word: "coding",
                    media: "/TIT.png",
                    type: "image",
                    alt: "Code example",
                  },
                ]}
              />
            </ScrollReveal>

            <div className="relative w-full py-20">
              <ScrollReveal variant="scale" threshold={0.2}>
                {/* GlowingEffectDemoSecond component */}
                <GlowingEffectDemoSecond />
              </ScrollReveal>
              {/* Remove the divider line below GlowingEffectDemoSecond */}
            </div>

            <div id="tech" className="relative w-full py-20">
              {/* Skills section with heading */}
              <ScrollReveal variant="slideUp">
                <div className="w-full text-center mb-14">
                  {/* Make the divider line thinner but full width */}
                  <div
                    className={`w-full h-[1px] mb-8 ${
                      theme === "light"
                        ? "bg-gradient-to-r from-purple-200/20 via-purple-400/50 to-purple-200/20"
                        : "bg-gradient-to-r from-gray-700/20 via-gray-500/50 to-gray-700/20"
                    } transition-colors duration-300`}
                  />
                  <h1
                    className={`text-3xl md:text-4xl font-bold ${
                      theme === "light" ? "text-purple-900" : "text-white"
                    } flex items-center justify-center gap-2 transition-colors duration-300`}
                  >
                    My Skills
                    <Cpu className="h-6 w-6 md:h-7 md:w-7" />
                  </h1>
                </div>
              </ScrollReveal>

              {/* Tech Marquee - Insert before SkillsCards */}
              <ScrollReveal variant="fadeIn" delay={0.3}>
                <TechMarquee />
              </ScrollReveal>

              {/* Add skills cards with hover effect */}
              <ScrollReveal variant="slideUp" delay={0.5} threshold={0.15}>
                <div id="skills" className="mt-12">
                  <SkillsCards />
                </div>
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* Projects Section */}
        <section
          id="projects"
          className={`w-full ${
            theme === "light" ? "bg-gray-100/40" : "bg-gray-950/40"
          } backdrop-blur-sm py-12 transition-colors duration-300`}
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-10">
            <ScrollReveal variant="slideUp">
              <div className="w-full text-center mb-10">
                {/* Make the divider line thinner but full width */}
                <div
                  className={`w-full h-[1px] mb-6 ${
                    theme === "light"
                      ? "bg-gradient-to-r from-purple-200/20 via-purple-400/50 to-purple-200/20"
                      : "bg-gradient-to-r from-gray-700/20 via-gray-500/50 to-gray-700/20"
                  } transition-colors duration-300`}
                />
                <h1
                  className={`text-3xl md:text-4xl font-bold ${
                    theme === "light" ? "text-purple-900" : "text-white"
                  } flex items-center justify-center gap-2 transition-colors duration-300`}
                >
                  My Projects
                  <Briefcase className="h-6 w-6 md:h-7 md:w-7" />
                </h1>
                <p
                  className={`${
                    theme === "light" ? "text-purple-600" : "text-gray-400"
                  } mt-3 max-w-2xl mx-auto transition-colors duration-300`}
                >
                  Here are some of my featured projects. Each represents a
                  unique challenge and showcases different skills.
                </p>
              </div>
            </ScrollReveal>

            {/* Projects Grid Component - Fixed to use filter prop instead of projects */}
            <ScrollReveal variant="scale" threshold={0.1} delay={0.2}>
              <ProjectsGrid filter="featured" />
            </ScrollReveal>

            {/* Add Glowing Button to view all projects */}
            <ScrollReveal variant="fadeIn" delay={0.4}>
              <div className="w-full flex justify-center mt-10">
                <GlowingButton
                  title="View All Projects"
                  href="/projects"
                  icon={<FileCode size={16} />}
                  alwaysGlow={true}
                  className={`${
                    theme === "light"
                      ? "bg-white text-purple-900"
                      : "bg-gray-950 text-white"
                  } transition-colors duration-300`}
                  borderWidth={1}
                />
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* Themed separator between projects and contact sections - thinner but full width */}
        <div
          className={`w-full h-[1px] my-6 ${
            theme === "light"
              ? "bg-gradient-to-r from-purple-200/20 via-purple-400/50 to-purple-200/20"
              : "bg-gradient-to-r from-gray-700/20 via-gray-500/50 to-gray-700/20"
          } transition-colors duration-300`}
        />

        <section id="contact">
          <ScrollReveal variant="fadeIn" delay={0.1}>
            <Footer />
          </ScrollReveal>
        </section>
      </div>

      {/* Add ChatBot component - positioned at bottom right */}
      {introComplete && <ChatBot position="right" />}
    </main>
  );
}
