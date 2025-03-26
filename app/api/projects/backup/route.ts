import { NextResponse } from "next/server";

// Specify Edge Runtime
export const runtime = 'edge';

export async function POST(request: Request) {
  // In Edge runtime, we can't directly use fs for backups
  return NextResponse.json(
    { 
      error: "Database backups are not supported in edge runtime. This operation requires Node.js filesystem access.",
      isEdgeRuntime: true 
    },
    { status: 400 }
  );
}

export async function GET() {
  // Similar limitation for listing backups
  return NextResponse.json({ 
    backups: [],
    message: "Backup listing is not supported in edge runtime environments.",
    isEdgeRuntime: true
  });
}
