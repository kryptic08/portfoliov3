"use client";
import { useState, useEffect } from "react";
import Hello, { CopeText } from "@/components/Hello";
import IntroAnimation from "@/components/IntroAnimation";
import Lanyard from "../components/Lanyard/Lanyard";
import { NavbarMenu } from "@/components/ui/navbar-menu";
import { GlowingEffect } from "@/components/ui/glowing-effect";
import { GlowingButton } from "@/components/ui/glowing-button"; // Added the missing import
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
} from "lucide-react";
import CircularText from "@/components/CircularText/CircularText";
import DecryptedText from "@/components/DecryptedText/DecryptedText";
import ProjectsGrid from "@/components/projects-grid";
import { projects } from "@/data/projects";
import Footer from "@/components/Footer";
import SkillsCards from "@/components/ui/skills-cards";

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
});

// Define the component inside the page file but don't export it
// This will keep it in the page but not cause Next.js export issues
const GlowingEffectDemoSecond = () => {
  return (
    <ul className="grid grid-cols-1 grid-rows-none gap-4 md:grid-cols-12 md:grid-rows-3 lg:gap-4 xl:max-h-[34rem] xl:grid-rows-2">
      <GridItem
        area="md:[grid-area:1/1/2/7] xl:[grid-area:1/1/2/5]"
        icon={<Sparkles className="h-4 w-4 text-white" />}
        image={{
          src: "/we.png",
          alt: "Image",
          width: 1040,
          height: 1040,
        }}
        title="Curious by nature"
        description="If I found it cool, I'll figure it how it works."
      />

      <GridItem
        area="md:[grid-area:1/7/2/13] xl:[grid-area:2/1/3/5]"
        icon={<Cpu className="h-4 w-4 text-white" />}
        image={{
          src: "/yuy.png",
          alt: "Tech Setup",
          width: 1548,
          height: 1548,
        }}
        title="I am a person who is obsessed with technology"
        description="Always looking, searching, and using new technologies."
      />

      <GridItem
        area="md:[grid-area:2/1/3/7] xl:[grid-area:1/5/3/8]"
        icon={<Pin className="h-4 w-4 text-white" />}
        image={{
          src: "/Blue Home Desktop.png",
          alt: "Image",
          width: 1040,
          height: 1040,
        }}
        title="Always Learning, Always Growing"
        description="Never stop learning, always looking for new things to learn. Never let onself be stagnant to a comfort zone"
      />

      <GridItem
        area="md:[grid-area:2/7/3/13] xl:[grid-area:1/8/2/13]"
        icon={<PenTool className="h-4 w-4 text-white" />}
        image={{
          src: "/21.png",
          alt: "Image",
          width: 1040,
          height: 1040,
        }}
        title="I am also a designer, Graphic Design, Logo, aniamtion and more"
        description="I feel like I used all of the Adobe Apps"
      />

      <GridItem
        area="md:[grid-area:3/1/4/13] xl:[grid-area:2/8/3/13]"
        icon={<MapPin className="h-4 w-4 text-white" />}
        image={{
          src: "/Anime Mayon copy.png",
          alt: "Image",
          width: 1040,
          height: 1040,
        }}
        title="Born and raised in the Province of the Most Perfect Coned Volcano"
        description="Albay, Bicol Philippines."
      />
    </ul>
  );
};

// Define the GridItem component inside the page file as well
interface GridItemProps {
  area: string;
  icon?: React.ReactNode;
  title: string;
  description: React.ReactNode;
  image?: {
    src: string;
    alt: string;
    width?: number;
    height?: number;
  };
}

