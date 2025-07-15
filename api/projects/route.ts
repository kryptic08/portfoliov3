import { NextRequest, NextResponse } from "next/server";
import { addProject, getProjects, updateProject, deleteProject } from "@/data/projects";
import { AUTH_CREDENTIALS } from "@/lib/constants";

export const runtime = 'edge';

/**
 * Basic authentication middleware
 */
function validateAuth(request: NextRequest): boolean {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader) return false;

  const base64Credentials = authHeader.split(" ")[1];
  if (!base64Credentials) return false;

  const credentials = atob(base64Credentials);
  const [username, password] = credentials.split(":");

  return (
    username === AUTH_CREDENTIALS.username &&
    password === AUTH_CREDENTIALS.password
  );
}

/**
 * GET handler for projects
 */
export async function GET(request: NextRequest) {
  try {
    const projects = await getProjects();
    return NextResponse.json(projects);
  } catch (error) {
    console.error("Error fetching projects:", error);
    return NextResponse.json(
      { error: "Failed to fetch projects" },
      { status: 500 }
    );
  }
}

/**
 * POST handler for creating a new project
 */
export async function POST(request: NextRequest) {
  // First validate authentication
  if (!validateAuth(request)) {
    return NextResponse.json(
      { error: "Unauthorized access" },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    
    // Ensure required fields
    if (!body.title || !body.description) {
      return NextResponse.json(
        { error: "Title and description are required" },
        { status: 400 }
      );
    }
    
    // Process GitHub metadata if it's from a GitHub upload
    if (body.source === "uploaded_to_github" && (!body.media_repo_owner || !body.media_repo_name)) {
      // Try to extract GitHub repo info from the image/video URL
      const mediaUrl = body.image || body.video;
      if (mediaUrl && mediaUrl.includes('githubusercontent.com')) {
        const urlParts = mediaUrl.split('/');
        // Format: https://raw.githubusercontent.com/OWNER/REPO/BRANCH/path/to/file
        if (urlParts.length >= 7) {
          body.media_repo_owner = urlParts[3];
          body.media_repo_name = urlParts[4];
          body.media_repo_branch = urlParts[5];
          console.log(`Extracted GitHub repo details from URL: ${body.media_repo_owner}/${body.media_repo_name}`);
        }
      }
    }

    const project = await addProject(body);

    if (!project) {
      return NextResponse.json(
        { error: "Failed to add project" },
        { status: 500 }
      );
    }

    return NextResponse.json(project);
  } catch (error) {
    console.error("Error adding project:", error);
    return NextResponse.json(
      { 
        error: "Failed to add project",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

/**
 * PUT handler to update an existing project
 */
export async function PUT(request: NextRequest) {
  // First validate authentication
  if (!validateAuth(request)) {
    return NextResponse.json(
      { error: "Unauthorized access" },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    
    if (!body.id) {
      return NextResponse.json(
        { error: "Project ID is required" },
        { status: 400 }
      );
    }
    
    // Process GitHub media if needed
    if ((body.image && body.image.includes('githubusercontent.com')) || 
        (body.video && body.video.includes('githubusercontent.com'))) {
      const mediaUrl = body.image || body.video;
      const urlParts = mediaUrl.split('/');
      if (urlParts.length >= 7) {
        body.media_repo_owner = urlParts[3];
        body.media_repo_name = urlParts[4];
        body.media_repo_branch = urlParts[5];
      }
    }

    const success = await updateProject(body.id, body);

    if (!success) {
      return NextResponse.json(
        { error: "Failed to update project" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating project:", error);
    return NextResponse.json(
      { error: "Failed to update project" },
      { status: 500 }
    );
  }
}

/**
 * DELETE handler for removing a project
 */
export async function DELETE(request: NextRequest) {
  // First validate authentication
  if (!validateAuth(request)) {
    return NextResponse.json(
      { error: "Unauthorized access" },
      { status: 401 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Project ID is required" },
        { status: 400 }
      );
    }

    const success = await deleteProject(parseInt(id));

    if (!success) {
      return NextResponse.json(
        { error: "Failed to delete project" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting project:", error);
    return NextResponse.json(
      { error: "Failed to delete project" },
      { status: 500 }
    );
  }
}
