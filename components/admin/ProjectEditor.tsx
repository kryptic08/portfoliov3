"use client";

import { useState, useEffect, useRef } from "react";
import type { Project } from "@/types/project";
import {
  addProject,
  updateProject,
  deleteProject,
  getProjects,
} from "@/data/projects";
import {
  X,
  Copy,
  Check,
  Plus,
  Edit,
  Trash2,
  Upload,
  Save,
  Image as ImageIcon,
  FileVideo,
  GithubIcon,
  ExternalLink,
  AlertCircle,
  Tag,
  Package,
  SlidersHorizontal,
  Search,
  Info,
  HelpCircle,
  ChevronDown,
  MousePointer,
  Pencil,
  List,
  CheckCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { uploadFileToGithub } from "@/lib/clientStorage";
import { ProjectCategory } from "@/components/filtered-projects-grid";
import { useTheme } from "@/context/ThemeProvider";

export default function ProjectEditor() {
  const { theme } = useTheme();
  const projectsAreReadOnly = true;
  const [projects, setProjects] = useState<Project[]>([]);
  const [filteredProjects, setFilteredProjects] = useState<Project[]>([]);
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
  const [showFeaturedCodeModal, setShowFeaturedCodeModal] = useState(false);
  const [generatedCode, setGeneratedCode] = useState("");
  const [codeCopied, setCodeCopied] = useState(false);
  const codeRef = useRef<HTMLTextAreaElement>(null);

  // Add new states for enhanced functionality
  const [activeTab, setActiveTab] = useState<"add" | "list">("list");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<number | null>(
    null,
  );
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [fileToUpload, setFileToUpload] = useState<File | null>(null);
  const [uploadType, setUploadType] = useState<"image" | "video">("image");
  const [githubToken, setGithubToken] = useState<string>("");
  const [lastEditedProject, setLastEditedProject] = useState<number | null>(
    null,
  );

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Add a new state for initial tour/help visibility
  const [showHelp, setShowHelp] = useState(true);

  // Add new states for better editing experience
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [previewProject, setPreviewProject] = useState<Project | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  // Add a state to save original project for comparison
  const [originalProject, setOriginalProject] =
    useState<Partial<Project> | null>(null);

  useEffect(() => {
    loadProjects();
    // Try to load GitHub token from localStorage
    const savedToken = localStorage.getItem("github_token");
    if (savedToken) setGithubToken(savedToken);
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === "" && !selectedCategory) {
      setFilteredProjects(projects);
    } else {
      filterProjects();
    }
  }, [searchQuery, selectedCategory, projects]);

  async function loadProjects() {
    setPendingAction("loading");
    try {
      const data = await getProjects();
      setProjects(data);
      setFilteredProjects(data);
      setPendingAction(null);
    } catch (error) {
      console.error("Failed to load projects:", error);
      setPendingAction(null);
    }
  }

  function filterProjects() {
    let filtered = [...projects];

    // Filter by search query
    if (searchQuery.trim() !== "") {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.title.toLowerCase().includes(query) ||
          p.description.toLowerCase().includes(query) ||
          (p.technologies &&
            p.technologies.some((t) => t.toLowerCase().includes(query))),
      );
    }

    // Filter by category
    if (selectedCategory) {
      filtered = filtered.filter(
        (p) => p.tags && p.tags.includes(selectedCategory as any),
      );
    }

    setFilteredProjects(filtered);
  }

  // Enhanced edit function
  function editProject(project: Project) {
    setOriginalProject({ ...project }); // Save original for comparison
    setCurrentProject({ ...project });
    setIsEditing(true);
    setActiveTab("add");
    setLastEditedProject(project.id || null);

    // Clear any previous messages
    setShowSuccessMessage(false);
    setUploadError(null);

    // Scroll to the form
    setTimeout(() => {
      document
        .getElementById("project-form")
        ?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  }

  async function handleDelete(id: number) {
    if (projectsAreReadOnly) {
      setUploadError(
        "Projects are now managed in Hygraph. Delete them there instead.",
      );
      return;
    }

    setPendingAction(`deleting-${id}`);
    try {
      const success = await deleteProject(id);
      if (success) {
        setProjects((prevProjects) => prevProjects.filter((p) => p.id !== id));
        setShowDeleteConfirm(null);
        setPendingAction(null);
      } else {
        throw new Error(`Failed to delete project with ID ${id}`);
      }
    } catch (error) {
      console.error("Error deleting project:", error);
      setPendingAction(null);
    }
  }

  // Reset form with confirmation if there are unsaved changes
  function confirmResetForm() {
    // Check if there are unsaved changes by comparing with original
    if (isEditing && originalProject && hasUnsavedChanges()) {
      if (
        window.confirm(
          "You have unsaved changes. Are you sure you want to cancel?",
        )
      ) {
        resetForm();
      }
    } else {
      resetForm();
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
    setLastEditedProject(null);
    setFileToUpload(null);
    setUploadError(null);
  }

  // Function to check for unsaved changes
  function hasUnsavedChanges() {
    if (!originalProject || !isEditing) return false;

    // Compare title and description
    if (currentProject.title !== originalProject.title) return true;
    if (currentProject.description !== originalProject.description) return true;

    // Compare other fields
    if (currentProject.github !== originalProject.github) return true;
    if (currentProject.liveDemo !== originalProject.liveDemo) return true;
    if (currentProject.image !== originalProject.image) return true;
    if (currentProject.video !== originalProject.video) return true;
    if (currentProject.featured !== originalProject.featured) return true;

    // Compare arrays (technologies and tags)
    if (
      JSON.stringify(currentProject.technologies) !==
      JSON.stringify(originalProject.technologies)
    )
      return true;
    if (
      JSON.stringify(currentProject.tags) !==
      JSON.stringify(originalProject.tags)
    )
      return true;

    return false;
  }

  // Generate code for featured-projects.ts
  function generateFeaturedProjectCode(project: Partial<Project>): string {
    const tags = project.tags
      ? `[${project.tags.map((tag) => `"${tag}"`).join(", ")}]`
      : "[]";

    const technologies = project.technologies
      ? `[${project.technologies.map((tech) => `"${tech}"`).join(", ")}]`
      : "[]";

    return `  {
    title: "${project.title}",
    description: "${project.description}",
    ${project.image ? `image: "${project.image}",` : ""}
    ${project.video ? `video: "${project.video}",` : ""}
    technologies: ${technologies},
    ${project.github ? `github: "${project.github}",` : ""}
    ${project.liveDemo ? `liveDemo: "${project.liveDemo}",` : ""}
    featured: true,
    tags: ${tags},
  },`;
  }

  // Handle "featured" checkbox change
  function handleFeaturedChange(checked: boolean) {
    setCurrentProject({
      ...currentProject,
      featured: checked,
    });

    if (checked) {
      const code = generateFeaturedProjectCode(currentProject);
      setGeneratedCode(code);
    }
  }

  // Copy code to clipboard
  function copyCodeToClipboard() {
    if (codeRef.current) {
      codeRef.current.select();

      if (navigator.clipboard) {
        navigator.clipboard.writeText(codeRef.current.value);
      } else {
        document.execCommand("copy");
      }

      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2000);
    }
  }

  // Enhanced submit handler
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (projectsAreReadOnly) {
      setUploadError(
        "Projects are now managed in Hygraph. Use the CMS to add or edit project content.",
      );
      return;
    }

    setPendingAction("saving");

    if (!currentProject.title || !currentProject.description) {
      setUploadError("Title and description are required");
      setPendingAction(null);
      return;
    }

    try {
      if (isEditing && currentProject.id) {
        await updateProject(currentProject.id, currentProject);
        // Update the local state
        setProjects((prev) =>
          prev.map((p) =>
            p.id === currentProject.id ? { ...p, ...currentProject } : p,
          ),
        );

        // Show success message for editing
        setSuccessMessage(
          `Project "${currentProject.title}" updated successfully!`,
        );
        setShowSuccessMessage(true);

        // Hide success message after delay
        setTimeout(() => {
          setShowSuccessMessage(false);
        }, 5000);
      } else {
        const newProject = await addProject(
          currentProject as Omit<Project, "id">,
        );
        // Update the local state
        setProjects((prev) => [...prev, newProject as Project]);

        // If it's a new featured project, show the code modal
        if (currentProject.featured && !isEditing) {
          const code = generateFeaturedProjectCode(currentProject);
          setGeneratedCode(code);
          setShowFeaturedCodeModal(true);
        } else {
          // Show regular success message
          setSuccessMessage(
            `Project "${currentProject.title}" added successfully!`,
          );
          setShowSuccessMessage(true);

          // Hide success message after delay
          setTimeout(() => {
            setShowSuccessMessage(false);
          }, 5000);
        }
      }

      // Clear form and go back to list view
      resetForm();
      setActiveTab("list");
      setPendingAction(null);
    } catch (error) {
      console.error("Error saving project:", error);
      setUploadError(
        error instanceof Error ? error.message : "Failed to save project",
      );
      setPendingAction(null);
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
      tags: [...(currentProject.tags || []), tagInput.trim() as any],
    });
    setTagInput("");
  }

  // Handle file uploads to GitHub CDN
  async function handleFileUpload() {
    if (!fileToUpload) {
      setUploadError("Please select a file first");
      return;
    }

    if (!githubToken) {
      setUploadError("GitHub token is required for uploading files");
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    setUploadError(null);

    try {
      // Save token for future use
      localStorage.setItem("github_token", githubToken);

      // Progress handler
      const onProgress = (progress: number) => {
        setUploadProgress(progress);
      };

      // Use the generic upload function
      const uploadedUrl = await uploadFileToGithub(
        fileToUpload,
        githubToken,
        onProgress,
      );

      // Update the current project with the file URL based on type
      if (uploadType === "image") {
        setCurrentProject({
          ...currentProject,
          image: uploadedUrl,
          video: currentProject.video, // Keep existing video if any
        });
      } else {
        setCurrentProject({
          ...currentProject,
          video: uploadedUrl,
          image: currentProject.image, // Keep existing image if any
        });
      }

      // Clear file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setFileToUpload(null);
    } catch (error) {
      console.error("Upload failed:", error);
      setUploadError(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setIsUploading(false);
    }
  }

  function handleFileSelection(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file is image or video
    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");

    if (!isImage && !isVideo) {
      setUploadError("Only image or video files are allowed");
      return;
    }

    setUploadType(isImage ? "image" : "video");
    setFileToUpload(file);
    setUploadError(null);
  }

  // Function to handle toggling project preview
  function handlePreview() {
    if (showPreview) {
      setShowPreview(false);
      setPreviewProject(null);
    } else {
      setPreviewProject({
        ...(currentProject as Project),
        id: currentProject.id || 0,
      });
      setShowPreview(true);
    }
  }

  // Function to reload projects
  async function refreshProjects() {
    setSearchQuery("");
    setSelectedCategory(null);
    await loadProjects();
  }

  // Get unique categories from all projects
  const allCategories = [...new Set(projects.flatMap((p) => p.tags || []))];

  return (
    <div className="space-y-8">
      {/* Help tooltip - shows initially and can be dismissed */}
      {showHelp && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="relative bg-blue-600/20 border border-blue-500/40 rounded-md p-4 mb-4 text-blue-200"
        >
          <button
            onClick={() => setShowHelp(false)}
            className="absolute top-2 right-2 text-blue-400 hover:text-blue-300"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-start gap-3">
            <MousePointer className="h-5 w-5 text-blue-300 mt-0.5" />
            <div>
              <h3 className="font-medium text-blue-200 mb-1">
                Getting Started
              </h3>
              <p className="text-sm">
                Start by selecting{" "}
                <span className="font-medium">Project List</span> to view and
                edit existing projects, or{" "}
                <span className="font-medium">Add New Project</span> to create a
                new one.
              </p>
              <div className="mt-2 flex items-center gap-2 text-xs">
                <div className="flex items-center bg-blue-800/40 px-2 py-1 rounded">
                  <Edit className="h-3 w-3 mr-1" />
                  <span>Edit buttons</span>
                </div>
                <ChevronDown className="h-3 w-3" />
                <span>appear on project cards to quickly edit them</span>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Success message toast */}
      <AnimatePresence>
        {showSuccessMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-4 right-4 z-50 bg-green-800/90 backdrop-blur-sm text-white px-4 py-3 rounded-lg shadow-lg border border-green-600/50 flex items-center gap-3"
          >
            <CheckCircle className="h-5 w-5 text-green-400" />
            <span>{successMessage}</span>
            <button
              onClick={() => setShowSuccessMessage(false)}
              className="ml-2 text-green-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Enhanced Admin Navigation with better visual cues */}
      <div className="bg-gray-800/50 rounded-lg border border-white/5 overflow-hidden">
        <div className="flex">
          <button
            onClick={() => {
              if (isEditing && hasUnsavedChanges()) {
                if (window.confirm("You have unsaved changes. Discard them?")) {
                  setActiveTab("list");
                  resetForm();
                }
              } else {
                setActiveTab("list");
              }
            }}
            className={cn(
              "flex-1 py-3 px-4 text-sm font-medium transition-colors",
              "flex items-center justify-center gap-2",
              activeTab === "list"
                ? "bg-blue-600/20 text-blue-300 border-b-2 border-blue-500"
                : "text-gray-400 hover:text-gray-200 hover:bg-gray-700/30",
            )}
          >
            <List className="h-4 w-4" />
            <span>Project List</span>
            {filteredProjects.length > 0 && (
              <span className="text-xs px-1.5 py-0.5 rounded-full bg-gray-800/60">
                {filteredProjects.length}
              </span>
            )}
          </button>
          <button
            onClick={() => {
              setActiveTab("add");
              if (!isEditing) resetForm();
            }}
            className={cn(
              "flex-1 py-3 px-4 text-sm font-medium transition-colors",
              "flex items-center justify-center gap-2",
              activeTab === "add"
                ? "bg-blue-600/20 text-blue-300 border-b-2 border-blue-500"
                : "text-gray-400 hover:text-gray-200 hover:bg-gray-700/30",
            )}
          >
            {isEditing ? (
              <>
                <Pencil className="h-4 w-4" />
                <span>Edit Project</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                <span>Add New Project</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Content Area - Existing AnimatePresence content */}
      <AnimatePresence mode="wait">
        {activeTab === "list" ? (
          <motion.div
            key="project-list"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="space-y-6"
          >
            {/* Add prominent "Create New Project" button at the top */}
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-medium text-white">
                  Your Projects
                </h2>
                <button
                  onClick={refreshProjects}
                  className="p-1.5 text-gray-400 hover:text-gray-200 rounded-full hover:bg-gray-800 transition-colors"
                  title="Refresh project list"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>
              <button
                onClick={() => {
                  setActiveTab("add");
                  resetForm();
                }}
                className="flex items-center gap-2 px-4 py-2 bg-green-600/80 hover:bg-green-600 text-white rounded-md transition-colors"
              >
                <Plus className="h-4 w-4" />
                <span>Create New Project</span>
              </button>
            </div>

            <div className="flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-4">
              {/* Search and filter controls */}
              <div
                className={cn(
                  "relative flex-1 transition-all duration-200",
                  searchFocused ? "ring-2 ring-blue-500/40 rounded-md" : "",
                )}
              >
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search
                    className={cn(
                      "h-4 w-4 transition-colors",
                      searchFocused ? "text-blue-400" : "text-gray-400",
                    )}
                  />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  placeholder="Search projects by title, description or technology..."
                  className="w-full pl-10 p-2 bg-gray-800/70 border border-gray-700/70 rounded-md text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Filter by category */}
              <div className="flex gap-2">
                {allCategories.map((category) => (
                  <button
                    key={category}
                    onClick={() =>
                      setSelectedCategory(
                        selectedCategory === category ? null : category,
                      )
                    }
                    className={cn(
                      "px-3 py-1.5 text-xs rounded-md transition-colors",
                      selectedCategory === category
                        ? "bg-blue-600/80 text-white"
                        : "bg-gray-800/70 text-gray-400 hover:text-gray-200 hover:bg-gray-700",
                    )}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            {/* Project list */}
            <div className="grid gap-4">
              {filteredProjects.length === 0 ? (
                <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-8 text-center">
                  <p className="text-gray-400">No projects found</p>
                  {searchQuery || selectedCategory ? (
                    <p className="text-sm text-gray-500 mt-1">
                      Try changing your search or filter criteria
                    </p>
                  ) : (
                    <button
                      onClick={() => {
                        setActiveTab("add");
                        resetForm();
                      }}
                      className="mt-4 px-4 py-2 bg-blue-600/80 hover:bg-blue-600 text-white rounded-md transition-colors text-sm inline-flex items-center gap-2"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add your first project</span>
                    </button>
                  )}
                </div>
              ) : (
                filteredProjects.map((project) => (
                  <div
                    key={project.id}
                    className="bg-gray-800/50 border border-gray-700/50 rounded-lg overflow-hidden"
                  >
                    {/* Project content */}
                    <div className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="text-lg font-medium text-white">
                          {project.title}
                        </h3>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => editProject(project)}
                            className="p-1.5 text-blue-400 hover:text-blue-300 hover:bg-blue-900/30 rounded-md transition-colors"
                            title="Edit project"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() =>
                              setShowDeleteConfirm(project.id || null)
                            }
                            className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-900/30 rounded-md transition-colors"
                            title="Delete project"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <p className="text-gray-400 text-sm line-clamp-2 mb-3">
                        {project.description}
                      </p>

                      {project.technologies &&
                        project.technologies.length > 0 && (
                          <div className="mb-3">
                            <div className="flex flex-wrap gap-1">
                              {project.technologies.map((tech, i) => (
                                <span
                                  key={i}
                                  className="text-xs px-2 py-0.5 bg-gray-700/70 text-gray-300 rounded"
                                >
                                  {tech}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                      <div className="flex flex-wrap gap-2 mt-2">
                        {project.github && (
                          <a
                            href={project.github}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs px-2 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors"
                          >
                            <GithubIcon className="h-3 w-3" />
                            GitHub
                          </a>
                        )}
                        {project.liveDemo && (
                          <a
                            href={project.liveDemo}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs px-2 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors"
                          >
                            <ExternalLink className="h-3 w-3" />
                            Live Demo
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Delete confirmation */}
                    {showDeleteConfirm === project.id && (
                      <div className="p-4 border-t border-gray-700">
                        <p className="text-sm text-red-300 mb-3">
                          Are you sure you want to delete this project?
                        </p>
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => setShowDeleteConfirm(null)}
                            className="px-3 py-1 text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleDelete(project.id || 0)}
                            disabled={
                              pendingAction === `deleting-${project.id}`
                            }
                            className="px-3 py-1 text-xs bg-red-600/70 hover:bg-red-600 text-white rounded transition-colors flex items-center gap-1"
                          >
                            {pendingAction === `deleting-${project.id}` ? (
                              <>
                                <div className="h-3 w-3 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
                                <span>Deleting...</span>
                              </>
                            ) : (
                              <>
                                <Trash2 className="h-3 w-3" />
                                <span>Delete</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="project-form"
            id="project-form"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="space-y-6"
          >
            {/* Add a clearer header for the form */}
            <div className="border-b border-gray-700/50 pb-4 mb-6">
              <h2 className="text-xl font-medium text-white flex items-center gap-2">
                {isEditing ? (
                  <>
                    <Pencil className="h-5 w-5 text-blue-400" />
                    Editing:{" "}
                    <span className="text-blue-300">
                      {currentProject.title}
                    </span>
                  </>
                ) : (
                  <>
                    <Plus className="h-5 w-5 text-green-400" />
                    Create New Project
                  </>
                )}
              </h2>
              <p className="text-gray-400 text-sm mt-1">
                Fill in the details below to{" "}
                {isEditing ? "update this" : "create a new"} project
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {uploadError && (
                <div className="p-3 bg-red-900/30 border border-red-500/30 rounded-md flex items-start gap-2">
                  <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
                  <p className="text-sm text-red-300">{uploadError}</p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Left column */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Title <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={currentProject.title || ""}
                      onChange={(e) =>
                        setCurrentProject({
                          ...currentProject,
                          title: e.target.value,
                        })
                      }
                      className="w-full p-2 bg-gray-800/70 border border-gray-700/70 rounded-md text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Description <span className="text-red-400">*</span>
                    </label>
                    <textarea
                      value={currentProject.description || ""}
                      onChange={(e) =>
                        setCurrentProject({
                          ...currentProject,
                          description: e.target.value,
                        })
                      }
                      className="w-full p-2 bg-gray-800/70 border border-gray-700/70 rounded-md text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      rows={4}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Technologies
                    </label>
                    <div className="flex">
                      <input
                        type="text"
                        value={techInput}
                        onChange={(e) => setTechInput(e.target.value)}
                        placeholder="Add technology"
                        className="flex-1 p-2 bg-gray-800/70 border-y border-l border-gray-700/70 rounded-l-md text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                      <button
                        type="button"
                        onClick={addTechnology}
                        className="px-3 py-2 bg-blue-600/80 hover:bg-blue-600 text-white rounded-r-md transition-colors"
                      >
                        Add
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2 mt-2">
                      {currentProject.technologies?.map((tech, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-1 bg-gray-700 text-gray-300 px-2 py-1 rounded text-sm"
                        >
                          <span>{tech}</span>
                          <button
                            type="button"
                            className="text-gray-400 hover:text-red-300"
                            onClick={() =>
                              setCurrentProject({
                                ...currentProject,
                                technologies:
                                  currentProject.technologies?.filter(
                                    (_, i) => i !== index,
                                  ),
                              })
                            }
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      GitHub URL
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <GithubIcon className="h-4 w-4 text-gray-400" />
                      </div>
                      <input
                        type="url"
                        value={currentProject.github || ""}
                        onChange={(e) =>
                          setCurrentProject({
                            ...currentProject,
                            github: e.target.value,
                          })
                        }
                        placeholder="https://github.com/username/repo"
                        className="w-full pl-10 p-2 bg-gray-800/70 border border-gray-700/70 rounded-md text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Live Demo URL
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <ExternalLink className="h-4 w-4 text-gray-400" />
                      </div>
                      <input
                        type="url"
                        value={currentProject.liveDemo || ""}
                        onChange={(e) =>
                          setCurrentProject({
                            ...currentProject,
                            liveDemo: e.target.value,
                          })
                        }
                        placeholder="https://example.com"
                        className="w-full pl-10 p-2 bg-gray-800/70 border border-gray-700/70 rounded-md text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Right column */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Categories / Tags
                    </label>
                    <div className="flex">
                      <input
                        type="text"
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        placeholder="Add category tag"
                        className="flex-1 p-2 bg-gray-800/70 border-y border-l border-gray-700/70 rounded-l-md text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                      <button
                        type="button"
                        onClick={addTag}
                        className="px-3 py-2 bg-blue-600/80 hover:bg-blue-600 text-white rounded-r-md transition-colors"
                      >
                        Add
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2 mt-2 mb-4">
                      {currentProject.tags?.map((tag, index) => (
                        <div
                          key={index}
                          className={cn(
                            "flex items-center gap-1 px-2 py-1 rounded text-sm",
                            tag === "Coding" &&
                              "bg-blue-900/60 text-blue-300 border border-blue-700/50",
                            tag === "Design" &&
                              "bg-purple-900/60 text-purple-300 border border-purple-700/50",
                            tag === "Animation" &&
                              "bg-green-900/60 text-green-300 border border-green-700/50",
                            typeof tag === "string" &&
                              !["Coding", "Design", "Animation"].includes(
                                tag,
                              ) &&
                              "bg-gray-700 text-gray-300",
                          )}
                        >
                          <Tag className="h-3 w-3" />
                          <span>{tag}</span>
                          <button
                            type="button"
                            className="text-gray-400 hover:text-red-300"
                            onClick={() =>
                              setCurrentProject({
                                ...currentProject,
                                tags: currentProject.tags?.filter(
                                  (_, i) => i !== index,
                                ),
                              })
                            }
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-2 mb-4">
                      {["Coding", "Design", "Animation"].map(
                        (predefinedTag) => (
                          <button
                            key={predefinedTag}
                            type="button"
                            onClick={() => {
                              if (
                                !currentProject.tags?.includes(
                                  predefinedTag as any,
                                )
                              ) {
                                setCurrentProject({
                                  ...currentProject,
                                  tags: [
                                    ...(currentProject.tags || []),
                                    predefinedTag as any,
                                  ],
                                });
                              }
                            }}
                            disabled={currentProject.tags?.includes(
                              predefinedTag as any,
                            )}
                            className={cn(
                              "text-xs px-3 py-1.5 rounded-md transition-colors",
                              currentProject.tags?.includes(
                                predefinedTag as any,
                              )
                                ? "opacity-50 cursor-not-allowed"
                                : "hover:bg-gray-700",
                              predefinedTag === "Coding" &&
                                "bg-blue-900/30 text-blue-300 border border-blue-700/30",
                              predefinedTag === "Design" &&
                                "bg-purple-900/30 text-purple-300 border border-purple-700/30",
                              predefinedTag === "Animation" &&
                                "bg-green-900/30 text-green-300 border border-green-700/30",
                            )}
                          >
                            + {predefinedTag}
                          </button>
                        ),
                      )}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="block text-sm font-medium text-gray-300">
                      Media Upload
                    </label>

                    <div className="grid grid-cols-2 gap-3 mb-2">
                      <div
                        className={cn(
                          "flex flex-col items-center justify-center p-3 rounded-md border border-dashed transition-colors cursor-pointer",
                          uploadType === "image"
                            ? "bg-blue-900/20 border-blue-500/40 text-blue-300"
                            : "bg-gray-800/50 border-gray-700/50 text-gray-400 hover:bg-gray-800 hover:border-gray-600",
                        )}
                        onClick={() => setUploadType("image")}
                      >
                        <ImageIcon className="h-5 w-5 mb-1" />
                        <span className="text-xs">Image</span>
                      </div>

                      <div
                        className={cn(
                          "flex flex-col items-center justify-center p-3 rounded-md border border-dashed transition-colors cursor-pointer",
                          uploadType === "video"
                            ? "bg-blue-900/20 border-blue-500/40 text-blue-300"
                            : "bg-gray-800/50 border-gray-700/50 text-gray-400 hover:bg-gray-800 hover:border-gray-600",
                        )}
                        onClick={() => setUploadType("video")}
                      >
                        <FileVideo className="h-5 w-5 mb-1" />
                        <span className="text-xs">Video</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">
                        {uploadType === "image" ? "Image URL" : "Video URL"}
                      </label>
                      <input
                        type="url"
                        value={
                          uploadType === "image"
                            ? currentProject.image || ""
                            : currentProject.video || ""
                        }
                        onChange={(e) =>
                          setCurrentProject({
                            ...currentProject,
                            [uploadType === "image" ? "image" : "video"]:
                              e.target.value,
                          })
                        }
                        placeholder={`Enter ${uploadType} URL`}
                        className="w-full p-2 bg-gray-800/70 border border-gray-700/70 rounded-md text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500 mb-2"
                      />

                      <p className="text-gray-400 text-xs mb-2">
                        Or upload to CDN:
                      </p>

                      <div className="space-y-3">
                        <div className="flex">
                          <input
                            type="text"
                            value={githubToken}
                            onChange={(e) => setGithubToken(e.target.value)}
                            placeholder="GitHub Token (needed for uploads)"
                            className="flex-1 text-xs p-2 bg-gray-800/70 border-y border-l border-gray-700/70 rounded-l-md text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              // Save token
                              if (githubToken) {
                                localStorage.setItem(
                                  "github_token",
                                  githubToken,
                                );
                              }
                            }}
                            className="px-2 py-1 bg-gray-700 text-gray-300 text-xs rounded-r-md hover:bg-gray-600 transition-colors"
                          >
                            Save
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            ref={fileInputRef}
                            type="file"
                            onChange={handleFileSelection}
                            accept={
                              uploadType === "image" ? "image/*" : "video/*"
                            }
                            className="flex-1 text-xs"
                          />

                          <button
                            type="button"
                            onClick={handleFileUpload}
                            disabled={isUploading || !fileToUpload}
                            className={cn(
                              "px-3 py-1.5 rounded-md text-sm flex items-center gap-1 transition-colors",
                              isUploading || !fileToUpload
                                ? "bg-gray-700 text-gray-400 cursor-not-allowed"
                                : "bg-blue-600 hover:bg-blue-500 text-white",
                            )}
                          >
                            {isUploading ? (
                              <>
                                <div className="h-3 w-3 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
                                <span>Uploading...</span>
                              </>
                            ) : (
                              <>
                                <Upload className="h-3 w-3" />
                                <span>Upload</span>
                              </>
                            )}
                          </button>
                        </div>

                        {isUploading && (
                          <div className="w-full bg-gray-700 rounded-full h-1.5 mt-1">
                            <div
                              className="bg-blue-500 h-1.5 rounded-full"
                              style={{ width: `${uploadProgress}%` }}
                            ></div>
                          </div>
                        )}

                        {fileToUpload && (
                          <div className="text-xs text-gray-400 truncate">
                            Selected: {fileToUpload.name} (
                            {Math.round(fileToUpload.size / 1024)} KB)
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center pt-3">
                    <input
                      type="checkbox"
                      checked={currentProject.featured || false}
                      onChange={(e) => handleFeaturedChange(e.target.checked)}
                      id="featured-toggle"
                      className="h-4 w-4 text-blue-500 focus:ring-blue-500 border-gray-700 rounded bg-gray-800"
                    />
                    <label
                      htmlFor="featured-toggle"
                      className="ml-2 text-sm text-gray-300"
                    >
                      Feature this project on home page
                    </label>
                  </div>

                  <div className="pt-4">
                    {/* Preview current media */}
                    {(currentProject.image || currentProject.video) && (
                      <div className="mb-4 bg-gray-900/50 p-2 rounded-md border border-gray-700/50">
                        <p className="text-xs text-gray-400 mb-2">
                          Current Media Preview:
                        </p>
                        {currentProject.image && (
                          <div className="relative h-[120px] bg-gray-900 rounded overflow-hidden">
                            <img
                              src={currentProject.image}
                              alt="Preview"
                              className="w-full h-full object-contain"
                            />
                          </div>
                        )}
                        {!currentProject.image && currentProject.video && (
                          <div className="relative h-[120px] bg-gray-900 rounded overflow-hidden">
                            <video
                              src={currentProject.video}
                              loop
                              muted
                              autoPlay
                              playsInline
                              className="w-full h-full object-contain"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-between pt-6 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setActiveTab("list");
                  }}
                  className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-md transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={pendingAction === "saving"}
                  className={cn(
                    "px-6 py-2 rounded-md text-white font-medium transition-colors flex items-center gap-2",
                    pendingAction === "saving"
                      ? "bg-green-700/70 cursor-not-allowed"
                      : "bg-green-600 hover:bg-green-500",
                  )}
                >
                  {pendingAction === "saving" ? (
                    <>
                      <div className="h-4 w-4 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      <span>
                        {isEditing ? "Update Project" : "Add Project"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Featured Project Code Modal */}
      {showFeaturedCodeModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-lg max-w-2xl w-full shadow-xl border border-gray-700">
            <div className="p-5 border-b border-gray-700 flex justify-between items-center">
              <h3 className="text-lg font-medium text-white">
                Featured Project Added Successfully
              </h3>
              <button
                onClick={() => setShowFeaturedCodeModal(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5">
              <div className="mb-4 border-l-4 border-green-500 pl-3 py-2 bg-green-900/20 text-green-300">
                <p className="font-medium flex items-center gap-1">
                  <Check className="h-4 w-4" />
                  Project saved and marked as featured!
                </p>
                <p className="text-sm mt-1">
                  The project has been saved to the database and will appear on
                  your site.
                </p>
              </div>

              <p className="mb-4 text-gray-300">
                Optionally, you can also add this project to your{" "}
                <code className="bg-gray-700 px-1 py-0.5 rounded text-blue-300">
                  data/featured-projects.ts
                </code>{" "}
                file as a backup:
              </p>

              <div className="relative">
                <textarea
                  ref={codeRef}
                  value={generatedCode}
                  readOnly
                  className="w-full h-64 bg-gray-900 p-4 rounded-lg font-mono text-sm overflow-auto text-gray-300 border border-gray-700 focus:outline-none focus:border-blue-500"
                ></textarea>

                <button
                  onClick={copyCodeToClipboard}
                  className="absolute top-2 right-2 bg-blue-600 hover:bg-blue-500 text-white p-2 rounded-md flex items-center gap-1 transition-colors"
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
            </div>

            <div className="p-4 border-t border-gray-700 flex justify-end">
              <button
                onClick={() => setShowFeaturedCodeModal(false)}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-md transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
