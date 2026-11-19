"use client";
import { useState, useEffect } from "react";
import { getPendingSyncProjects, markProjectSynced } from "@/lib/clientStorage";
import { addProject, updateProject } from "@/data/projects";
import { RefreshCw, Check, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface SyncProjectsButtonProps {
  className?: string;
}

export default function SyncProjectsButton({
  className,
}: SyncProjectsButtonProps) {
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [syncResult, setSyncResult] = useState<{
    success: number;
    failed: number;
  } | null>(null);

  // Check for pending projects on load and when window gains focus
  useEffect(() => {
    checkPendingProjects();

    // Set up event listeners for focus and online events
    window.addEventListener("focus", checkPendingProjects);
    window.addEventListener("online", checkPendingProjects);

    return () => {
      window.removeEventListener("focus", checkPendingProjects);
      window.removeEventListener("online", checkPendingProjects);
    };
  }, []);

  function checkPendingProjects() {
    try {
      const pendingProjects = getPendingSyncProjects();
      setPendingCount(pendingProjects.length);
    } catch (error) {
      console.error("Error checking pending projects:", error);
    }
  }

  async function syncProjects() {
    if (!navigator.onLine) {
      alert(
        "You are currently offline. Please connect to the internet to sync projects."
      );
      return;
    }

    setIsSyncing(true);
    setSyncResult(null);

    try {
      const pendingProjects = getPendingSyncProjects();
      let successCount = 0;
      let failedCount = 0;

      for (const project of pendingProjects) {
        try {
          // Remove the pendingSync flag before sending to the server
          const { pendingSync, ...cleanProject } = project as any;

          if (project.id) {
            // Update existing project
            const success = await updateProject(project.id, cleanProject);
            if (success) {
              markProjectSynced(project.id);
              successCount++;
            } else {
              failedCount++;
            }
          } else {
            // Add as new project
            const newProject = await addProject(cleanProject);
            if (newProject) {
              markProjectSynced(project.title);
              successCount++;
            } else {
              failedCount++;
            }
          }
        } catch (error) {
          console.error(`Failed to sync project ${project.title}:`, error);
          failedCount++;
        }
      }

      setSyncResult({ success: successCount, failed: failedCount });
      setLastSyncTime(new Date().toLocaleTimeString());
      checkPendingProjects(); // Refresh the count
    } catch (error) {
      console.error("Error syncing projects:", error);
    } finally {
      setIsSyncing(false);
    }
  }

  if (pendingCount === 0 && !syncResult) {
    return null; // Don't show the button if there's nothing to sync
  }

  return (
    <div
      className={cn(
        "fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2",
        className
      )}
    >
      {syncResult && (
        <div
          className={cn(
            "px-4 py-2 rounded-lg text-sm animate-in fade-in slide-in-from-bottom-2",
            syncResult.failed === 0
              ? "bg-[#061D33] text-white border border-white/15"
              : "bg-[#C1121F] text-white border border-white/15"
          )}
        >
          {syncResult.failed === 0 ? (
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4" />
              <span>Synced {syncResult.success} projects</span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              <span>
                Synced {syncResult.success}, failed {syncResult.failed}
              </span>
            </div>
          )}
        </div>
      )}

      <button
        onClick={syncProjects}
        disabled={isSyncing}
        className={cn(
          "px-4 py-2 flex items-center gap-2 rounded-[8px] shadow-sm text-xs font-inter-tight font-bold uppercase tracking-[0.1em] text-white cursor-pointer",
          "bg-[#C1121F] hover:bg-[#9E0E19] dark:hover:bg-[#D61A28] transition-colors",
          isSyncing ? "opacity-70 cursor-not-allowed" : ""
        )}
      >
        <RefreshCw className={cn("h-4 w-4", isSyncing && "animate-spin")} />
        <span>
          {isSyncing
            ? "Syncing..."
            : `Sync ${pendingCount} project${pendingCount !== 1 ? "s" : ""}`}
        </span>
      </button>

      {lastSyncTime && !isSyncing && (
        <div className="text-xs text-gray-400">Last sync: {lastSyncTime}</div>
      )}
    </div>
  );
}
