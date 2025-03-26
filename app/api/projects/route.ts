import { NextRequest, NextResponse } from "next/server";
import { projects } from "@/data/projects";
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

// Specify Edge Runtime
export const runtime = 'edge';

// Handle GET requests to fetch projects
export async function GET() {
  // Return the projects directly from the data module
  return NextResponse.json({ projects });
}

// Handle DELETE requests to remove a project
export async function DELETE(request: NextRequest) {
  // Basic auth check
  if (!validateAuth(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // In Edge runtime, we can't directly use fs, so we need to return an appropriate response
  return NextResponse.json(
    { 
      error: "This operation cannot be performed in Edge runtime. Please use a Node.js environment for deletion operations.",
      isEdgeRuntime: true 
    },
    { status: 400 }
  );
}

export async function POST(request: NextRequest) {
  // Basic auth check
  if (!validateAuth(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // In Edge runtime, we can't directly modify the filesystem
  return NextResponse.json(
    { 
      error: "Adding projects is not supported in edge runtime. Please use a Node.js environment for this operation.",
      isEdgeRuntime: true 
    },
    { status: 400 }
  );
}
