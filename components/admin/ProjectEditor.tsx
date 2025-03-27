import { useState, useEffect } from "react";
import { Project } from "@/components/projects-grid"; // Fix import to get Project from here
import {
  addProject,
  updateProject,
  deleteProject,
  getProjects,
} from "@/data/projects";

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
    }

    resetForm();
    await loadProjects();
  }

  async function handleDelete(id: number) {
    if (confirm("Are you sure you want to delete this project?")) {
      await deleteProject(id);
      await loadProjects();
    }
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
              onChange={(e) =>
                setCurrentProject({
                  ...currentProject,
                  featured: e.target.checked,
                })
              }
              className="mr-2"
            />
            Featured Project
          </label>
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
