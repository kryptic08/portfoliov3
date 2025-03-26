import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

// Add this line to specify Edge Runtime
export const runtime = 'edge';

const BACKUP_DIR = path.join(process.cwd(), "data", "backups");
const MAX_BACKUPS = 3; // Keep only 3 most recent backups

export async function POST(request: Request) {
  // In Edge runtime, we can't directly use fs for backups
  return NextResponse.json(
    { error: "Database backups are not supported in edge runtime. This operation requires Node.js filesystem access." },
    { status: 400 }
  );
}

export async function GET() {
  // Similar limitation for listing backups
  return NextResponse.json({ 
    backups: [],
    message: "Backup listing is not supported in edge runtime environments."
  });
}
