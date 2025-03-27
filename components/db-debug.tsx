"use client";
import { useState, useEffect } from "react";
import { debugProjectsAccess, testDatabaseConnection } from "@/data/projects";

export default function DatabaseDebug() {
  const [debugInfo, setDebugInfo] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runDiagnostics = async () => {
    setLoading(true);
    setError(null);
    try {
      const connectionTest = await testDatabaseConnection();
      const accessTest = await debugProjectsAccess();

      setDebugInfo({
        connectionTest,
        accessTest,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 bg-gray-900 border border-gray-800 rounded-lg text-sm mb-6">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-white font-medium">
          Database Connection Diagnostics
        </h3>
        <button
          onClick={runDiagnostics}
          className="px-3 py-1 bg-blue-600 rounded-md text-white text-xs hover:bg-blue-500"
          disabled={loading}
        >
          {loading ? "Running..." : "Run Diagnostics"}
        </button>
      </div>

      {error && (
        <div className="p-2 bg-red-900/30 border border-red-800 rounded-md text-red-200 mb-3">
          {error}
        </div>
      )}

      {debugInfo && (
        <div className="space-y-2 text-gray-300">
          <div className="flex justify-between">
            <span>Connection:</span>
            <span
              className={
                debugInfo.connectionTest ? "text-green-400" : "text-red-400"
              }
            >
              {debugInfo.connectionTest ? "✓ Connected" : "✗ Failed"}
            </span>
          </div>

          <div className="flex justify-between">
            <span>Projects Access:</span>
            <span
              className={
                debugInfo.accessTest.status === "success"
                  ? "text-green-400"
                  : debugInfo.accessTest.status === "partial"
                  ? "text-yellow-400"
                  : "text-red-400"
              }
            >
              {debugInfo.accessTest.status}
            </span>
          </div>

          {debugInfo.accessTest.count !== undefined && (
            <div className="flex justify-between">
              <span>Projects Count:</span>
              <span>{debugInfo.accessTest.count}</span>
            </div>
          )}

          <div className="mt-2 pt-2 border-t border-gray-800">
            <details>
              <summary className="cursor-pointer text-gray-400 hover:text-gray-300">
                Show Raw Debug Data
              </summary>
              <pre className="mt-2 p-2 bg-gray-950 rounded overflow-auto text-xs">
                {JSON.stringify(debugInfo, null, 2)}
              </pre>
            </details>
          </div>
        </div>
      )}
    </div>
  );
}
