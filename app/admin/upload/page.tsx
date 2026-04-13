"use client";
import { useState, FormEvent, useEffect } from "react";
import { useRouter } from "next/navigation";
import PageTransition from "@/components/page-transition";
import { cn } from "@/lib/utils";
import { ProjectCategory } from "@/components/filtered-projects-grid";
import type { Project } from "@/types/project";
import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowLeft, Upload, X } from "lucide-react";
import {
  addClientProject,
  getClientProjects,
  initializeClientStorage,
  uploadFileToGithub,
} from "@/lib/clientStorage";
import { getProjects } from "@/data/projects";
import GitHubTokenInput from "@/components/admin/GitHubTokenInput";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { useTheme } from "@/context/ThemeProvider";
import { NavbarMenuGlass } from "@/components/ui/navbar-menu-glass";
import { RadialMenu } from "@/components/ui/radial-menu";

export default function UploadPage() {
  const router = useRouter();
  const { theme } = useTheme(); // Already getting theme context
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [technologies, setTechnologies] = useState("");
  const [github, setGithub] = useState("");
  const [liveDemo, setLiveDemo] = useState("");
  const [featured, setFeatured] = useState(false);
  const [tags, setTags] = useState<ProjectCategory[]>([]);
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const [mediaUrl, setMediaUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isCheckingAdmin, setIsCheckingAdmin] = useState(true);
  const [useClientStorage, setUseClientStorage] = useState(false);
  const [githubToken, setGithubToken] = useState("");
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [contentVisible, setContentVisible] = useState(false);
  const [navbarVisible, setNavbarVisible] = useState(false);
  const [isRadialMenuOpen, setIsRadialMenuOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);

  // Initialize client storage with server data if needed
  useEffect(() => {
    // Initialize with empty array first, will be updated in fetchProjects
    initializeClientStorage([]);

    // Check if we're in edge runtime by checking hostname
    const isEdgeRuntime =
      typeof window !== "undefined" &&
      (window.location.hostname.includes("pages.dev") ||
        window.location.hostname.includes("vercel.app"));

    setUseClientStorage(isEdgeRuntime);
  }, []);

  // Check if the user is an admin
  useEffect(() => {
    const checkAdmin = async () => {
      try {
        const supabase = getSupabaseBrowserClient();
        // First check if user is authenticated with Supabase
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError || !session) {
          console.log("No active session found");
          setIsAdmin(false);
          setIsCheckingAdmin(false);
          return;
        }

        // Check if this user is the admin
        const { data: adminData, error: adminError } = await supabase
          .from("admin_users")
          .select("id")
          .eq("user_id", session.user.id)
          .single();

        if (adminError || !adminData) {
          console.log("User is not admin:", session.user.email);
          setIsAdmin(false);
        } else {
          console.log("User is admin:", session.user.email);
          setIsAdmin(true);
          // Update sessionStorage to keep it in sync
          sessionStorage.setItem("isAdminMode", "true");
          sessionStorage.setItem("adminUserId", session.user.id);
        }
      } catch (e) {
        console.error("Error checking admin status:", e);
        setIsAdmin(false);
      } finally {
        setIsCheckingAdmin(false);
      }
    };

    checkAdmin();
  }, []);

  // Redirect if not admin
  useEffect(() => {
    if (!isCheckingAdmin && !isAdmin) {
      router.push("/projects");
    }
  }, [isAdmin, isCheckingAdmin, router]);

  // Fetch projects data
  useEffect(() => {
    async function fetchProjects() {
      const projectsData = await getProjects();
      // Initialize client storage with the fetched projects
      initializeClientStorage(projectsData);
    }

    fetchProjects();
  }, []);

  // Handle window resize to determine if desktop
  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 768);
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Show navbar after delay
  useEffect(() => {
    const timer = setTimeout(() => {
      setNavbarVisible(true);
    }, 300);

    return () => clearTimeout(timer);
  }, []);

  // ESC key listener for desktop radial menu only
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isDesktop) {
        setIsRadialMenuOpen(!isRadialMenuOpen);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isRadialMenuOpen, isDesktop]);

  const handleMenuToggle = () => {
    setIsRadialMenuOpen(!isRadialMenuOpen);
  };

  // Handle media file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    // Check if GitHub token is available for uploads
    if (!githubToken) {
      setError(
        "Please add a GitHub token first to enable file uploads. You can add one using the GitHub Token Input above."
      );
      return;
    }

    // Validate file type
    const fileType = selectedFile.type;
    const isImage = fileType.startsWith("image/");
    const isVideo = fileType.startsWith("video/");

    if (!isImage && !isVideo) {
      setError(
        "File must be an image (jpg, png, gif, etc.) or video (mp4, webm)"
      );
      return;
    }

    setMediaType(isImage ? "image" : "video");
    setFile(selectedFile);
    setError(null);
  };

  // Function to upload a file via the server API
  const uploadFile = async (): Promise<string> => {
    if (!file) {
      throw new Error("No file selected");
    }

    const supabase = getSupabaseBrowserClient();
    // Get the current user's session
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();
    if (sessionError || !session) {
      throw new Error("Authentication required. Please log in again.");
    }

    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/upload-to-cdn", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to upload file");
    }

    const data = await response.json();
    return data.url;
  };

  // Handle file uploads
  const handleMediaSubmit = async () => {
    if (!file) {
      setError("Please select a file to upload");
      return null;
    }

    if (!githubToken) {
      setError("GitHub token is required for file uploads");
      return null;
    }

    // Validate file before upload
    const fileSize = file.size / (1024 * 1024); // Size in MB
    const fileName = file.name;
    const fileType = file.type;

    // Check filename for invalid characters
    const hasInvalidChars = /[^a-zA-Z0-9.-_]/g.test(fileName);
    if (hasInvalidChars) {
      console.warn(
        "File name contains special characters that will be replaced"
      );
      // We'll sanitize this in the upload function, but warn the user
    }

    // Check file type
    const isImage = fileType.startsWith("image/");
    const isVideo = fileType.startsWith("video/");

    if (!isImage && !isVideo) {
      setError(
        `File type '${fileType}' is not supported. Please use an image or video file.`
      );
      return null;
    }

    // Log file information for debugging
    console.log(
      `Uploading ${
        isImage ? "image" : "video"
      }: ${fileName} (${fileSize.toFixed(2)}MB)`
    );

    try {
      // Upload to GitHub
      const uploadUrl = await uploadFileToGithub(file, githubToken);
      return uploadUrl;
    } catch (error) {
      console.error("Upload error:", error);

      if (error instanceof Error) {
        // Check for specific error messages and provide helpful advice
        const errorMsg = error.message;

        if (errorMsg.includes("token is invalid")) {
          setError(
            "Your GitHub token appears to be invalid. Please check and enter a new token."
          );
        } else if (
          errorMsg.includes("Not Found") ||
          errorMsg.includes("not found")
        ) {
          setError(
            "Repository not found. Please check that you have access to the correct repository."
          );
        } else {
          setError(`Upload failed: ${errorMsg}`);
        }
      } else {
        setError(
          "Upload failed with an unknown error. Check console for details."
        );
      }

      return null;
    }
  };

  // Validate GitHub token
  const validateGitHubToken = async (token: string): Promise<boolean> => {
    if (!token) return false;

    try {
      console.log("Validating GitHub token...");

      // First check if the token is valid by testing the /user endpoint
      const userResponse = await fetch("https://api.github.com/user", {
        headers: {
          Authorization: `token ${token}`,
          Accept: "application/vnd.github.v3+json",
        },
      });

      if (!userResponse.ok) {
        console.error(
          "GitHub user validation failed:",
          userResponse.status,
          userResponse.statusText
        );
        // Log headers for debugging
        console.log(
          "Response headers:",
          Array.from(userResponse.headers.entries())
        );

        if (userResponse.status === 401) {
          setError(
            "GitHub token is invalid or expired. Please provide a valid token."
          );
        }
        return false;
      }

      const userData = await userResponse.json();
      console.log(`GitHub token valid for user: ${userData.login}`);

      // Try to check the correct repository
      try {
        console.log("Testing repo read access...");
        const repoResponse = await fetch(
          `https://api.github.com/repos/kryptic08/videoreposite`,
          {
            headers: {
              Authorization: `token ${token}`,
              Accept: "application/vnd.github.v3+json",
            },
          }
        );

        if (repoResponse.ok) {
          console.log("✅ Repository is accessible!");
          return true;
        }

        console.error(
          "Repo access failed:",
          repoResponse.status,
          repoResponse.statusText
        );

        // If repo not found, skip further checks
        if (repoResponse.status === 404) {
          console.error("Repository 'kryptic08/videoreposite' not found");

          // Instead of failing, try a fallback check
          console.log("Trying fallback repository check...");
          const fallbackRepoResponse = await fetch(
            `https://api.github.com/repos/kirbycope/videoreposite`,
            {
              headers: {
                Authorization: `token ${token}`,
                Accept: "application/vnd.github.v3+json",
              },
            }
          );

          if (fallbackRepoResponse.ok) {
            console.log("✅ Fallback repository is accessible!");
            return true;
          }
        }
      } catch (repoError) {
        console.error("Error checking repo:", repoError);
      }

      // As a fallback, if the user is authenticated but repo check failed,
      // we can try to proceed anyway - the upload itself will validate properly
      console.log(
        "⚠️ Could not verify repo access but token is valid. Will try uploading anyway."
      );
      return true;
    } catch (error) {
      console.error("Error validating GitHub token:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      setError(`Token validation error: ${errorMessage}`);
      return false;
    }
  };

  // Handle form submission
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setUploading(true);

    try {
      // Validate required fields
      if (!validateForm()) {
        setUploading(false);
        return;
      }

      // Validate GitHub token if provided
      if (githubToken) {
        console.log("Validating GitHub token before upload...");
        const isTokenValid = await validateGitHubToken(githubToken);
        if (!isTokenValid) {
          console.error("GitHub token validation failed");
          // Error message is set inside validateGitHubToken
          setUploading(false);
          return;
        }
        console.log("GitHub token validation passed");
      }

      // Upload file if selected, otherwise use the provided URL
      let mediaUrlToUse = mediaUrl;
      let mediaSource = "external_url"; // Track source for debugging

      if (file) {
        try {
          if (githubToken) {
            // Use GitHub upload with custom domain structure
            console.log("Uploading file to GitHub:", file.name);

            // Upload to GitHub using our enhanced handler
            setUploadStatus("Uploading to GitHub...");
            const uploadUrl = await handleMediaSubmit();

            if (!uploadUrl) {
              // handleMediaSubmit already sets error message
              setUploading(false);
              return;
            }

            console.log("File uploaded successfully to GitHub:", uploadUrl);
            mediaUrlToUse = uploadUrl;
            mediaSource = "uploaded_to_github"; // Set source to GitHub
          } else {
            // No GitHub token - try server-side upload
            console.log("No GitHub token provided, trying server-side upload");
            setUploadStatus("Uploading to server...");
            mediaUrlToUse = await uploadFile();
            console.log("File uploaded to server:", mediaUrlToUse);
            mediaSource = "server_cdn"; // Set source to server CDN
          }
        } catch (error) {
          console.error("File upload error:", error);
          setError(
            error instanceof Error
              ? `Upload failed: ${error.message}. Try adding a GitHub token for better upload reliability.`
              : "Upload failed. Try adding a GitHub token for better upload reliability."
          );
          setUploading(false);
          return;
        }
      }

      // Prepare project data
      const project: any = {
        title,
        description,
        technologies: technologies.split(",").map((t) => t.trim()),
        github: github || undefined,
        liveDemo: liveDemo || undefined,
        featured,
        tags,
        source: mediaSource, // Add source information to help with debugging
      };

      // Add media URL based on type
      if (mediaType === "image" && mediaUrlToUse) {
        project.image = mediaUrlToUse;
      } else if (mediaType === "video" && mediaUrlToUse) {
        project.video = mediaUrlToUse;
      }

      // Extract GitHub repo information from URL if available
      if (mediaSource === "uploaded_to_github" && mediaUrlToUse) {
        // Check if the URL contains githubusercontent.com
        if (mediaUrlToUse.includes("githubusercontent.com")) {
          const urlParts = mediaUrlToUse.split("/");
          // Format is usually: https://raw.githubusercontent.com/OWNER/REPO/BRANCH/path/to/file
          if (urlParts.length >= 7) {
            project.media_repo_owner = urlParts[3];
            project.media_repo_name = urlParts[4];
            project.media_repo_branch = urlParts[5];
            console.log(
              `📁 Extracted repo info: ${project.media_repo_owner}/${project.media_repo_name}`
            );
          }
        } else if (mediaUrlToUse.includes("video.kirbycope.com")) {
          // For kirbycope custom domain
          project.is_kirbycope_media = true;
        }
      }

      console.log("Project data prepared for saving:", project);

      // If using client storage, add project directly to localStorage
      if (useClientStorage) {
        const success = addClientProject(project as Project);
        if (!success) {
          throw new Error(
            "Failed to add project to client storage. This might be because a project with the same title already exists."
          );
        }
        setSuccess(true);
        setTimeout(() => router.push("/projects"), 2000);
        return;
      }

      // Normal server-side API call to save project to Supabase
      console.log("Sending project data to API:", JSON.stringify(project));

      const response = await fetch("/api/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(project),
      });

      if (!response.ok) {
        console.error(
          "API response error:",
          response.status,
          response.statusText
        );

        // Try to get error details
        const errorData = await response.json().catch(() => ({}));

        // Log the full error for debugging
        console.error("Full error details:", errorData);

        // If we got a 401 unauthorized, check auth credentials
        if (response.status === 401) {
          throw new Error(
            "Authentication failed. Please check your admin credentials."
          );
        }

        // If it's a validation error (422), show details
        if (response.status === 422) {
          throw new Error(
            `Validation error: ${
              errorData.error || "Please check all fields are correct"
            }`
          );
        }

        throw new Error(
          errorData.error || `Failed to add project: ${response.statusText}`
        );
      }

      const data = await response.json();
      console.log("Project saved successfully:", data);

      // If we got an edge runtime response
      if (data.isEdgeRuntime) {
        // Add to client storage
        const success = addClientProject(project as Project);
        if (!success) {
          throw new Error("Failed to add project to client storage");
        }
      }

      // Force refresh the projects data
      await getProjects(true); // Add a forceRefresh parameter to getProjects in your implementation

      setSuccess(true);
      setTimeout(() => {
        // Force reload the page to ensure new data is fetched
        window.location.href = "/projects";
      }, 2000);
    } catch (error) {
      console.error("Error adding project:", error);
      setError(
        error instanceof Error ? error.message : "An unknown error occurred"
      );
    } finally {
      setUploading(false);
    }
  };

  // Handle tag toggle
  const toggleTag = (tag: ProjectCategory) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  // Validate form before submission
  const validateForm = () => {
    // Clear any previous errors
    setError(null);

    // Required fields check
    if (!title || !description) {
      setError("Title and description are required");
      return false;
    }

    // Media check - either file or URL must be provided
    if (!file && !mediaUrl) {
      setError("Please provide either a file to upload or an external URL");
      return false;
    }

    return true;
  };

  // Add the missing handler for GitHub token updates
  const handleTokenSaved = (token: string) => {
    setGithubToken(token);
  };

  // Function to handle transition completion
  const handleTransitionComplete = () => {
    setContentVisible(true);
  };

  // If still checking admin status, show loading
  if (isCheckingAdmin) {
    return (
      <PageTransition onComplete={handleTransitionComplete}>
        <div
          className={cn(
            "min-h-screen flex items-center justify-center",
            theme === "dark"
              ? "bg-gray-950 text-white"
              : "bg-gray-50 text-gray-900"
          )}
        >
          <div
            className={cn(
              "w-16 h-16 border-4 rounded-full animate-spin mx-auto mb-4",
              theme === "dark"
                ? "border-blue-500 border-t-transparent"
                : "border-blue-600 border-t-transparent"
            )}
          ></div>
          <p>Loading...</p>
        </div>
      </PageTransition>
    );
  }

  // If not admin, show access denied
  if (!isAdmin) {
    return (
      <PageTransition onComplete={handleTransitionComplete}>
        <div
          className={cn(
            "min-h-screen pt-16 px-4",
            theme === "dark"
              ? "bg-gray-950 text-white"
              : "bg-gray-50 text-gray-900"
          )}
        >
          <div className="max-w-md mx-auto text-center">
            <h1 className="text-2xl font-bold mb-4">Access Denied</h1>
            <p className="mb-8">
              You don't have permission to access this page.
            </p>
            <Link
              href="/projects"
              className={cn(
                "px-4 py-2 rounded-md transition-colors",
                theme === "dark"
                  ? "bg-blue-600 hover:bg-blue-500 text-white"
                  : "bg-blue-500 hover:bg-blue-400 text-white"
              )}
            >
              Back to Projects
            </Link>
          </div>
        </div>
      </PageTransition>
    );
  }

  // Render the form for authorized users
  return (
    <>
      {/* Fixed navbar outside PageTransition - always visible with highest z-index */}
      {navbarVisible && (
        <div
          className="fixed top-4 left-4 right-4 z-[9999] flex justify-center pointer-events-none"
          style={{
            position: "fixed",
            willChange: "auto",
            transform: "translateZ(0)", // Force hardware acceleration and new stacking context
            backfaceVisibility: "hidden", // Ensure stability
          }}
        >
          <div className="pointer-events-auto">
            <NavbarMenuGlass
              title="Upload Project"
              onMenuToggle={handleMenuToggle}
            />
          </div>
        </div>
      )}

      <PageTransition onComplete={handleTransitionComplete}>
        <div
          className={cn(
            "min-h-screen pt-16 pb-20 px-4 transition-opacity duration-500",
            theme === "dark"
              ? "bg-gray-950 text-white"
              : "bg-gray-50 text-gray-900",
            contentVisible ? "opacity-100" : "opacity-0"
          )}
        >
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-8">
              <h1 className="text-3xl font-bold">Add New Project</h1>
              <Link
                href="/projects"
                className={cn(
                  "flex items-center gap-2 transition-colors",
                  theme === "dark"
                    ? "text-gray-400 hover:text-white"
                    : "text-gray-500 hover:text-gray-900"
                )}
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to Projects</span>
              </Link>
            </div>

            {success ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "p-6 rounded-lg mb-6 text-center",
                  theme === "dark"
                    ? "bg-green-900/30 border border-green-500"
                    : "bg-green-100 border border-green-300"
                )}
              >
                <h2 className="text-xl font-medium mb-2">
                  Project Added Successfully!
                </h2>
                <p
                  className={
                    theme === "dark"
                      ? "text-green-300 mb-4"
                      : "text-green-700 mb-4"
                  }
                >
                  Your new project has been added to the portfolio.
                </p>
                <div className="mt-4">
                  <Link
                    href="/projects"
                    className={cn(
                      "px-4 py-2 rounded-md transition-colors",
                      theme === "dark"
                        ? "bg-green-700 hover:bg-green-600 text-white"
                        : "bg-green-600 hover:bg-green-500 text-white"
                    )}
                  >
                    View All Projects
                  </Link>
                </div>
              </motion.div>
            ) : (
              <>
                {/* Add storage notice */}
                {useClientStorage && (
                  <div
                    className={cn(
                      "rounded-lg p-4 mb-6",
                      theme === "dark"
                        ? "bg-blue-900/30 border border-blue-500"
                        : "bg-blue-100 border border-blue-300"
                    )}
                  >
                    <h3
                      className={cn(
                        "font-medium mb-1 flex items-center",
                        theme === "dark" ? "text-blue-300" : "text-blue-700"
                      )}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5 mr-2"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      Browser Storage Mode
                    </h3>
                    <p
                      className={cn(
                        "text-sm mb-2",
                        theme === "dark" ? "text-blue-100" : "text-blue-800"
                      )}
                    >
                      This site is running in browser storage mode. Projects you
                      add will only be saved in <strong>this browser</strong> on{" "}
                      <strong>this device</strong>.
                    </p>
                    <p
                      className={cn(
                        "text-xs",
                        theme === "dark" ? "text-blue-200" : "text-blue-700"
                      )}
                    >
                      To share projects across browsers and devices, use the
                      Import/Export feature in the admin panel.
                    </p>
                  </div>
                )}

                {/* GitHub token input */}
                <GitHubTokenInput onTokenSaved={handleTokenSaved} />

                <form onSubmit={handleSubmit} className="space-y-8">
                  {error && (
                    <div
                      className={cn(
                        "p-4 rounded-lg",
                        theme === "dark"
                          ? "bg-red-900/30 border border-red-500"
                          : "bg-red-100 border border-red-300"
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <X
                          className={cn(
                            "h-5 w-5 mt-0.5 flex-shrink-0",
                            theme === "dark" ? "text-red-400" : "text-red-500"
                          )}
                        />
                        <div>
                          <h3
                            className={cn(
                              "font-medium mb-1",
                              theme === "dark" ? "text-red-300" : "text-red-700"
                            )}
                          >
                            Error
                          </h3>
                          <p
                            className={cn(
                              "text-sm",
                              theme === "dark" ? "text-red-200" : "text-red-600"
                            )}
                          >
                            {error}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                    {/* Left column (3/5 width) */}
                    <div className="lg:col-span-3 space-y-6">
                      {/* Title field */}
                      <div>
                        <label className="block text-sm font-medium mb-2">
                          Project Title
                        </label>
                        <input
                          type="text"
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          className={cn(
                            "w-full rounded-lg px-4 py-3 focus:outline-none focus:ring-2 transition-colors",
                            theme === "dark"
                              ? "bg-gray-900 border border-gray-700 focus:ring-blue-500/50 focus:border-blue-500/50"
                              : "bg-white border border-gray-300 focus:ring-blue-500/50 focus:border-blue-500/50"
                          )}
                          required
                        />
                      </div>

                      {/* Description field */}
                      <div>
                        <label className="block text-sm font-medium mb-2">
                          Description
                        </label>
                        <textarea
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          className={cn(
                            "w-full rounded-lg px-4 py-3 h-32 focus:outline-none focus:ring-2 transition-colors",
                            theme === "dark"
                              ? "bg-gray-900 border border-gray-700 focus:ring-blue-500/50 focus:border-blue-500/50"
                              : "bg-white border border-gray-300 focus:ring-blue-500/50 focus:border-blue-500/50"
                          )}
                          required
                        />
                      </div>

                      {/* Media upload section */}
                      <div
                        className={cn(
                          "rounded-lg p-6",
                          theme === "dark"
                            ? "bg-gray-900/50 border border-gray-800"
                            : "bg-gray-100 border border-gray-200"
                        )}
                      >
                        <h3 className="text-lg font-medium mb-4">
                          Project Media
                        </h3>

                        <div className="flex gap-6 mb-4">
                          <label className="inline-flex items-center cursor-pointer">
                            <input
                              type="radio"
                              name="mediaType"
                              checked={mediaType === "image"}
                              onChange={() => setMediaType("image")}
                              className="mr-2 text-blue-500"
                            />
                            <span>Image</span>
                          </label>
                          <label className="inline-flex items-center cursor-pointer">
                            <input
                              type="radio"
                              name="mediaType"
                              checked={mediaType === "video"}
                              onChange={() => setMediaType("video")}
                              className="mr-2 text-blue-500"
                            />
                            <span>Video</span>
                          </label>
                        </div>

                        <div className="space-y-5">
                          {/* File upload */}
                          <div
                            className={cn(
                              "relative border-2 border-dashed rounded-lg p-6 text-center transition-colors",
                              mediaUrl
                                ? theme === "dark"
                                  ? "border-gray-600 opacity-60"
                                  : "border-gray-400 opacity-60"
                                : !githubToken
                                ? theme === "dark"
                                  ? "border-red-800/50 bg-red-900/10"
                                  : "border-red-300/50 bg-red-50/50"
                                : theme === "dark"
                                ? "border-gray-700 hover:border-gray-500"
                                : "border-gray-300 hover:border-gray-400"
                            )}
                          >
                            <input
                              type="file"
                              onChange={handleFileChange}
                              accept={
                                mediaType === "image" ? "image/*" : "video/*"
                              }
                              className={cn(
                                "absolute inset-0 w-full h-full opacity-0",
                                mediaUrl || !githubToken
                                  ? "cursor-not-allowed"
                                  : "cursor-pointer"
                              )}
                              disabled={!!mediaUrl || !githubToken}
                            />
                            <Upload
                              className={cn(
                                "mx-auto h-8 w-8 mb-2",
                                theme === "dark"
                                  ? "text-gray-400"
                                  : "text-gray-500"
                              )}
                            />
                            <p
                              className={cn(
                                "text-sm mb-1",
                                theme === "dark"
                                  ? "text-gray-300"
                                  : "text-gray-600"
                              )}
                            >
                              {mediaUrl
                                ? "External URL is being used"
                                : githubToken
                                ? `Drag & drop your ${mediaType} here or click to browse`
                                : "Add a GitHub token above to enable file uploads"}
                            </p>
                            <p
                              className={cn(
                                "text-xs",
                                theme === "dark"
                                  ? "text-gray-500"
                                  : "text-gray-400"
                              )}
                            >
                              {mediaType === "image"
                                ? "JPG, PNG, GIF, WebP, SVG, AVIF"
                                : "MP4, WebM"}
                              {!githubToken && " • GitHub token required"}
                            </p>
                            {file && !mediaUrl && (
                              <div
                                className={cn(
                                  "mt-3 py-2 px-3 rounded-md inline-flex items-center text-sm",
                                  theme === "dark"
                                    ? "bg-gray-800 text-gray-300"
                                    : "bg-gray-200 text-gray-700"
                                )}
                              >
                                <span className="truncate max-w-[200px]">
                                  {file.name}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setFile(null)}
                                  className={cn(
                                    "ml-2",
                                    theme === "dark"
                                      ? "text-gray-400 hover:text-white"
                                      : "text-gray-500 hover:text-gray-700"
                                  )}
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                          </div>

                          {file && uploading && (
                            <div
                              className={cn(
                                "mt-3 text-sm",
                                theme === "dark"
                                  ? "text-blue-400"
                                  : "text-blue-600"
                              )}
                            >
                              <div className="animate-pulse">
                                {uploadStatus || "Processing..."}
                              </div>
                            </div>
                          )}

                          {/* OR divider */}
                          <div className="flex items-center my-4">
                            <hr
                              className={
                                theme === "dark"
                                  ? "flex-grow border-gray-800"
                                  : "flex-grow border-gray-200"
                              }
                            />
                            <span
                              className={
                                theme === "dark"
                                  ? "px-4 text-sm text-gray-500"
                                  : "px-4 text-sm text-gray-400"
                              }
                            >
                              OR
                            </span>
                            <hr
                              className={
                                theme === "dark"
                                  ? "flex-grow border-gray-800"
                                  : "flex-grow border-gray-200"
                              }
                            />
                          </div>

                          {/* External URL */}
                          <div className={cn(file ? "opacity-60" : "")}>
                            <label className="block text-sm font-medium mb-2">
                              External URL
                            </label>
                            <div className="relative">
                              <input
                                type="text"
                                value={mediaUrl}
                                onChange={(e) => {
                                  setMediaUrl(e.target.value);
                                  // Clear file selection if using external URL
                                  if (e.target.value) {
                                    setFile(null);
                                  }
                                }}
                                placeholder={`Enter ${mediaType} URL (https://...)`}
                                className={cn(
                                  "w-full rounded-lg px-4 py-3 focus:outline-none transition-colors pr-10",
                                  file
                                    ? theme === "dark"
                                      ? "text-gray-500 cursor-not-allowed bg-gray-900 border border-gray-700"
                                      : "text-gray-400 cursor-not-allowed bg-white border border-gray-300"
                                    : theme === "dark"
                                    ? "bg-gray-900 border border-gray-700 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50"
                                    : "bg-white border border-gray-300 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50"
                                )}
                                disabled={!!file}
                              />
                              {mediaUrl && (
                                <button
                                  type="button"
                                  onClick={() => setMediaUrl("")}
                                  className={cn(
                                    "absolute right-3 top-1/2 -translate-y-1/2",
                                    theme === "dark"
                                      ? "text-gray-400 hover:text-white"
                                      : "text-gray-500 hover:text-gray-700"
                                  )}
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                            {mediaUrl && (
                              <p className="text-xs text-green-500 mt-2">
                                Using external {mediaType} URL - no upload
                                needed
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right column (2/5 width) */}
                    <div className="lg:col-span-2 space-y-6">
                      {/* Project details card */}
                      <div
                        className={cn(
                          "rounded-lg p-6",
                          theme === "dark"
                            ? "bg-gray-900/50 border border-gray-800"
                            : "bg-gray-100 border border-gray-200"
                        )}
                      >
                        <h3 className="text-lg font-medium mb-4">
                          Project Details
                        </h3>

                        {/* Technologies field */}
                        <div className="mb-5">
                          <label className="block text-sm font-medium mb-2">
                            Technologies
                          </label>
                          <input
                            type="text"
                            value={technologies}
                            onChange={(e) => setTechnologies(e.target.value)}
                            placeholder="React, NextJS, TypeScript..."
                            className={cn(
                              "w-full rounded-lg px-4 py-3 focus:outline-none focus:ring-2 transition-colors",
                              theme === "dark"
                                ? "bg-gray-900 border border-gray-700 focus:ring-blue-500/50 focus:border-blue-500/50"
                                : "bg-white border border-gray-300 focus:ring-blue-500/50 focus:border-blue-500/50"
                            )}
                          />
                          <p
                            className={cn(
                              "text-xs mt-1",
                              theme === "dark"
                                ? "text-gray-500"
                                : "text-gray-400"
                            )}
                          >
                            Comma-separated values
                          </p>
                        </div>

                        {/* Tags section */}
                        <div className="mb-5">
                          <label className="block text-sm font-medium mb-2">
                            Categories
                          </label>
                          <div className="flex flex-wrap gap-2">
                            {["Coding", "Design", "Animation"].map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() =>
                                  toggleTag(tag as ProjectCategory)
                                }
                                className={cn(
                                  "px-3 py-1.5 text-sm rounded-full border transition-colors",
                                  tags.includes(tag as ProjectCategory)
                                    ? theme === "dark"
                                      ? "bg-blue-900/50 text-blue-100 border-blue-700"
                                      : "bg-blue-100 text-blue-800 border-blue-300"
                                    : theme === "dark"
                                    ? "bg-gray-900 text-gray-300 border-gray-700 hover:bg-gray-800"
                                    : "bg-gray-200 text-gray-700 border-gray-300 hover:bg-gray-300"
                                )}
                              >
                                {tag}
                              </button>
                            ))}
                          </div>
                          <p
                            className={cn(
                              "text-xs mt-2",
                              theme === "dark"
                                ? "text-gray-500"
                                : "text-gray-400"
                            )}
                          >
                            Select applicable categories for filtering
                          </p>
                        </div>

                        {/* Links section */}
                        <div className="space-y-4">
                          <h4
                            className={cn(
                              "text-sm font-medium",
                              theme === "dark"
                                ? "text-gray-300"
                                : "text-gray-700"
                            )}
                          >
                            External Links
                          </h4>

                          {/* GitHub URL field */}
                          <div>
                            <label
                              className={cn(
                                "block text-xs mb-1",
                                theme === "dark"
                                  ? "text-gray-400"
                                  : "text-gray-500"
                              )}
                            >
                              GitHub Repository
                            </label>
                            <input
                              type="url"
                              value={github}
                              onChange={(e) => setGithub(e.target.value)}
                              placeholder="https://github.com/..."
                              className={cn(
                                "w-full rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 transition-colors",
                                theme === "dark"
                                  ? "bg-gray-900 border border-gray-700 focus:ring-blue-500/50 focus:border-blue-500/50"
                                  : "bg-white border border-gray-300 focus:ring-blue-500/50 focus:border-blue-500/50"
                              )}
                            />
                          </div>

                          {/* Live Demo URL field */}
                          <div>
                            <label
                              className={cn(
                                "block text-xs mb-1",
                                theme === "dark"
                                  ? "text-gray-400"
                                  : "text-gray-500"
                              )}
                            >
                              Live Demo
                            </label>
                            <input
                              type="url"
                              value={liveDemo}
                              onChange={(e) => setLiveDemo(e.target.value)}
                              placeholder="https://..."
                              className={cn(
                                "w-full rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 transition-colors",
                                theme === "dark"
                                  ? "bg-gray-900 border border-gray-700 focus:ring-blue-500/50 focus:border-blue-500/50"
                                  : "bg-white border border-gray-300 focus:ring-blue-500/50 focus:border-blue-500/50"
                              )}
                            />
                          </div>

                          {/* Featured checkbox */}
                          <div
                            className={cn(
                              "mt-6 pt-4 border-t",
                              theme === "dark"
                                ? "border-gray-800"
                                : "border-gray-200"
                            )}
                          >
                            <label className="flex items-center cursor-pointer group">
                              <input
                                type="checkbox"
                                id="featured"
                                checked={featured}
                                onChange={(e) => setFeatured(e.target.checked)}
                                className={cn(
                                  "mr-3 text-blue-500 rounded focus:ring-blue-500/50",
                                  theme === "dark"
                                    ? "border-gray-700"
                                    : "border-gray-300"
                                )}
                              />
                              <span
                                className={cn(
                                  "text-sm font-medium transition-colors",
                                  theme === "dark"
                                    ? "group-hover:text-white"
                                    : "group-hover:text-gray-900"
                                )}
                              >
                                Featured project
                              </span>
                              <p
                                className={cn(
                                  "text-xs mt-0.5",
                                  theme === "dark"
                                    ? "text-gray-500"
                                    : "text-gray-400"
                                )}
                              >
                                Featured projects may be highlighted in special
                                sections
                              </p>
                            </label>
                          </div>
                        </div>
                      </div>

                      {/* Submit button */}
                      <div className="pt-2">
                        <button
                          type="submit"
                          disabled={uploading}
                          className={cn(
                            "w-full py-3 px-6 rounded-lg font-medium transition-colors",
                            uploading
                              ? theme === "dark"
                                ? "opacity-50 cursor-not-allowed bg-blue-900"
                                : "opacity-50 cursor-not-allowed bg-blue-300"
                              : theme === "dark"
                              ? "bg-blue-600 hover:bg-blue-500 text-white"
                              : "bg-blue-500 hover:bg-blue-400 text-white"
                          )}
                        >
                          {uploading ? "Adding project..." : "Add Project"}
                        </button>
                      </div>

                      <div
                        className={cn(
                          "text-center p-4 rounded-lg text-sm",
                          theme === "dark"
                            ? "bg-red-700"
                            : "bg-red-100 border border-red-200"
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => router.push("/projects")}
                          className={cn(
                            "text-sm hover:text-white",
                            theme === "dark"
                              ? "text-white"
                              : "text-red-700 hover:text-red-800"
                          )}
                        >
                          Cancel and return to projects
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </PageTransition>

      {/* RadialMenu positioned outside PageTransition */}
      <RadialMenu
        isOpen={isRadialMenuOpen}
        onClose={() => setIsRadialMenuOpen(false)}
      />
    </>
  );
}
