import { Project } from "@/components/projects-grid";

export const featuredProjects: Project[] = [
  {
    title: "Mt. Mayon Animation",
    description: "Digital animation of Mt. Mayon using vector illustration.",
    // Use a poster image that will show until video loads
    video: "https://video.kirbycope.com/wallpaper-parie.mp4",
    image: "/mt-mayon-poster.jpg", // Add a poster image if available
    technologies: ["Illustrator", "After Effects"],
    videoAutoplay: true,
    featured: true,
  },
  {
    title: "CSD Champion Pubmat",
    description: "Digital media design for publication materials.",
    image: "/overall-champs.png",
    technologies: ["Photoshop", "Illustrator"],
    github: "https://github.com/kryptic08",
    featured: true,
  },
  {
    title: "The Inditers Yearbook Tracker",
    description: "Tracking system for yearbook distribution.",
    image: "/TIT.png",
    technologies: ["Next.js", "Tailwind CSS", "Supabase"],
    github: "https://github.com/kryptic08",
    liveDemo: "https://theinditerstracker.vercel.app",
    featured: true,
  }
];
