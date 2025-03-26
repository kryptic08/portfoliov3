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

export async function PUT(request: NextRequest) {
  // Basic auth check
  if (!validateAuth(request)) {
    return new NextResponse(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const { originalTitle, updatedProject } = await request.json();
    
    if (!originalTitle || !updatedProject) {
      return new NextResponse(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Validate required fields
    if (!updatedProject.title || !updatedProject.description) {
      return new NextResponse(JSON.stringify({ error: "Title and description are required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Validate image URL if provided
    if (updatedProject.image && typeof updatedProject.image === 'string') {
      const validImageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.avif'];
      const isValidImageUrl = validImageExtensions.some(ext => 
        updatedProject.image!.toLowerCase().endsWith(ext)
      ) || updatedProject.image.includes('data:image/') || updatedProject.image.includes('video.kirbycope.com');
      
      if (!isValidImageUrl) {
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
    
    // Always make a backup before any modifications
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = `${projectsFilePath}.${timestamp}.bak`;
    fs.copyFileSync(projectsFilePath, backupPath);
    
    const fileContents = fs.readFileSync(projectsFilePath, "utf8");
    
    // Try a safer approach - parse the file as JavaScript object
    // Let's reconstruct the projects array by parsing all projects first
    const projectsArrayMatch = fileContents.match(/export const projects: Project\[] = \[([\s\S]*)\];/);
    
    if (!projectsArrayMatch) {
      throw new Error("Could not parse projects array in the file");
    }
    
    // Split the projects by finding all project objects
    const projectsString = projectsArrayMatch[1];
    
    // Split by project objects - look for objects that start with a newline followed by spaces and {
    // This is much safer than using regex to find a specific project by title
    const projectRegex = /\n\s+\{[\s\S]*?\},?/g;
    const projectMatches = projectsString.match(projectRegex) || [];
    
    // We could end up with empty strings or undefined matches, filter them out
    const projectObjects = projectMatches.filter(Boolean);
    
    if (projectObjects.length === 0) {
      throw new Error("No project objects found in file");
    }
    
    // Find the project to update by title
    const escapedTitle = originalTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const titlePattern = new RegExp(`title:\\s*"${escapedTitle}"`, 'i');
    
    // Find the index of the project to update
    const projectIndex = projectObjects.findIndex(proj => titlePattern.test(proj));
    
    if (projectIndex === -1) {
      console.error("Project with title not found:", originalTitle);
      console.log("Available projects:", projectObjects.map(p => {
        const titleMatch = p.match(/title:\s*"([^"]+)"/);
        return titleMatch ? titleMatch[1] : 'unknown';
      }));
      
      return new NextResponse(JSON.stringify({ 
        error: "Project not found",
        availableTitles: projectObjects.map(p => {
          const titleMatch = p.match(/title:\s*"([^"]+)"/);
          return titleMatch ? titleMatch[1] : 'unknown';
        })
      }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }
    
    // Create the updated project string
    const updatedProjectString = `
  {
    title: "${updatedProject.title.replace(/"/g, '\\"')}",
    description: "${updatedProject.description.replace(/"/g, '\\"')}",
    ${updatedProject.image ? `image: "${updatedProject.image}",` : ''}
    ${updatedProject.video ? `video: "${updatedProject.video}",` : ''}
    technologies: [${updatedProject.technologies?.map(t => `"${t.replace(/"/g, '\\"')}"`).join(", ")}], 
    ${updatedProject.github ? `github: "${updatedProject.github}",` : ''}
    ${updatedProject.liveDemo ? `liveDemo: "${updatedProject.liveDemo}",` : ''}
    ${updatedProject.featured ? 'featured: true,' : ''}
    ${updatedProject.tags && updatedProject.tags.length > 0 ? `tags: [${updatedProject.tags.map(tag => `"${tag}"`).join(", ")}],` : ''}
  },`;
    
    // Replace the project at the found index
    projectObjects[projectIndex] = updatedProjectString;
    
    // Reconstruct the projects array
    const updatedProjectsString = projectObjects.join('');
    
    // Replace the projects array in the file
    const updatedFileContents = fileContents.replace(
      /export const projects: Project\[] = \[([\s\S]*)\];/,
      `export const projects: Project[] = [${updatedProjectsString}];`
    );
    
    // Write the updated content back to the file
    fs.writeFileSync(projectsFilePath, updatedFileContents);
    
    // Return success response
    return new NextResponse(JSON.stringify({ 
      success: true, 
      message: "Project updated successfully",
      updatedProject: { 
        ...updatedProject,
        technologies: Array.isArray(updatedProject.technologies) 
          ? updatedProject.technologies 
          : updatedProject.technologies?.split(',').map(t => t.trim()) || [],
      }
    }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
    
  } catch (error) {
    console.error("Error updating project:", error);
    return new NextResponse(JSON.stringify({ 
      error: "Failed to update project", 
      details: error instanceof Error ? error.message : String(error)
    }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
