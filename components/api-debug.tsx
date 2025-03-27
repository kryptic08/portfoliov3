"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface ApiDebugProps {
  endpoint: string;
  className?: string;
}

export default function ApiDebug({ endpoint, className }: ApiDebugProps) {
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const testApi = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch(endpoint);

      // Log headers for debugging
      const headers: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        headers[key] = value;
      });
      console.log("Response headers:", headers);

      // Check if JSON response
      const contentType = response.headers.get("content-type");

      if (contentType && contentType.includes("application/json")) {
        try {
          const data = await response.json();
          setResult(JSON.stringify(data, null, 2));
        } catch (e) {
          setError(
            `Failed to parse JSON response: ${
              e instanceof Error ? e.message : String(e)
            }`
          );
          // Try to get text instead
          const text = await response.text();
          setResult(
            text.substring(0, 1000) +
              (text.length > 1000 ? "...(truncated)" : "")
          );
        }
      } else {
        const text = await response.text();
        setResult(
          text.substring(0, 1000) + (text.length > 1000 ? "...(truncated)" : "")
        );
      }
    } catch (e) {
      setError(
        `API test failed: ${e instanceof Error ? e.message : String(e)}`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={cn(
        "p-4 bg-gray-900 rounded-lg border border-gray-800",
        className
      )}
    >
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-sm font-medium text-gray-300">
          API Endpoint Tester
        </h3>
        <div className="flex gap-2">
          <button
            onClick={testApi}
            disabled={loading}
            className="px-3 py-1 text-xs bg-blue-600 hover:bg-blue-500 rounded text-white disabled:opacity-50"
          >
            {loading ? "Testing..." : "Test API"}
          </button>
          <span className="text-xs text-gray-400 font-mono">{endpoint}</span>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded bg-red-900/30 border border-red-700/30 text-red-300 text-xs mb-3">
          {error}
        </div>
      )}

      {result && (
        <div className="relative">
          <pre className="bg-gray-950 p-3 rounded border border-gray-800 text-gray-300 text-xs overflow-auto max-h-[300px]">
            {result}
          </pre>
          <button
            onClick={() => {
              navigator.clipboard.writeText(result);
            }}
            className="absolute top-2 right-2 text-xs bg-gray-800 px-2 py-1 rounded text-gray-300 hover:bg-gray-700"
          >
            Copy
          </button>
        </div>
      )}
    </div>
  );
}
