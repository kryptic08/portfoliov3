"use client";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Database,
  Check,
  X,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase";

interface DebugData {
  timestamp: string;
  environment: {
    supabaseUrl: boolean;
    supabaseKey: boolean;
    supabaseUrlMasked: string | null;
  };
  connection: {
    status: "success" | "error";
    message: string;
    count: number | null;
  };
  getProjectsFunction: {
    status: "success" | "error";
    count: number;
    error: string | null;
    sampleTitles: string[];
  };
  directQuery: {
    status: "success" | "error";
    message: string;
    count: number;
    error: string | null;
  };
}

export default function DatabaseDebug() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [debugData, setDebugData] = useState<DebugData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAdminMode, setIsAdminMode] = useState(false);

  // Check for admin mode
  useEffect(() => {
    try {
      const adminStatus = sessionStorage.getItem("isAdminMode") === "true";
      setIsAdminMode(adminStatus);
      console.log("DB Debug component - Admin mode:", adminStatus);
    } catch (e) {
      console.error("Failed to check admin status:", e);
    }
  }, []);

  async function fetchDebugData() {
    setIsLoading(true);
    setError(null);

    try {
      const supabase = getSupabaseBrowserClient();
      // Get the current user's session
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();
      if (sessionError || !session) {
        throw new Error("Authentication required. Please log in again.");
      }

      const response = await fetch("/api/debug-projects", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) {
        throw new Error(
          `HTTP error ${response.status}: ${response.statusText}`
        );
      }

      const data = await response.json();
      setDebugData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsLoading(false);
    }
  }

  // Fetch on first expand
  useEffect(() => {
    if (isExpanded && !debugData && !isLoading) {
      fetchDebugData();
    }
  }, [isExpanded, debugData, isLoading]);

  // Don't render anything if not in admin mode - Remove the fallback message
  if (!isAdminMode) {
    return null; // Just return null instead of a placeholder message
  }

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-4 text-left"
      >
        <div className="flex items-center">
          <Database className="h-5 w-5 text-blue-400 mr-2" />
          <span className="font-medium">Database Diagnostics</span>
        </div>
        {isExpanded ? (
          <ChevronUp className="h-4 w-4 text-gray-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-gray-400" />
        )}
      </button>

      {isExpanded && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="px-4 pb-4"
        >
          <div className="flex justify-end mb-4">
            <button
              onClick={fetchDebugData}
              disabled={isLoading}
              className="flex items-center gap-2 text-xs bg-blue-900/40 hover:bg-blue-800/60 text-blue-300 py-1 px-3 rounded-md transition-colors"
            >
              <RefreshCw
                className={`h-3 w-3 ${isLoading ? "animate-spin" : ""}`}
              />
              {isLoading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {error && (
            <div className="mb-4 bg-red-900/30 border border-red-500/30 rounded-md p-3 text-sm text-red-300">
              <div className="flex items-center gap-2 mb-1">
                <AlertTriangle className="h-4 w-4" />
                <span className="font-medium">Error fetching debug data</span>
              </div>
              <p className="text-xs">{error}</p>
            </div>
          )}

          {debugData && (
            <div className="space-y-4 text-sm">
              {/* Environment Section */}
              <div className="border border-gray-800 rounded-md overflow-hidden">
                <div className="bg-gray-800/50 px-3 py-2 font-medium">
                  Environment
                </div>
                <div className="p-3 space-y-2">
                  <div className="flex items-center">
                    <span className="w-32 text-gray-400">Supabase URL:</span>
                    {debugData.environment.supabaseUrl ? (
                      <span className="text-green-400 flex items-center">
                        <Check className="h-3 w-3 mr-1" /> Set (
                        {debugData.environment.supabaseUrlMasked})
                      </span>
                    ) : (
                      <span className="text-red-400 flex items-center">
                        <X className="h-3 w-3 mr-1" /> Missing
                      </span>
                    )}
                  </div>
                  <div className="flex items-center">
                    <span className="w-32 text-gray-400">Supabase Key:</span>
                    {debugData.environment.supabaseKey ? (
                      <span className="text-green-400 flex items-center">
                        <Check className="h-3 w-3 mr-1" /> Set
                      </span>
                    ) : (
                      <span className="text-red-400 flex items-center">
                        <X className="h-3 w-3 mr-1" /> Missing
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Database Connection */}
              <div className="border border-gray-800 rounded-md overflow-hidden">
                <div className="bg-gray-800/50 px-3 py-2 font-medium">
                  Database Connection
                </div>
                <div className="p-3">
                  <div className="flex items-center mb-2">
                    <span className="w-24 text-gray-400">Status:</span>
                    {debugData.connection.status === "success" ? (
                      <span className="text-green-400 flex items-center">
                        <Check className="h-3 w-3 mr-1" /> Connected
                      </span>
                    ) : (
                      <span className="text-red-400 flex items-center">
                        <X className="h-3 w-3 mr-1" /> Failed
                      </span>
                    )}
                  </div>
                  {debugData.connection.status === "error" && (
                    <div className="bg-red-900/20 border border-red-500/20 rounded p-2 text-xs text-red-300">
                      {debugData.connection.message}
                    </div>
                  )}
                </div>
              </div>

              {/* Projects Function Test */}
              <div className="border border-gray-800 rounded-md overflow-hidden">
                <div className="bg-gray-800/50 px-3 py-2 font-medium">
                  getProjects() Function
                </div>
                <div className="p-3">
                  <div className="space-y-2">
                    <div className="flex items-center">
                      <span className="w-24 text-gray-400">Status:</span>
                      {debugData.getProjectsFunction.status === "success" ? (
                        <span className="text-green-400 flex items-center">
                          <Check className="h-3 w-3 mr-1" /> Working
                        </span>
                      ) : (
                        <span className="text-red-400 flex items-center">
                          <X className="h-3 w-3 mr-1" /> Failed
                        </span>
                      )}
                    </div>
                    <div className="flex items-center">
                      <span className="w-24 text-gray-400">Projects:</span>
                      <span className="text-blue-300">
                        {debugData.getProjectsFunction.count}
                      </span>
                    </div>

                    {debugData.getProjectsFunction.count > 0 && (
                      <div>
                        <span className="text-gray-400 block mb-1">
                          Sample Projects:
                        </span>
                        <ul className="list-disc list-inside text-xs text-gray-300 space-y-1 pl-2">
                          {debugData.getProjectsFunction.sampleTitles.map(
                            (title, idx) => (
                              <li key={idx}>{title}</li>
                            )
                          )}
                        </ul>
                      </div>
                    )}

                    {debugData.getProjectsFunction.error && (
                      <div className="bg-red-900/20 border border-red-500/20 rounded p-2 text-xs text-red-300">
                        Error: {debugData.getProjectsFunction.error}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Direct Query Test */}
              <div className="border border-gray-800 rounded-md overflow-hidden">
                <div className="bg-gray-800/50 px-3 py-2 font-medium">
                  Direct Query Test
                </div>
                <div className="p-3">
                  <div className="space-y-2">
                    <div className="flex items-center">
                      <span className="w-24 text-gray-400">Status:</span>
                      {debugData.directQuery.status === "success" ? (
                        <span className="text-green-400 flex items-center">
                          <Check className="h-3 w-3 mr-1" /> Success
                        </span>
                      ) : (
                        <span className="text-red-400 flex items-center">
                          <X className="h-3 w-3 mr-1" /> Failed
                        </span>
                      )}
                    </div>
                    <div className="flex items-center">
                      <span className="w-24 text-gray-400">Results:</span>
                      <span className="text-blue-300">
                        {debugData.directQuery.count}
                      </span>
                    </div>

                    {debugData.directQuery.error && (
                      <div className="bg-red-900/20 border border-red-500/20 rounded p-2 text-xs text-red-300">
                        Error: {debugData.directQuery.error}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-xs text-gray-500 text-right">
                Last updated: {new Date(debugData.timestamp).toLocaleString()}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
