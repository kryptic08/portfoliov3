import { useState, useEffect, useRef } from "react";
import { Project } from "@/components/projects-grid";
import {
  addProject,
  updateProject,
  deleteProject,
  getProjects,
} from "@/data/projects";
import { X, Copy, Check } from "lucide-react"; // Add imports for icons

export default function ProjectEditor() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Partial<Project>>({
    title: "",
    description: "",
    image: "",
    video: "",
    technologies: [],
    github: "",
    liveDemo: "",
    featured: false,
    tags: [],
  });
  const [isEditing, setIsEditing] = useState(false);
  const [techInput, setTechInput] = useState("");
  const [tagInput, setTagInput] = useState("");
  // Add new state variables for the featured code modal
  const [showFeaturedCodeModal, setShowFeaturedCodeModal] = useState(false);
  const [generatedCode, setGeneratedCode] = useState("");
  const [codeCopied, setCodeCopied] = useState(false);
  const codeRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    loadProjects();
  }, []);

  async function loadProjects() {
    const data = await getProjects();
    setProjects(data);
  }

  function editProject(project: Project) {
    setCurrentProject(project);
    setIsEditing(true);
  }

  // Add the missing handleDelete function
  async function handleDelete(id: number) {
    if (!confirm("Are you sure you want to delete this project?")) {
      return;
    }

    try {
      const success = await deleteProject(id);
      if (success) {
        // Update the local state to remove the deleted project
        setProjects((prevProjects) => prevProjects.filter((p) => p.id !== id));
        console.log(`Project with ID ${id} deleted successfully`);
      } else {
        throw new Error(`Failed to delete project with ID ${id}`);
      }
    } catch (error) {
      console.error("Error deleting project:", error);
      alert(
        error instanceof Error ? error.message : "An unknown error occurred"
      );
    }
  }

  function resetForm() {
    setCurrentProject({
      title: "",
      description: "",
      image: "",
      video: "",
      technologies: [],
      github: "",
      liveDemo: "",
      featured: false,
      tags: [],
    });
    setIsEditing(false);
  }

  // Generate code for featured-projects.ts
  function generateFeaturedProjectCode(project: Partial<Project>): string {
    // Create a formatted representation of the project for the featured-projects.ts file
    const code = `  {
    title: "${project.title?.replace(/"/g, '\\"') || ""}",
    description: "${project.description?.replace(/"/g, '\\"') || ""}",
    ${project.video ? `video: "${project.video}",` : ""}
    ${project.image ? `image: "${project.image}",` : ""}
    technologies: [${
      project.technologies
        ?.map((tech) => `"${tech.replace(/"/g, '\\"')}"`)
        .join(", ") || ""
    }],
    ${project.github ? `github: "${project.github}",` : ""}
    ${project.liveDemo ? `liveDemo: "${project.liveDemo}",` : ""}
    featured: true,
    tags: [${project.tags?.map((tag) => `"${tag}"`).join(", ") || ""}]
  }`;

    return code;
  }

  // Handle "featured" checkbox change
  function handleFeaturedChange(checked: boolean) {
    // Update the current project state
    setCurrentProject({
      ...currentProject,
      featured: checked,
    });

    // If now checked, show the code generation modal
    if (checked) {
      const code = generateFeaturedProjectCode(currentProject);
      setGeneratedCode(code);
      setShowFeaturedCodeModal(true);
    }
  }

  // Copy code to clipboard
  function copyCodeToClipboard() {
    if (codeRef.current) {
      codeRef.current.select();
      document.execCommand("copy");
      // Or use the modern clipboard API if available
      if (navigator.clipboard) {
        navigator.clipboard.writeText(codeRef.current.value);
      }
      setCodeCopied(true);

      // Reset copy status after 2 seconds
      setTimeout(() => {
        setCodeCopied(false);
      }, 2000);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!currentProject.title || !currentProject.description) {
      alert("Title and description are required");
      return;
    }

    if (isEditing && currentProject.id) {
      await updateProject(currentProject.id, currentProject);
    } else {
      await addProject(currentProject as Omit<Project, "id">);

      // If it's a new featured project, show the code modal after successful creation
      if (currentProject.featured && !isEditing) {
        const code = generateFeaturedProjectCode(currentProject);
        setGeneratedCode(code);
        setShowFeaturedCodeModal(true);
      }
    }

    resetForm();
    await loadProjects();
  }

  function addTechnology() {
    if (!techInput.trim()) return;
    setCurrentProject({
      ...currentProject,
      technologies: [...(currentProject.technologies || []), techInput.trim()],
    });
    setTechInput("");
  }

  function addTag() {
    if (!tagInput.trim()) return;
    setCurrentProject({
      ...currentProject,
      tags: [...(currentProject.tags || []), tagInput.trim()],
    });
    setTagInput("");
  }

  return (
    <div className="max-w-4xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-6">Project Manager</h1>

      <form
        onSubmit={handleSubmit}
        className="mb-8 space-y-4 p-4 border rounded-lg"
      >
        <h2 className="text-xl font-semibold">
          {isEditing ? "Edit Project" : "Add New Project"}
        </h2>

        <div>
          <label className="block mb-1">Title*</label>
          <input
            type="text"
            value={currentProject.title || ""}
            onChange={(e) =>
              setCurrentProject({ ...currentProject, title: e.target.value })
            }
            className="w-full p-2 border rounded"
            required
          />
        </div>

        <div>
          <label className="block mb-1">Description*</label>
          <textarea
            value={currentProject.description || ""}
            onChange={(e) =>
              setCurrentProject({
                ...currentProject,
                description: e.target.value,
              })
            }
            className="w-full p-2 border rounded"
            rows={4}
            required
          />
        </div>

        <div>
          <label className="block mb-1">
            Image URL (leave empty if using video)
          </label>
          <input
            type="text"
            value={currentProject.image || ""}
            onChange={(e) =>
              setCurrentProject({ ...currentProject, image: e.target.value })
            }
            className="w-full p-2 border rounded"
          />
        </div>

        <div>
          <label className="block mb-1">
            Video URL (leave empty if using image)
          </label>
          <input
            type="text"
            value={currentProject.video || ""}
            onChange={(e) =>
              setCurrentProject({ ...currentProject, video: e.target.value })
            }
            className="w-full p-2 border rounded"
          />
        </div>

        <div>
          <label className="block mb-1">Technologies</label>
          <div className="flex">
            <input
              type="text"
              value={techInput}
              onChange={(e) => setTechInput(e.target.value)}
              className="flex-1 p-2 border rounded-l"
              placeholder="Add technology"
            />
            <button
              type="button"
              onClick={addTechnology}
              className="px-4 bg-blue-500 text-white rounded-r"
            >
              Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            {currentProject.technologies?.map((tech, index) => (
              <span
                key={index}
                className="bg-gray-200 px-2 py-1 rounded text-sm"
              >
                {tech}
                <button
                  type="button"
                  className="ml-2 text-red-500"
                  onClick={() =>
                    setCurrentProject({
                      ...currentProject,
                      technologies: currentProject.technologies?.filter(
                        (_, i) => i !== index
                      ),
                    })
                  }
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>

        <div>
          <label className="block mb-1">GitHub URL</label>
          <input
            type="text"
            value={currentProject.github || ""}
            onChange={(e) =>
              setCurrentProject({ ...currentProject, github: e.target.value })
            }
            className="w-full p-2 border rounded"
          />
        </div>

        <div>
          <label className="block mb-1">Live Demo URL</label>
          <input
            type="text"
            value={currentProject.liveDemo || ""}
            onChange={(e) =>
              setCurrentProject({ ...currentProject, liveDemo: e.target.value })
            }
            className="w-full p-2 border rounded"
          />
        </div>

        <div>
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={currentProject.featured || false}
              onChange={(e) => handleFeaturedChange(e.target.checked)}
              className="mr-2"
            />
            Featured Project
          </label>
          <p className="text-sm text-gray-500 ml-5 mt-1">
            Projects marked as featured will appear on the home page and can be
            added to the featured-projects.ts file.
          </p>
        </div>

        <div>
          <label className="block mb-1">Tags</label>
          <div className="flex">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              className="flex-1 p-2 border rounded-l"
              placeholder="Add tag"
            />
            <button
              type="button"
              onClick={addTag}
              className="px-4 bg-blue-500 text-white rounded-r"
            >
              Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            {currentProject.tags?.map((tag, index) => (
              <span
                key={index}
                className="bg-gray-200 px-2 py-1 rounded text-sm"
              >
                {tag}
                <button
                  type="button"
                  className="ml-2 text-red-500"
                  onClick={() =>
                    setCurrentProject({
                      ...currentProject,
                      tags: currentProject.tags?.filter((_, i) => i !== index),
                    })
                  }
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            className="px-4 py-2 bg-green-500 text-white rounded"
          >
            {isEditing ? "Update Project" : "Add Project"}
          </button>
          {isEditing && (
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 bg-gray-500 text-white rounded"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Code generation modal */}
      {showFeaturedCodeModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full shadow-xl">
            <div className="p-5 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Featured Project
              </h3>
              <button
                onClick={() => setShowFeaturedCodeModal(false)}
                className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5">
              <div className="mb-4 border-l-4 border-green-500 pl-3 py-2 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300">
                <p className="font-medium">
                  ✅ This project will appear in featured sections
                  automatically!
                </p>
                <p className="text-sm mt-1">
                  The project will be featured in the database and appear on
                  your site immediately.
                </p>
              </div>

              <p className="mb-4 text-gray-600 dark:text-gray-300">
                Optionally, you can also add this project to your{" "}
                <code className="bg-gray-100 dark:bg-gray-700 px-1 py-0.5 rounded">
                  data/featured-projects.ts
                </code>{" "}
                file as a backup:
              </p>

              <div className="relative">
                <textarea
                  ref={codeRef}
                  value={generatedCode}
                  readOnly
                  className="w-full h-64 bg-gray-100 dark:bg-gray-900 p-4 rounded-lg font-mono text-sm overflow-auto"
                ></textarea>

                <button
                  onClick={copyCodeToClipboard}
                  className="absolute top-2 right-2 bg-blue-500 hover:bg-blue-600 text-white p-2 rounded-md flex items-center gap-1"
                >
                  {codeCopied ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <div className="mt-4 text-sm text-gray-500 dark:text-gray-400">
                <p>
                  <strong>Note:</strong> This step is <em>optional</em> and only
                  needed if you want to maintain a static backup of featured
                  projects.
                </p>
              </div>
            </div>

            <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end">
              <button
                onClick={() => setShowFeaturedCodeModal(false)}
                className="px-4 py-2 bg-gray-300 dark:bg-gray-700 text-gray-800 dark:text-white rounded-md hover:bg-gray-400 dark:hover:bg-gray-600 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <div>
        <h2 className="text-xl font-semibold mb-4">All Projects</h2>
        <div className="space-y-4">
          {projects.map((project) => (
            <div key={project.id} className="border p-4 rounded-lg">
              <h3 className="text-lg font-medium">{project.title}</h3>
              <p className="text-gray-600 truncate">{project.description}</p>
              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => editProject(project)}
                  className="px-3 py-1 bg-blue-500 text-white rounded text-sm"
                >
                  Edit
                </button>
                <button
                  onClick={() => project.id && handleDelete(project.id)}
                  className="px-3 py-1 bg-red-500 text-white rounded text-sm"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
