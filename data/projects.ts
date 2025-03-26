import { Project } from "@/components/projects-grid";

// Add version information to help with backup management
export const projectsVersion = "1.0.0";

export const projects: Project[] = [
  {
    title: "Portfolio Website",
    description: "My first portfolio website, created with HTML, CSS, and Javascript. Features responsive design and showcases early development skills. Hosted on Github Pages.",
    image: "/PV1.png",
    
    technologies: ["CSS", "HTML", "Javascript", "GithubPages"], 
    github: "https://github.com/kryptic08",
    liveDemo: "https://kryptic08.github.io/Portfolio",
    featured: true,
    tags: ["Design", "Coding"],
  },
  {
    title: "F1 Lap Time Manager",
    description: "My first full web application project. Tracks and manages Formula 1 lap times with user input. Features data visualization and basic statistics. The interface uses simple CSS but demonstrates fundamental web development concepts.",
    image: "/F1.png",
    
    technologies: ["CSS", "HTML", "Javascript", "GithubPages"], 
    github: "https://github.com/kryptic08/F1LapTimeManger",
    liveDemo: "https://kryptic08.github.io/F1LapTimeManger",
    featured: true,
    tags: ["Coding"],
  },
  {
    title: "CSD Champion Pubmat",
    description: "Digital media design showcasing graphic design skills in creating a publication material for champions. Demonstrates proficiency in visual communication and digital illustration tools.",
    image: "/overall-champs.png",
    
    technologies: ["Photoshop", "Illustrator"], 
    github: "https://github.com/kryptic08",
    
    
    tags: ["Design"],
  },
  {
    title: "Portfolio V2",
    description: "Redesigned portfolio using Next.js framework. Features improved UI/UX, responsive design, and integration with Google's Gemini API for an interactive chatbot (currently inactive).",
    image: "/Web2.png",
    
    technologies: ["React", "Nextjs", "Tailwind CSS", "Google Gemini Api"], 
    github: "https://github.com/kryptic08",
    liveDemo: "https://kirbycope.vercel.app",
    
    tags: ["Coding", "Design"],
  },
  {
    title: "Mt. Mayon Animation",
    description: "Digital animation project featuring Mt. Mayon, showcasing vector illustration skills and animation techniques. Created with professional design software.",
    
    video: "https://video.kirbycope.com/wallpaper-parie.mp4",
    technologies: ["Illustrator", "After Effects"], 
    
    
    
    tags: ["Design", "Animation"],
  },
  {
    title: "Animation for Mayoralty Debate",
    description: "Unreleased animation project developed for a mayoralty debate. Features motion graphics and 3D elements with a professional aesthetic. Project was ultimately canceled but demonstrates advanced animation skills.",
    
    video: "https://video.kirbycope.com/intro-debate.mp4",
    technologies: ["Illustrator", "After Effects", "Blender"], 
    
    
    featured: true,
    tags: ["Design", "Animation"],
  },
  {
    title: "Mayon Animation 2",
    description: "Anime-inspired animation of Mt. Mayon volcano. Combines traditional Japanese animation style with digital techniques to create a unique visual representation of this iconic landmark.",
    
    video: "https://video.kirbycope.com/Anime%20Mayon.mp4",
    technologies: ["Illustrator", "After Effects"], 
    
    
    
    tags: ["Design", "Animation"],
  },
  {
    title: "The Inditers Yearbook Tracker",
    description: "A tracking system for yearbook distribution that allows users to check availability by name or receipt number. Built with modern web technologies and features a clean, intuitive interface with database integration.",
    image: "/TIT.png",
    
    technologies: ["Next.js", "Tailwind CSS", "Supabase"], 
    github: "https://github.com/kryptic08",
    liveDemo: "https://theinditerstracker.vercel.app",
    
    tags: ["Coding"],
  },

  {
    title: "Stacks Explainer LIFO Principle",
    description: "Animation to visualize the Stacks Data Structure",
    
    video: "https://video.kirbycope.com/1742920693989-ea11f1341a89c280.mp4",
    technologies: ["After Effects", "Illustrator"], 
    
    
    
    tags: ["Design", "Animation"],
  },
  {
    title: "Valorant Esports Animation",
    description: "Animation for Valorant Esports in my campus, got cancelled, great learning experience though",
    
    video: "https://video.kirbycope.com/VALO%20TORUNA.mp4",
    technologies: ["After Effects", "Photoshop", "Illustrator", "Element 3D"], 
    
    
    
    tags: ["Animation", "Design"],
  },
  {
    title: "Intro for History Of LED (Physics For Computing)",
    description: "An Intro inspired by VOX explainer video",
    
    video: "https://video.kirbycope.com/1742906307815-6705ee754ee21d26.mp4",
    technologies: ["After Effects", "Photoshop", "Illustrator"], 
    
    
    
    tags: ["Design", "Animation"],
  },];