const GridItem = ({ area, icon, title, description, image }: GridItemProps) => {
  return (
    <li className={`min-h-[14rem] list-none ${area}`}>
      <div className="relative h-full rounded-2.5xl border p-2 md:rounded-3xl md:p-3">
        <GlowingEffect
          blur={0}
          borderWidth={3}
          spread={80}
          glow={true}
          disabled={false}
          proximity={64}
          inactiveZone={0.01}
          icon={icon}
          image={image}
        />
        <div className="relative flex h-full flex-col justify-between gap-6 overflow-hidden rounded-xl border-0.75 p-6 dark:shadow-[0px_0px_27px_0px_#2D2D2D] md:p-6 z-20">
          <div className="relative flex flex-1 flex-col justify-between gap-3">
            <div className="space-y-3">
              <h3 className="pt-0.5 text-xl/[1.375rem] font-semibold -tracking-4 md:text-2xl/[1.875rem] text-balance text-white">
                {title}
              </h3>
              <h2
                className="[&_b]:md:font-semibold [&_strong]:md:font-semibold text-sm/[1.125rem] 
              md:text-base/[1.375rem] text-white"
              >
                {description}
              </h2>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
};

export default function Home() {
  const [introComplete, setIntroComplete] = useState(false);
  const [startMainAnimations, setStartMainAnimations] = useState(false);
  const [startLanyardAnimation, setStartLanyardAnimation] = useState(false);

  // After intro completes, start main animations with a slight delay
  useEffect(() => {
    if (introComplete) {
      // Start main UI animations first
      const mainAnimTimer = setTimeout(() => {
        setStartMainAnimations(true);
      }, 100);

      // Increased delay for lanyard drop to make it more dramatic
      const lanyardTimer = setTimeout(() => {
        setStartLanyardAnimation(true);
      }, 800); // Increased from 500ms to 800ms for better timing

      return () => {
        clearTimeout(mainAnimTimer);
        clearTimeout(lanyardTimer);
      };
    }
  }, [introComplete]);

  return (
    <main
      className={`${jetbrains.className} relative min-h-screen w-full bg-gray-950 flex flex-col scrollbar-hide`}
    >
      {/* Intro Animation */}
      <IntroAnimation onComplete={() => setIntroComplete(true)} />

      {/* Navbar - this stays fixed */}
      <div className="fixed top-0 left-0 right-0 w-full py-4 px-5 sm:px-10 z-50 bg-gray-950/60 backdrop-blur-md border-b border-gray-800/20">
        <NavbarMenu />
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
              <div
                id="home"
                className="absolute inset-0 z-[20] h-full -translate-y-12 sm:-translate-y-16 md:-translate-y-16 lg:-translate-y-20 xl:-translate-y-30"
                style={{ pointerEvents: "auto" }}
              >
                <Lanyard shouldAnimate={startLanyardAnimation} />
              </div>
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
              text="Hello My Name is Kirby Cope I am currently a 2nd Year Computer Science Student, I am proficient both in design, animation, and has a deep undertading about coding, eagerly learning more every day and always updated to latest tech news"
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
                  media: "/Overall Champs.png", // #file:Overall Champs.png
                  type: "image",
                  alt: "Design work",
                },
                {
                  word: "animation",
                  media: "/Wallapaper parie.mp4", // #file:Wallapaper parie.mp4
                  type: "video",
                },
                {
                  word: "coding",
                  media: "/TIT.png", // #file:TIT.png
                  type: "image",
                  alt: "Code example",
                },
              ]}
            />
            <div className="relative w-full py-24">
              {/* Use the component but don't export it */}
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

        {/* Projects section - added ID */}
        <section id="projects" className="w-full bg-gray-950 relative py-24">
          {/* Section divider */}
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gray-400/20 to-transparent"></div>

          {/* Section heading */}
          <div className="w-full text-center mb-16">
            <h1 className="text-4xl font-bold text-white">My Projects</h1>
            <p className="text-gray-400 mt-4 max-w-2xl mx-auto">
              Here are some of the projects I've worked on. Each represents a
              journey of learning and problem-solving.
            </p>
            <div className="mt-6 flex justify-center">
              <GlowingButton
                title="More Work"
                icon={<Code className="h-5 w-5" />}
                href="/projects"
                variant="default"
                className="w-auto inline-flex"
              />
            </div>
          </div>

          {/* Projects grid with glow effect */}
          <div className="relative max-w-7xl mx-auto px-5 sm:px-10">
            <div className="absolute inset-0 -z-10">
              <GlowingEffect
                disabled={false}
                glow={true}
                blur={15}
                spread={60}
                proximity={100}
              />
            </div>
            <ProjectsGrid projects={projects} />
          </div>
        </section>

        <section id="contact">
          <Footer />
        </section>
      </div>
    </main>
  );
}
