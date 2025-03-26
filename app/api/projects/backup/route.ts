import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const BACKUP_DIR = path.join(process.cwd(), "data", "backups");
const MAX_BACKUPS = 3; // Keep only 3 most recent backups

export async function POST(request: Request) {
  try {
    // Ensure backup directory exists
    if (!fs.existsSync(BACKUP_DIR)) {
      fs.mkdirSync(BACKUP_DIR, { recursive: true });
    }

    // Get current projects data
    const projectsPath = path.join(process.cwd(), "data", "projects.ts");
    const projectsData = fs.readFileSync(projectsPath, "utf-8");

    // Create backup with timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const backupPath = path.join(BACKUP_DIR, `projects-${timestamp}.ts`);
    fs.writeFileSync(backupPath, projectsData);

    // Clean up old backups
    const backups = fs.readdirSync(BACKUP_DIR)
      .filter(file => file.startsWith("projects-"))
      .sort()
      .reverse();

    // Remove excess backups
    if (backups.length > MAX_BACKUPS) {
      backups.slice(MAX_BACKUPS).forEach(backup => {
        fs.unlinkSync(path.join(BACKUP_DIR, backup));
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Backup error:", error);
    return NextResponse.json(
      { error: "Failed to create backup" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    if (!fs.existsSync(BACKUP_DIR)) {
      return NextResponse.json({ backups: [] });
    }

    const backups = fs.readdirSync(BACKUP_DIR)
      .filter(file => file.startsWith("projects-"))
      .sort()
      .reverse();

    return NextResponse.json({ backups });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to list backups" },
      { status: 500 }
    );
  }
}
