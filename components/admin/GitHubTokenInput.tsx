"use client";
import { useState, useEffect } from "react";
import { X, Check, AlertCircle, EyeOff, Eye } from "lucide-react";

interface GitHubTokenInputProps {
  onTokenSaved: (token: string) => void;
}

export default function GitHubTokenInput({
  onTokenSaved,
}: GitHubTokenInputProps) {
  const [token, setToken] = useState("");
  const [savedToken, setSavedToken] = useState<string | null>(null);
  const [showToken, setShowToken] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);

  // Check for existing token on mount
  useEffect(() => {
    try {
      const existingToken = sessionStorage.getItem("github_token");
      if (existingToken) {
        setSavedToken(existingToken);
        onTokenSaved(existingToken);
      }
    } catch (error) {
      console.error("Error accessing session storage:", error);
    }
  }, [onTokenSaved]);

  const saveToken = () => {
    if (!token) {
      setMessage({ type: "error", text: "Please enter a GitHub token" });
      return;
    }

    try {
      // Save to session storage (not localStorage for security)
      sessionStorage.setItem("github_token", token);
      setSavedToken(token);
      onTokenSaved(token);
      setMessage({
        type: "success",
        text: "GitHub token saved for this session",
      });

      // Clear message after 3 seconds
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      console.error("Error saving token:", error);
      setMessage({ type: "error", text: "Failed to save token" });
    }
  };

  const clearToken = () => {
    try {
      sessionStorage.removeItem("github_token");
      setSavedToken(null);
      setToken("");
      setMessage({ type: "info", text: "GitHub token cleared" });

      // Clear message after 3 seconds
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      console.error("Error clearing token:", error);
    }
  };

  return (
    <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-5 mb-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-md font-medium text-white">GitHub Token</h3>
        {savedToken && (
          <span className="flex items-center text-xs text-green-400">
            <Check className="w-3 h-3 mr-1" /> Token active
          </span>
        )}
      </div>

      <div className="mb-4">
        <p className="text-xs text-gray-400 mb-3">
          A GitHub token is required to upload files directly to your
          repository. The token will only be stored in your browser's session
          storage and will be cleared when you close the browser.
        </p>

        <div className="flex items-center gap-2 mb-3">
          <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0" />
          <p className="text-xs text-amber-400">
            Create a token with <strong>repo</strong> scope at{" "}
            <a
              href="https://github.com/settings/tokens/new"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-amber-300"
            >
              github.com/settings/tokens
            </a>
          </p>
        </div>
      </div>

      <div className="relative">
        <input
          type={showToken ? "text" : "password"}
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
          className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-colors"
        />
        <button
          type="button"
          onClick={() => setShowToken(!showToken)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
        >
          {showToken ? (
            <EyeOff className="w-4 h-4" />
          ) : (
            <Eye className="w-4 h-4" />
          )}
        </button>
      </div>

      <div className="flex gap-3 mt-3">
        <button
          type="button"
          onClick={saveToken}
          className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded text-xs font-medium transition-colors"
        >
          Save Token
        </button>

        {savedToken && (
          <button
            type="button"
            onClick={clearToken}
            className="bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-1.5 rounded text-xs transition-colors"
          >
            Clear Token
          </button>
        )}
      </div>

      {message && (
        <div
          className={`mt-3 text-xs px-3 py-2 rounded flex items-center ${
            message.type === "success"
              ? "bg-green-900/30 text-green-400 border border-green-800"
              : message.type === "error"
              ? "bg-red-900/30 text-red-400 border border-red-800"
              : "bg-blue-900/30 text-blue-400 border border-blue-800"
          }`}
        >
          {message.type === "success" ? (
            <Check className="w-3 h-3 mr-1.5" />
          ) : message.type === "error" ? (
            <X className="w-3 h-3 mr-1.5" />
          ) : (
            <AlertCircle className="w-3 h-3 mr-1.5" />
          )}
          {message.text}
        </div>
      )}
    </div>
  );
}
