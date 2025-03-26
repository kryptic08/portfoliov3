import { NextRequest, NextResponse } from "next/server";
import * as fs from "fs";
import * as path from "path";
import { Project } from "@/components/projects-grid";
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

// Add this line to specify Edge Runtime
export const runtime = 'edge';

export async function POST(request: NextRequest) {
  // Basic auth check
  if (!validateAuth(request)) {
    return new NextResponse(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const projectData: Project = await request.json();
    
    // Validate required fields
    if (!projectData.title || !projectData.description) {
      return new NextResponse(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Validate image URL if provided - allow common image formats
    if (projectData.image && typeof projectData.image === 'string') {
      const validImageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.avif'];
      const isValidImageUrl = validImageExtensions.some(ext => 
        projectData.image!.toLowerCase().endsWith(ext)
      ) || projectData.image.includes('data:image/');
      
      if (!isValidImageUrl && !projectData.image.includes('video.kirbycope.com')) {
        return new NextResponse(JSON.stringify({ 
          error: "Invalid image URL format. Use a standard image file format (.jpg, .png, etc.)" 
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }
    }

    // Read the existing projects file
    const projectsFilePath = path.join(process.cwd(), "data", "projects.ts");
    const fileContents = fs.readFileSync(projectsFilePath, "utf8");
    
    // Extract the projects array
    const projectsArrayMatch = fileContents.match(/export const projects: Project\[] = \[([\s\S]*)\];/);
    if (!projectsArrayMatch) {
      throw new Error("Could not parse projects file");
    }
    
    const existingProjectsString = projectsArrayMatch[1];
    
    // Create a string representation of the new project
    const newProjectString = `
  {
    title: "${projectData.title.replace(/"/g, '\\"')}",
    description: "${projectData.description.replace(/"/g, '\\"')}",
    ${projectData.image ? `image: "${projectData.image}",` : ''}
    ${projectData.video ? `video: "${projectData.video}",` : ''}
    technologies: [${projectData.technologies?.map(t => `"${t.replace(/"/g, '\\"')}"`).join(", ")}], 
    ${projectData.github ? `github: "${projectData.github}",` : ''}
    ${projectData.liveDemo ? `liveDemo: "${projectData.liveDemo}",` : ''}
    ${projectData.featured ? 'featured: true,' : ''}
    ${projectData.tags && projectData.tags.length > 0 ? `tags: [${projectData.tags.map(tag => `"${tag}"`).join(", ")}],` : ''}
  },`;
    
    // Create the updated projects array
    const updatedProjectsString = existingProjectsString + newProjectString;
    
    // Replace the projects array in the file
    const updatedFileContents = fileContents.replace(
      /export const projects: Project\[] = \[([\s\S]*)\];/,
      `export const projects: Project[] = [${updatedProjectsString}];`
    );
    
    // Write the updated content back to the file
    fs.writeFileSync(projectsFilePath, updatedFileContents);
    
    return new NextResponse(JSON.stringify({ success: true, message: "Project added successfully" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
    
  } catch (error) {
    console.error("Error adding project:", error);
    return new NextResponse(JSON.stringify({ error: "Failed to add project" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

export async function DELETE(request: NextRequest) {
  // Basic auth check
  if (!validateAuth(request)) {
    return new NextResponse(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  // In Edge runtime, we can't directly use fs, so we need to return an appropriate response
  return NextResponse.json(
    { error: "This operation cannot be performed in Edge runtime. Please use a Node.js environment for deletion operations." },
    { status: 400 }
  );
}
