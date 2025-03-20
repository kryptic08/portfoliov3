import ProjectsGrid from "@/components/projects-grid";
import { projects } from "@/data/projects";

export default function ProjectsPage() {
  return (
    <main className="min-h-screen bg-gray-950 w-full h-full flex flex-col">
      <h1 className="text-3xl font-bold mb-6 text-center">My Projects</h1>
      <p className="text-white dark:text-neutral-300 mb-10 text-center max-w-2xl mx-auto">
        Here are some of the projects I've worked on. Check out my GitHub for
        more.
      </p>

      <ProjectsGrid projects={projects} />
    </main>
  );
}
