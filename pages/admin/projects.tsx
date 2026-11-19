import { useState, FormEvent, useEffect } from "react";
import { useRouter } from "next/router";
import { motion } from "framer-motion";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  ShieldCheck,
  Settings,
  Plus,
  Pencil,
  LayoutGrid,
  Terminal,
  HelpCircle,
  Edit,
  MessageSquare,
  AlertTriangle,
  Info,
} from "lucide-react";
import { JetBrains_Mono } from "next/font/google";
import { GlowingButton } from "@/components/ui/glowing-button";
import PageTransition from "@/components/page-transition";
import { EraNavbar } from "@/components/home/EraNavbar";
import { ThemeProvider } from "@/context/ThemeProvider";
import { SkyPageBackdrop } from "@/components/ui/SkyPageBackdrop";
import { cn } from "@/lib/utils";
import ProjectEditor from "@/components/admin/ProjectEditor";
import {
  checkAdminStatus,
  getCurrentUser,
  signInWithSupabase,
  signOutFromSupabase,
} from "@/lib/auth";

// Dynamic import for LoadingScreen to avoid SSR issues
const LoadingScreen = dynamic(() => import("@/components/LoadingScreen"), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 bg-black flex items-center justify-center z-[9999]">
      <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  ),
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
});

export default function AdminProjectsPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showLoginForm, setShowLoginForm] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [navbarVisible, setNavbarVisible] = useState(false);
  const [isRadialMenuOpen, setIsRadialMenuOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Show navbar after a brief delay
    const timer = setTimeout(() => {
      setNavbarVisible(true);
    }, 300);

    return () => clearTimeout(timer);
  }, []);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const { user } = await signInWithSupabase(username, password);
      const isAdmin = await checkAdminStatus(user.id);
      if (!isAdmin) {
        setError("Access denied. Only the original admin can log in.");
        await signOutFromSupabase();
        return;
      }

      setIsAuthenticated(true);
      sessionStorage.setItem("isAdminMode", "true");
      sessionStorage.setItem("adminUserId", user.id);
      setShowLoginForm(false);
    } catch (err: any) {
      setError(err?.message || "Invalid credentials");
    }
  };

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const user = await getCurrentUser();
        if (user) {
          const isAdmin = await checkAdminStatus(user.id);
          if (isAdmin) {
            setIsAuthenticated(true);
            sessionStorage.setItem("isAdminMode", "true");
            sessionStorage.setItem("adminUserId", user.id);
            setLoading(false);
            return;
          }

          await signOutFromSupabase();
          sessionStorage.removeItem("isAdminMode");
          sessionStorage.removeItem("adminUserId");
        }
      } catch (err) {
        console.error("Failed to restore admin session:", err);
      }

      setShowLoginForm(true);
      setLoading(false);
    };

    checkAuth();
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

  if (loading) {
    return <LoadingScreen />;
  }

  if (showLoginForm) {
    return (
      <ThemeProvider>
        <div
          className={`${jetbrains.className} relative min-h-screen w-full bg-[#001D3D] text-[#F5F8FC] flex flex-col scrollbar-hide overflow-x-hidden`}
        >
          <EraNavbar />
          <SkyPageBackdrop />

          <PageTransition>
            <div className="relative container mx-auto px-4 pt-28 pb-28 z-10">
              <div className="mb-8 flex justify-between items-center">
                <Link
                  href="/projects"
                  className="inline-flex items-center gap-2 rounded-[8px] border border-white/20 bg-[#002855]/90 px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-white hover:border-white hover:text-[#001D3D] transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Projects</span>
                </Link>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="max-w-md mx-auto space-y-8 p-8 bg-[#002855]/95 backdrop-blur-md rounded-[12px] border border-white/15 shadow-md"
              >
                <div className="text-center">
                  <div className="flex justify-center mb-4">
                    <div className="w-16 h-16 bg-[#001D3D] rounded-full flex items-center justify-center border border-white/20">
                      <ShieldCheck className="h-8 w-8 text-white" />
                    </div>
                  </div>
                  <h2 className="text-2xl font-bold text-white">Admin Access</h2>
                  <p className="mt-2 text-sm text-[#A6BCD6]">
                    Enter your credentials to manage projects
                  </p>
                </div>

                <form className="mt-8 space-y-6" onSubmit={handleLogin}>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-white text-sm text-center bg-[#C1121F]/25 py-2 rounded border border-[#C1121F]/40"
                    >
                      {error}
                    </motion.div>
                  )}

                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="username"
                        className="block text-sm font-medium text-[#A6BCD6] mb-1"
                      >
                        Email
                      </label>
                      <input
                        id="username"
                        type="email"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="appearance-none rounded-[8px] relative block w-full px-3 py-2 border border-white/15 bg-[#001D3D] text-white placeholder-[#A6BCD6]/60 focus:outline-none focus:ring-1 focus:ring-white focus:border-white transition-colors"
                        placeholder="Enter admin email"
                        required
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="password"
                        className="block text-sm font-medium text-[#A6BCD6] mb-1"
                      >
                        Password
                      </label>
                      <input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="appearance-none rounded-[8px] relative block w-full px-3 py-2 border border-white/15 bg-[#001D3D] text-white placeholder-[#A6BCD6]/60 focus:outline-none focus:ring-1 focus:ring-white focus:border-white transition-colors"
                        placeholder="Enter password"
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full flex justify-center items-center gap-2 py-2.5 px-4 bg-[#C1121F] hover:bg-[#D61A28] rounded-[8px] text-white font-bold uppercase tracking-[0.12em] text-xs shadow-sm transition-all duration-200 cursor-pointer"
                  >
                    Login to Dashboard
                  </button>
                </form>
              </motion.div>
            </div>
          </PageTransition>
        </div>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      <EraNavbar />

      <div
        className={`${jetbrains.className} relative min-h-screen w-full bg-[#001D3D] text-[#F5F8FC] flex flex-col scrollbar-hide overflow-x-hidden`}
      >
        <SkyPageBackdrop />

        <div className="relative container mx-auto px-4 pt-28 pb-28 z-10">
          <div className="mb-8 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Settings className="h-5 w-5 text-blue-400" />
                  <h1 className="text-3xl font-bold text-white">
                    Project Management
                  </h1>
                </div>
                <p className="text-gray-400 text-sm">
                  Add, edit, or remove projects from your portfolio
                </p>
              </div>

              {/* Enhanced admin controls */}
              <div className="flex gap-3">
                <Link href="/projects">
                  <GlowingButton
                    title="View Projects"
                    icon={<ArrowLeft className="h-4 w-4" />}
                    variant="muted"
                    className="text-sm bg-gray-900/50"
                    borderWidth={1}
                  />
                </Link>

                <button
                  onClick={() => {
                    sessionStorage.removeItem("isAdminMode");
                    sessionStorage.removeItem("adminUserId");
                    void signOutFromSupabase();
                    setIsAuthenticated(false);
                    setShowLoginForm(true);
                  }}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2",
                    "bg-red-500/20 hover:bg-red-500/30 text-red-300",
                    "rounded transition-colors text-sm",
                    "border border-red-500/30 hover:border-red-500/50"
                  )}
                >
                  Sign Out
                </button>
              </div>
            </div>

            {/* Quick action buttons for editor */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 my-6">
              <div
                className="bg-gray-800/50 hover:bg-gray-800/80 transition-colors border border-gray-700/50 hover:border-blue-500/30 rounded-lg p-4 cursor-pointer group"
                onClick={() => {
                  const editorComponent = document.querySelector(
                    "[data-action='create-project']"
                  );
                  if (editorComponent) editorComponent.click();
                }}
              >
                <div className="flex items-center gap-3">
                  <div className="bg-blue-900/30 text-blue-400 p-2 rounded-md">
                    <Plus className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-medium text-white group-hover:text-blue-300 transition-colors">
                      Create Project
                    </h3>
                    <p className="text-xs text-gray-400">
                      Add a new project to your portfolio
                    </p>
                  </div>
                </div>
              </div>

              <div
                className="bg-gray-800/50 hover:bg-gray-800/80 transition-colors border border-gray-700/50 hover:border-green-500/30 rounded-lg p-4 cursor-pointer group"
                onClick={() => {
                  const editorComponent = document.querySelector(
                    "[data-action='edit-projects']"
                  );
                  if (editorComponent) editorComponent.click();
                }}
              >
                <div className="flex items-center gap-3">
                  <div className="bg-green-900/30 text-green-400 p-2 rounded-md">
                    <Pencil className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-medium text-white group-hover:text-green-300 transition-colors">
                      Edit Projects
                    </h3>
                    <p className="text-xs text-gray-400">
                      Modify existing project details
                    </p>
                  </div>
                </div>
              </div>

              <div
                className="bg-gray-800/50 hover:bg-gray-800/80 transition-colors border border-gray-700/50 hover:border-purple-500/30 rounded-lg p-4 cursor-pointer group"
                onClick={() => {
                  const editorComponent = document.querySelector(
                    "[data-action='manage-categories']"
                  );
                  if (editorComponent) editorComponent.click();
                }}
              >
                <div className="flex items-center gap-3">
                  <div className="bg-purple-900/30 text-purple-400 p-2 rounded-md">
                    <LayoutGrid className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-medium text-white group-hover:text-purple-300 transition-colors">
                      Manage Categories
                    </h3>
                    <p className="text-xs text-gray-400">
                      Organize projects by category
                    </p>
                  </div>
                </div>
              </div>

              <div
                className="bg-gray-800/50 hover:bg-gray-800/80 transition-colors border border-gray-700/50 hover:border-amber-500/30 rounded-lg p-4 cursor-pointer group"
                onClick={() => {
                  const editorComponent = document.querySelector(
                    "[data-action='add-technologies']"
                  );
                  if (editorComponent) editorComponent.click();
                }}
              >
                <div className="flex items-center gap-3">
                  <div className="bg-amber-900/30 text-amber-400 p-2 rounded-md">
                    <Terminal className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-medium text-white group-hover:text-amber-300 transition-colors">
                      Technologies
                    </h3>
                    <p className="text-xs text-gray-400">
                      Update project technologies
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Improved help section */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.5 }}
              className="bg-blue-900/20 border border-blue-500/30 rounded-lg px-4 py-3 text-sm text-blue-300"
            >
              <div className="flex items-start gap-3">
                <HelpCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium mb-2">Editing Projects:</p>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-blue-200/90">
                    <li className="flex items-start gap-2">
                      <div className="bg-blue-800/30 p-1 rounded mt-0.5">
                        <Edit className="h-3 w-3 text-blue-300" />
                      </div>
                      <span>
                        Click any project card or the Edit button to modify it
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="bg-blue-800/30 p-1 rounded mt-0.5">
                        <Plus className="h-3 w-3 text-blue-300" />
                      </div>
                      <span>Use "Add New Project" to create new content</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="bg-blue-800/30 p-1 rounded mt-0.5">
                        <MessageSquare className="h-3 w-3 text-blue-300" />
                      </div>
                      <span>Change descriptions, links, media, and tags</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="bg-blue-800/30 p-1 rounded mt-0.5">
                        <AlertTriangle className="h-3 w-3 text-blue-300" />
                      </div>
                      <span>Warning: Deleting projects cannot be undone</span>
                    </li>
                  </ul>
                </div>
              </div>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="bg-gray-900/30 backdrop-blur-sm rounded-lg border border-white/5 p-6 shadow-xl"
          >
            <ProjectEditor />
          </motion.div>

          {/* Tips footer - keep existing code */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.5 }}
            className="mt-6 px-4 py-3 bg-gray-900/30 border border-white/5 rounded-md text-xs text-gray-400 flex justify-between"
          >
            <div className="flex items-center">
              <Info className="h-3.5 w-3.5 mr-2 text-gray-500" />
              <span>
                Changes save automatically to your database when you click Save.
              </span>
            </div>
            <div className="flex gap-3">
              <kbd className="px-2 py-0.5 rounded bg-gray-800 text-gray-400 border border-gray-700">
                Tab
              </kbd>
              <span className="text-gray-500">to navigate fields</span>
            </div>
          </motion.div>
        </div>
      </div>
    </ThemeProvider>
  );
}
