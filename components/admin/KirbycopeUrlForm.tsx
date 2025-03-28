"use client";

import { useState } from "react";

interface KirbycopeUrlFormProps {
  onUrlGenerated: (url: string) => void;
  mediaType?: "image" | "video";
}

export default function KirbycopeUrlForm({
  onUrlGenerated,
  mediaType = "video",
}: KirbycopeUrlFormProps) {
  const [filename, setFilename] = useState("");

  // Examples based on media type
  const examples =
    mediaType === "video"
      ? ["video1.mp4", "project-demo.webm"]
      : ["screenshot.jpg", "diagram.png"];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!filename) return;

    // Generate the full URL
    const fullUrl = `https://video.kirbycope.com/${filename.trim()}`;
    onUrlGenerated(fullUrl);
  };

  return (
    <div className="bg-amber-900/20 border border-amber-500/30 rounded-lg p-3 mt-3">
      <h4 className="text-sm font-medium text-amber-300 mb-2 flex items-center">
        <span className="mr-2">{mediaType === "video" ? "📺" : "🖼️"}</span>
        Quick Kirbycope URL
      </h4>

      <form onSubmit={handleSubmit} className="flex gap-1">
        <div className="bg-gray-800 text-gray-400 px-3 py-2 text-xs rounded-l-md border-y border-l border-gray-700 hidden sm:block">
          https://video.kirbycope.com/
        </div>
        <input
          type="text"
          value={filename}
          onChange={(e) => setFilename(e.target.value)}
          placeholder={examples[0]}
          className="flex-1 bg-gray-900 border border-gray-700 rounded-md sm:rounded-l-none px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500/50 focus:border-amber-500/50"
        />
        <button
          type="submit"
          className="bg-amber-800 hover:bg-amber-700 text-amber-200 px-3 py-2 rounded-md text-sm transition-colors"
        >
          Use
        </button>
      </form>

      <div className="mt-2 text-xs">
        <p className="text-amber-200/70">
          Enter just the filename to quickly use content from
          video.kirbycope.com
        </p>
        <div className="flex flex-wrap gap-2 mt-1">
          {examples.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                setFilename(example);
                onUrlGenerated(`https://video.kirbycope.com/${example}`);
              }}
              className="px-2 py-1 bg-amber-900/40 text-amber-300 rounded-md hover:bg-amber-800/60 transition-colors text-[10px]"
            >
              {example}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
