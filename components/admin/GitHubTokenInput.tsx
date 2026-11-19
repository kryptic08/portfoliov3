"use client";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Check, AlertCircle, KeyRound, Save } from "lucide-react";

interface GitHubTokenInputProps {
  onTokenSaved: (token: string) => void;
  className?: string;
}

export default function GitHubTokenInput({
  onTokenSaved,
  className,
}: GitHubTokenInputProps) {
  const [token, setToken] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [hasToken, setHasToken] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);

  // Check for token on load
  useEffect(() => {
    try {
      const savedToken = localStorage.getItem("github_token");
      if (savedToken) {
        setToken(savedToken);
        setHasToken(true);
        onTokenSaved(savedToken);
      }
    } catch (e) {
      console.error("Error reading token from localStorage:", e);
    }
  }, [onTokenSaved]);

  const saveToken = () => {
    if (!token) {
      setMessage({
        type: "error",
        text: "Please enter a token",
      });
      return;
    }

    try {
      localStorage.setItem("github_token", token);
      setHasToken(true);
      setShowForm(false);
      onTokenSaved(token);
      setMessage({
        type: "success",
        text: "GitHub token saved successfully",
      });

      // Clear success message after 3 seconds
      setTimeout(() => {
        setMessage(null);
      }, 3000);
    } catch (e) {
      console.error("Error saving token to localStorage:", e);
      setMessage({
        type: "error",
        text:
          "Failed to save token: " +
          (e instanceof Error ? e.message : String(e)),
      });
    }
  };

  const clearToken = () => {
    try {
      localStorage.removeItem("github_token");
      setToken("");
      setHasToken(false);
      onTokenSaved("");
      setMessage({
        type: "info",
        text: "GitHub token removed",
      });

      // Clear info message after 3 seconds
      setTimeout(() => {
        setMessage(null);
      }, 3000);
    } catch (e) {
      console.error("Error removing token from localStorage:", e);
    }
  };

  return (
    <div className={cn("mb-6", className)}>
      {hasToken && !showForm ? (
        <div className="bg-green-900/20 border border-green-500/30 rounded-lg p-4 flex justify-between items-center">
          <div className="flex items-center">
            <Check className="h-5 w-5 text-green-400 mr-2" />
            <div>
              <h3 className="font-medium text-green-300 text-sm">
                GitHub Token Active
              </h3>
              <p className="text-green-400/70 text-xs">
                Media uploads will use your GitHub token for storage
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="px-3 py-1 bg-green-900/50 text-green-300 rounded text-xs hover:bg-green-900"
            >
              Change
            </button>
            <button
              type="button"
              onClick={clearToken}
              className="px-3 py-1 bg-red-900/30 text-red-300 rounded text-xs hover:bg-red-900/50"
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <motion.div
          initial={hasToken ? { height: 0, opacity: 0 } : false}
          animate={{ height: "auto", opacity: 1 }}
          className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4 overflow-hidden"
        >
          <h3 className="font-medium text-blue-300 mb-2 flex items-center">
            <KeyRound className="h-4 w-4 mr-2" />
            GitHub Access Token
          </h3>
          <p className="text-blue-200 text-sm mb-3">
            Provide a GitHub token to enable direct uploads to your repository
          </p>

          {/* Instructions */}
          <div className="bg-gray-900/50 rounded p-3 mb-3 text-xs text-gray-300">
            <p className="mb-1 font-medium text-blue-300">
              How to create a token:
            </p>
            <ol className="list-decimal list-inside space-y-1 text-gray-300">
              <li>
                Go to{" "}
                <a
                  href="https://github.com/settings/tokens"
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-400 hover:underline"
                >
                  GitHub Settings &gt; Developer settings &gt; Personal access
                  tokens
                </a>
              </li>
              <li>Click "Generate new token"</li>
              <li>
                Select at least{" "}
                <span className="text-green-400">contents:write</span>{" "}
                permission
              </li>
              <li>Create token and copy it here</li>
            </ol>
          </div>

          <div className="flex gap-2">
            <input
              type="password"
              placeholder="ghp_..."
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500/50 focus:border-blue-500/50 focus:outline-none transition-colors"
            />
            <button
              type="button"
              onClick={saveToken}
              className="bg-blue-600 hover:bg-blue-500 text-white rounded-lg px-3 py-2 text-sm"
            >
              <Save className="h-4 w-4" />
            </button>
          </div>

          {message && (
            <div
              className={cn(
                "mt-3 p-2 rounded-md text-xs flex items-start gap-2",
                message.type === "success" && "bg-green-900/30 text-green-300",
                message.type === "error" && "bg-red-900/30 text-red-300",
                message.type === "info" && "bg-blue-900/30 text-blue-300"
              )}
            >
              {message.type === "success" && (
                <Check className="h-4 w-4 mt-0.5 flex-shrink-0" />
              )}
              {message.type === "error" && (
                <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              )}
              {message.type === "info" && (
                <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              )}
              <span>{message.text}</span>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
