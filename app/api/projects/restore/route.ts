import { NextRequest, NextResponse } from "next/server";
import * as fs from "fs";
import * as path from "path";
import { AUTH_CREDENTIALS } from "@/lib/constants";

// Basic authentication credentials
const ADMIN_USERNAME = AUTH_CREDENTIALS.username;
const ADMIN_PASSWORD = AUTH_CREDENTIALS.password;

// Helper function to validate authentication
const validateAuth = (request: NextRequest) => {
  const authHeader = request.headers.get("authorization");
  if (!authHeader) {
    return false;
  }

  const encodedCredentials = authHeader.split(" ")[1];
  const decodedCredentials = Buffer.from(encodedCredentials, "base64").toString("utf-8");
  const [username, password] = decodedCredentials.split(":");

  return username === ADMIN_USERNAME && password === ADMIN_PASSWORD;
};

export async function POST(request: NextRequest) {
  // Basic auth check
  if (!validateAuth(request)) {
    return new NextResponse(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const projectsFilePath = path.join(process.cwd(), "data", "projects.ts");
    const projectsDir = path.dirname(projectsFilePath);
    
    // Get list of backup files
    const files = fs.readdirSync(projectsDir);
    const backups = files.filter(f => f.startsWith('projects.ts.') && f.endsWith('.bak'))
      .sort().reverse(); // Sort newest first
    
    if (backups.length === 0) {
      return new NextResponse(JSON.stringify({ error: "No backup files found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }
    
    // Use the latest backup by default, or specific one if provided
    const { backupFile } = await request.json();
    const backupToRestore = backupFile || backups[0];
    
    if (!backups.includes(backupToRestore)) {
      return new NextResponse(JSON.stringify({ 
        error: "Specified backup file not found",
        availableBackups: backups
      }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }
    
    const backupPath = path.join(projectsDir, backupToRestore);
    
    // Create a backup of the current file before restoring
    if (fs.existsSync(projectsFilePath)) {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const currentBackupPath = `${projectsFilePath}.pre-restore.${timestamp}.bak`;
      fs.copyFileSync(projectsFilePath, currentBackupPath);
    }
    
    // Restore the backup
    fs.copyFileSync(backupPath, projectsFilePath);
    
    return new NextResponse(JSON.stringify({ 
      success: true, 
      message: `Restored from backup: ${backupToRestore}`,
      restoredFile: backupToRestore
    }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
    
  } catch (error) {
    console.error("Error restoring from backup:", error);
    return new NextResponse(JSON.stringify({ 
      error: "Failed to restore from backup", 
      details: error instanceof Error ? error.message : String(error)
    }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

// This endpoint also provides a GET method to list available backups
export async function GET(request: NextRequest) {
  // Basic auth check
  if (!validateAuth(request)) {
    return new NextResponse(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const projectsFilePath = path.join(process.cwd(), "data", "projects.ts");
    const projectsDir = path.dirname(projectsFilePath);
    
    // Get list of backup files
    const files = fs.readdirSync(projectsDir);
    const backups = files.filter(f => f.startsWith('projects.ts.') && f.endsWith('.bak'))
      .sort().reverse(); // Sort newest first
    
    return new NextResponse(JSON.stringify({ 
      backups,
      count: backups.length
    }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
    
  } catch (error) {
    console.error("Error listing backups:", error);
    return new NextResponse(JSON.stringify({ 
      error: "Failed to list backups", 
      details: error instanceof Error ? error.message : String(error)
    }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
