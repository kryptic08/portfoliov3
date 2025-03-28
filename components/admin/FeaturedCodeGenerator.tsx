"use client";

import { useRef, useState } from "react";
import { Project } from "@/components/projects-grid";
import { Copy, Check, X } from "lucide-react";
import { useTheme } from "@/context/ThemeProvider";

interface FeaturedCodeGeneratorProps {
  project: Partial<Project>;
  onClose: () => void;
}

export default function FeaturedCodeGenerator({
  project,
  onClose,
}: FeaturedCodeGeneratorProps) {
  const { theme } = useTheme();
  const [codeCopied, setCodeCopied] = useState(false);
  const codeRef = useRef<HTMLTextAreaElement>(null);

  // Generate formatted code for the featured-projects.ts file
  const generatedCode = `  {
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

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full shadow-xl">
        <div className="p-5 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Featured Project Code for "{project.title}"
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5">
          <p className="mb-4 text-gray-600 dark:text-gray-300">
            Copy this code and add it to the{" "}
            <code className="bg-gray-100 dark:bg-gray-700 px-1 py-0.5 rounded">
              data/featured-projects.ts
            </code>{" "}
            file to include this project in the featured projects list.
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
              <strong>Note:</strong> After adding the code to the file, you need
              to:
            </p>
            <ol className="list-decimal pl-5 mt-2 space-y-1">
              <li>
                Make sure it's inside the <code>featuredProjects</code> array
              </li>
              <li>
                Add a comma after the closing brace if it's not the last item
              </li>
              <li>Save the file and rebuild your project if necessary</li>
            </ol>
          </div>
        </div>

        <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-300 dark:bg-gray-700 text-gray-800 dark:text-white rounded-md hover:bg-gray-400 dark:hover:bg-gray-600 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
