"use client";
import { useState, useEffect, lazy, Suspense } from "react";
import Hello, { CopeText } from "@/components/Hello";
import IntroAnimation from "@/components/IntroAnimation";
import { NavbarMenu } from "@/components/ui/navbar-menu";
import { GlowingEffect } from "@/components/ui/glowing-effect";
import { GlowingButton } from "@/components/ui/glowing-button";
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
} from "lucide-react";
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
import { Project } from "@/components/projects-grid"; // Add this import for the Project type

// Preload Lanyard immediately rather than lazy-loading it
import Lanyard from "@/components/Lanyard/Lanyard";

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
});

export default function Home() {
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
      className={`${jetbrains.className} relative min-h-screen w-full bg-gray-950 flex flex-col scrollbar-hide`}
    >
      {/* Only show intro animation when assets are ready */}
      {startIntro && (
        <IntroAnimation onComplete={() => setIntroComplete(true)} />
      )}

      {/* Show skip intro button if assets are loaded but intro isn't complete */}
      {assetsReady && !introComplete && (
        <button
          onClick={() => setIntroComplete(true)}
          className="fixed bottom-4 right-4 z-[100] bg-gray-800 text-white px-4 py-2 rounded-md text-sm"
        >
          Skip Intro
        </button>
      )}

      {/* Navbar - this stays fixed */}
      <div className="fixed top-0 left-0 right-0 w-full py-4 px-5 sm:px-10 z-50 bg-gray-950/60 backdrop-blur-md border-b border-gray-800/20 navbar-container">
        <NavbarMenu title="Portfolio" />
      </div>

      {/* Add padding to prevent content from going under navbar */}
      <div className="pt-[70px] flex flex-col w-full overflow-hidden scrollbar-hide">
        {/* Header section with Lanyard - this scrolls out */}
        <div className="relative h-[100vh] w-full overflow-hidden scrollbar-hide">
          {" "}
          <div className="relative h-full w-full scrollbar-hide">
            {/* Background Image Layer */}
            <div
              className="absolute inset-0 pointer-events-none select-none z-0 background-image-layer"
              style={{
                backgroundImage: "url('/BG.png')",
                backgroundPosition: "center bottom",
                backgroundSize: "120% auto",
                backgroundRepeat: "no-repeat",
                opacity: 0.5,
              }}
              aria-hidden="true"
            />
            {/* Create stacking contexts with explicit z-indices */}
            <div className="relative w-full h-full overflow-hidden">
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
        <div className="h-48 bg-gradient-to-b from-gray-950 to-gray-950/50 relative w-full">
          {" "}
          {/* Increased from h-36 to h-48 */}
          <div
            id="about"
            className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gray-400/20 to-transparent"
          ></div>
        </div>

        {/* About Me section - now properly structured with ID */}
        <section className="w-full bg-gray-950/30 backdrop-blur-sm min-h-screen">
          <div className="w-full text-center mb-16 pt-8">
            <h1 className="text-4xl font-bold text-white flex items-center justify-center gap-2">
              About Me
              <InfoIcon className="h-8 w-8" />
            </h1>
          </div>

          <div className="max-w-7xl mx-auto px-5 sm:px-10">
            <DecryptedText
              text="Hello My Name is Kirby Cope I am currently a 2nd Year Computer Science Student, I am proficient both in design, animation, and has a deep/intermidiate understanding about coding, eagerly learning more every day and always updated to latest tech news"
              speed={10}
              maxIterations={45}
              sequential={true}
              revealDirection="start"
              className="text-white text-7xl font-bold "
              encryptedClassName="text-gray-500"
              parentClassName="text-center mb-20"
              showImageOnHover={true}
              imageUrl="/b1.png"
              textSize="1.2em"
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
            <div className="relative w-full py-24">
              {/* For images that appear later, mark them as belowFold */}

              {/* GlowingEffectDemoSecond component */}
              <GlowingEffectDemoSecond />
            </div>
            <div id="tech" className="relative w-full py-24">
              {/* Skills section with heading */}
              <div className="w-full text-center mb-12">
                <h1 className="text-4xl font-bold text-white flex items-center justify-center gap-2">
                  My Skills
                  <Cpu className="h-8 w-8" />
                </h1>
              </div>

              {/* Tech Marquee - Insert before SkillsCards */}
              <TechMarquee />

              {/* Add skills cards with hover effect */}
              <div id="skills" className="mt-16">
                <SkillsCards />
              </div>
            </div>
          </div>
        </section>

        {/* Projects Section */}
        <section
          id="projects"
          className="w-full bg-gray-950/40 backdrop-blur-sm py-16"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-10">
            <div className="w-full text-center mb-12">
              <h1 className="text-4xl font-bold text-white flex items-center justify-center gap-2">
                My Projects
                <Briefcase className="h-8 w-8" />
              </h1>
              <p className="text-gray-400 mt-4 max-w-2xl mx-auto">
                Here are some of my featured projects. Each represents a unique
                challenge and showcases different skills.
              </p>
            </div>

            {/* Projects Grid Component - Fixed to use filter prop instead of projects */}
            <ProjectsGrid filter="featured" />
          </div>
        </section>

        <section id="contact">
          <Footer />
        </section>
      </div>
    </main>
  );
}
