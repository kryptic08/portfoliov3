import { NextRequest, NextResponse } from "next/server";
import { 
  getProjects, 
  getFeaturedProjects,
  // other functions as needed 
} from "@/data/projects";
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
export async function GET(request: Request) {
  try {
    // Get the actual projects data from the database
    const projectsData = await getProjects();
    
    return NextResponse.json({ 
      success: true, 
      projects: projectsData 
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Failed to fetch projects" },
      { status: 500 }
    );
  }
}

// Handle DELETE requests to remove a project
export async function DELETE(request: NextRequest) {
  // Basic auth check
  if (!validateAuth(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Extract the project title from the request query
    const { searchParams } = new URL(request.url);
    const title = searchParams.get('title');
    
    if (!title) {
      return NextResponse.json({ error: "Project title is required" }, { status: 400 });
    }

    // In Edge runtime, inform client to use client-side storage
    return NextResponse.json({
      success: true,
      message: "Delete operation successful in client-side mode",
      title: title,
      isEdgeRuntime: true,
      action: "delete"
    });
  } catch (error) {
    console.error("Error in DELETE:", error);
    return NextResponse.json({ 
      error: "Error processing delete request", 
      isEdgeRuntime: true
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  // Basic auth check
  if (!validateAuth(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Extract the project data from the request body
    const projectData = await request.json();
    
    if (!projectData.title || !projectData.description) {
      return NextResponse.json({ error: "Project title and description are required" }, { status: 400 });
    }

    // In Edge runtime, return success and let client handle storage
    return NextResponse.json({
      success: true,
      message: "Project added successfully in client-side mode",
      project: projectData,
      isEdgeRuntime: true,
      action: "add"
    });
  } catch (error) {
    console.error("Error in POST:", error);
    return NextResponse.json({ 
      error: "Error processing add request", 
      isEdgeRuntime: true 
    }, { status: 500 });
  }
}
