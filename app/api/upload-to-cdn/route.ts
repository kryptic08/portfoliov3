import { NextRequest, NextResponse } from "next/server";
import * as crypto from "crypto";
import * as path from "path";
import { AUTH_CREDENTIALS } from "@/lib/constants";

// Basic authentication credentials
const ADMIN_USERNAME = AUTH_CREDENTIALS.username;
const ADMIN_PASSWORD = AUTH_CREDENTIALS.password;

// GitHub repository information
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || "your-github-token"; // Set this in your .env file
const GITHUB_REPO_OWNER = "kryptic08";
const GITHUB_REPO_NAME = "videoreposite";
const GITHUB_REPO_BRANCH = "main";

export async function POST(request: NextRequest) {
  // Basic auth check
  const authHeader = request.headers.get("authorization");
  if (!authHeader) {
    return new NextResponse(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encodedCredentials = authHeader.split(" ")[1];
  const decodedCredentials = Buffer.from(encodedCredentials, "base64").toString("utf-8");
  const [username, password] = decodedCredentials.split(":");

  if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
    return new NextResponse(JSON.stringify({ error: "Invalid credentials" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;
    
    if (!file) {
      return new NextResponse(JSON.stringify({ error: "No file provided" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Generate a unique filename
    const fileExtension = path.extname(file.name);
    const randomId = crypto.randomBytes(8).toString("hex");
    const safeFileName = `${Date.now()}-${randomId}${fileExtension}`;
    
    // Get file content as base64
    const arrayBuffer = await file.arrayBuffer();
    const fileBuffer = Buffer.from(arrayBuffer);
    const base64Content = fileBuffer.toString('base64');
    
    // Upload file to GitHub repository
    const response = await fetch(`https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents/${safeFileName}`, {
      method: 'PUT',
      headers: {
        'Authorization': `token ${GITHUB_TOKEN}`,
        'Content-Type': 'application/json',
        'Accept': 'application/vnd.github.v3+json'
      },
      body: JSON.stringify({
        message: `Upload ${safeFileName} via portfolio admin`,
        content: base64Content,
        branch: GITHUB_REPO_BRANCH
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("GitHub API error:", errorData);
      throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    // Get the raw URL for the file
    // GitHub raw content URL format: https://raw.githubusercontent.com/{owner}/{repo}/{branch}/{path}
    const rawGitHubUrl = `https://raw.githubusercontent.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/${GITHUB_REPO_BRANCH}/${safeFileName}`;
    
    // For video.kirbycope.com, we'll assume you have set up CNAME DNS records to point to your GitHub Pages site
    // or you're using a custom domain for your GitHub repository
    const cdnUrl = `https://video.kirbycope.com/${safeFileName}`;
    
    return new NextResponse(JSON.stringify({ 
      success: true, 
      url: cdnUrl, // You can use cdnUrl or rawGitHubUrl depending on your setup
      githubUrl: rawGitHubUrl,
      message: "File uploaded successfully to GitHub repository"
    }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
    
  } catch (error) {
    console.error("Error uploading file to GitHub:", error);
    return new NextResponse(JSON.stringify({ 
      error: "Failed to upload file to GitHub repository",
      details: error instanceof Error ? error.message : String(error) 
    }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
