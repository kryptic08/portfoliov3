import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { checkAuth } from "@/lib/auth";

const BACKUP_DIR = path.join(process.cwd(), "data", "backups");
const PROJECTS_PATH = path.join(process.cwd(), "data", "projects.ts");

export async function POST(request: Request) {
  // Authenticate request
  const authResult = await checkAuth(request);
  if (!authResult.success) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  try {
    // Ensure backup directory exists
    if (!fs.existsSync(BACKUP_DIR)) {
      return NextResponse.json(
        { error: "No backups found" },
        { status: 404 }
      );
    }

    // Get the latest backup
    const backups = fs.readdirSync(BACKUP_DIR)
      .filter(file => file.startsWith("projects-"))
      .sort()
      .reverse();

    if (backups.length === 0) {
      return NextResponse.json(
        { error: "No backups found" },
        { status: 404 }
      );
    }

    // Get latest backup
    const latestBackup = path.join(BACKUP_DIR, backups[0]);
    const backupData = fs.readFileSync(latestBackup, "utf-8");

    // Create a backup of current data before restoring
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const preRestoreBackup = path.join(BACKUP_DIR, `pre-restore-${timestamp}.ts`);
    
    if (fs.existsSync(PROJECTS_PATH)) {
      const currentData = fs.readFileSync(PROJECTS_PATH, "utf-8");
      fs.writeFileSync(preRestoreBackup, currentData);
    }

    // Restore from backup
    fs.writeFileSync(PROJECTS_PATH, backupData);

    return NextResponse.json({
      success: true,
      message: `Restored from backup: ${backups[0]}`
    });
  } catch (error) {
    console.error("Restore error:", error);
    return NextResponse.json(
      { error: "Failed to restore from backup" },
      { status: 500 }
    );
  }
}
