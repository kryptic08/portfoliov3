import { Project } from "@/components/projects-grid";

export const projects: Project[] = [
  {
    title: "Portfolio Website",
    description: "First Portfolio website, made with HTML, CSS, and Javascript. Hosted on Github Pages.",
    image: "/PV1.png",
    technologies: ["CSS", "HTML", "Javascript", "GithubPages"], 
    github: "https://github.com/kryptic08",
    liveDemo: "https://kryptic08.github.io/Portfolio",
    featured: true,
  },
  {
    title: "F1 Lap Time Manager (first project)",
    description: "This is our first project, got very overconfident and made a webapp. The CSS is very basic and needs improvement.",
    image: "/F1.png",
    technologies: ["CSS", "HTML", "Javascript", "GithubPages"], 
    github: "https://github.com/kryptic08/F1LapTimeManger",
    liveDemo: "https://kryptic08.github.io/F1LapTimeManger",
    featured: true,
  },
  {
    title: "CSD Champion Pubmat",
    description: "Showcasing design skills in creating a pubmat.",
    image: "/overall-champs.png",
    technologies: ["Photoshop", "Illustrator"], 
    github: "https://github.com/kryptic08",
  },
  {
    title: "Portfolio V2",
    description: "Time to use a framework, Next Js got my attention and made my portfolio revamp (the bot doesnt work anymore).",
    image: "/Web2.png",
    technologies: ["React", "Nextjs", "Tailwind CSS","Google Gemini Api"],
    github: "https://github.com/kryptic08",
    liveDemo: "https://kirbycope.vercel.app",
  },
  {
    title: "Mt. Mayon Animation ",
    description: "Is it obvoius that I love Mayon?",
    video: "/Wallpaper-parie.mp4",
    technologies: ["Illustrator", "After Effects"],
  },
  {
    title: "Animation for Mayoralty Debate",
    description: "Unrealeased project, got cancelled.",
    video: "/Intro-Debate.mp4",
    technologies: ["Illustrator", "After Effects", "Blender"],
    featured: true,
  },
  {
    title: "Mayon Animation 2",
    description: "I love this volano and anime, no explanation.",
    video: "/Anime Mayon.mp4",
    technologies: ["Illustrator", "After Effects"],
  },
  {
    title: "The Inditers Yearbook Tracker",
    description: "A system that list the yearbook and picture available for grabs, just put your name or receipt number.",
    image: "/TIT.png",
    technologies: ["Next.js", "Tailwind CSS", "Supabase"],
    github: "https://github.com/kryptic08",
    liveDemo: "https://theinditerstracker.vercel.app",
  }
];
