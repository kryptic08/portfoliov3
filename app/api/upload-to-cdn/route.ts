import { NextRequest, NextResponse } from "next/server";
import { AUTH_CREDENTIALS } from "@/lib/constants";
import { isEdgeRuntime, getEdgeCompatibilityResponse } from '@/lib/edgeCompatUtils';

// Basic authentication credentials
const ADMIN_USERNAME = AUTH_CREDENTIALS.username;
const ADMIN_PASSWORD = AUTH_CREDENTIALS.password;

// GitHub repository information
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || "";
const GITHUB_REPO_OWNER = "kryptic08";
const GITHUB_REPO_NAME = "videoreposite";
const GITHUB_REPO_BRANCH = "main";

// Temporarily disable edge runtime due to UAParser compatibility issues  
// export const runtime = 'edge';

// Helper function to validate authentication
const validateAuth = (request: NextRequest) => {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith('Basic ')) {
    return false;
  }

  try {
    const encodedCredentials = authHeader.split(" ")[1];
    const decodedCredentials = atob(encodedCredentials);
    const [username, password] = decodedCredentials.split(":");
    
    return username === ADMIN_USERNAME && password === ADMIN_PASSWORD;
  } catch (error) {
    console.error("Auth validation error:", error);
    return false;
  }
};

export async function POST(request: NextRequest) {
  // If we're in the Edge Runtime, return an appropriate error since
  // file uploads might not work the same way
  if (isEdgeRuntime()) {
    return NextResponse.json(
      getEdgeCompatibilityResponse('File upload to CDN'),
      { status: 400 }
    );
  }

  // First validate authentication
  if (!validateAuth(request)) {
    return NextResponse.json(
      { error: "Unauthorized access" },
      { status: 401 }
    );
  }

  try {
    // Check if GitHub token is available
    if (!GITHUB_TOKEN) {
      return NextResponse.json(
        { 
          error: "GitHub token not configured",
          isEdgeRuntime: true,
          message: "Please configure GITHUB_TOKEN in environment variables" 
        },
        { status: 500 }
      );
    }

    // Get form data and extract file
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json(
        { error: "No file provided", isEdgeRuntime: true },
        { status: 400 }
      );
    }
    
    // Generate a unique filename
    const timestamp = new Date().getTime();
    const originalName = file.name;
    const safeFileName = originalName.replace(/[^a-zA-Z0-9.-]/g, '_');
    const uniqueFileName = `${timestamp}-${safeFileName}`;
    
    // Read the file as ArrayBuffer
    const fileBuffer = await file.arrayBuffer();
    const fileContent = Buffer.from(fileBuffer).toString('base64');
    
    // Determine content type based on file extension or file.type
    const fileExtension = originalName.split('.').pop()?.toLowerCase() || '';
    const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(fileExtension);
    const isVideo = ['mp4', 'webm', 'mov'].includes(fileExtension);
    
    // Target path in repository
    const filePath = isImage ? `images/${uniqueFileName}` : 
                    isVideo ? `videos/${uniqueFileName}` : 
                    `files/${uniqueFileName}`;
    
    // Create GitHub API request to upload file
    const response = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents/${filePath}`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `token ${GITHUB_TOKEN}`,
          'Content-Type': 'application/json',
          'Accept': 'application/vnd.github.v3+json',
        },
        body: JSON.stringify({
          message: `Upload ${isImage ? 'image' : isVideo ? 'video' : 'file'}: ${uniqueFileName}`,
          content: fileContent,
          branch: GITHUB_REPO_BRANCH
        })
      }
    );
    
    if (!response.ok) {
      const errorData = await response.json();
      console.error("GitHub API error:", errorData);
      return NextResponse.json(
        { 
          error: "Failed to upload to GitHub", 
          details: errorData,
          isEdgeRuntime: true 
        },
        { status: 500 }
      );
    }
    
    const data = await response.json();
    
    // Construct the raw file URL
    // For GitHub, we need to use raw.githubusercontent.com to serve the actual file content
    const rawUrl = `https://raw.githubusercontent.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/${GITHUB_REPO_BRANCH}/${filePath}`;
    
    return NextResponse.json({
      success: true,
      url: rawUrl,
      path: filePath,
      message: "File uploaded successfully to GitHub"
    });
    
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { 
        error: "Error processing file upload request",
        message: error instanceof Error ? error.message : "Unknown error",
        isEdgeRuntime: true 
      },
      { status: 500 }
    );
  }
}
