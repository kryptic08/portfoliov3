import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { checkAuth } from "@/lib/auth";

const BACKUP_DIR = path.join(process.cwd(), "data", "backups");
const PROJECTS_PATH = path.join(process.cwd(), "data", "projects.ts");

export const runtime = 'edge';

export async function POST(request: Request) {
  // In Edge runtime, restoring from backups can't use the filesystem
  return NextResponse.json(
    { 
      error: "Restore operations are not supported in edge runtime. This operation requires Node.js filesystem access.",
      isEdgeRuntime: true 
    },
    { status: 400 }
  );
}
