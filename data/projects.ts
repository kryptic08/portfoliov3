export interface Project {
  title: string;
  description: string;
  image?: string;
  technologies: string[];
  github?: string;
  liveDemo?: string;
  featured?: boolean;
}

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
    title: "F1 Lap Time Manager (fist project)",
    description: "This is our first projject, got very overconfient and made a webapp the css is very bad and need for improvement.",
    image: "/F1.png",
    technologies: ["CSS", "HTML", "Javascript", "GithubPages"], 
    github: "https://github.com/kryptic08/F1LapTimeManger",
    liveDemo: "https://kryptic08.github.io/F1LapTimeManger",
    featured: true,
  },
  {
    title: "CSD Champion Pubmat",
    description: "Showcasing design skills in creating a pubmat.",
    image: "/Overall Champs.png",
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
    video: "Wallapaper parie.mp4",
    technologies: ["Illustrator", "After Effects"],
  },
  {
    title: "Animation for Mayoralty Debate",
    description: "Unrealeased project, got cancelled.",
    video: "/Intro Debate 3.mp4",
    technologies: ["Illustrator", "After Effects", "Blender"],
    featured: true,
  },
  {
    title: "Valorant Animation ESPORTS",
    description: "Got cancelled agai, meh jsut love animation glad I still did it.",
    video: "VALO TORUNA.mp4",
    technologies: ["Illustrator", "After Effects"],
  },
  {
    title: "The Inditers Yearbook Tracker",
    description: "A system that list the yearbook and picture available for grabs, just put your name or receipt number.",
    image: "/TIT.png",
    technologies: ["Next.js", "Tailwind CSS", "Supabase"],
    github: "https://github.com/kryptic08",
    liveDemo: "https://template-demo.yourdomain.com",
  }
];
