import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/auth";
// import { createClient } from "@/lib/supabase-server";
import { isEdgeRuntime, getEdgeCompatibilityResponse } from '@/lib/edgeCompatUtils';

// GitHub repository information
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || "";
const GITHUB_REPO_OWNER = "kryptic08";
const GITHUB_REPO_NAME = "videoreposite";
const GITHUB_REPO_BRANCH = "main";

// Enable edge runtime for Cloudflare Pages compatibility
export const runtime = 'edge';

// Helper function to validate Supabase authentication
const validateSupabaseAuth = async (request: NextRequest) => {
  try {
    const authHeader = request.headers.get("authorization");

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return { isValid: false, error: "Missing or invalid authorization header" };
    }

    const token = authHeader.split(" ")[1];

  // Use dynamic env lookup so values are not inlined into bundles
  const _proc: any = (globalThis as any).process ?? (typeof process !== 'undefined' ? process : undefined);
  const supabaseUrl = (_proc && _proc.env ? _proc.env['NEXT_PUBLIC_SUPABASE_URL'] : undefined) ?? undefined;
  const supabaseServiceKey = (_proc && _proc.env ? _proc.env['SUPABASE_SERVICE_ROLE_KEY'] : undefined) ?? undefined;

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('Missing Supabase environment variables');
      return { isValid: false, error: "Server configuration error" };
    }

    // Create a server client with service role key
    const { createClient } = await import('@supabase/supabase-js');
    const supabaseServer = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });

    // Verify the token with Supabase server client
    const { data: { user }, error } = await supabaseServer.auth.getUser(token);

    if (error || !user) {
      return { isValid: false, error: "Invalid token" };
    }

    // Check if user is admin using server-side client
    const { data: adminData, error: adminError } = await supabaseServer
      .from('admin_users')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (adminError || !adminData) {
      return { isValid: false, error: "User is not an admin" };
    }

    return { isValid: true, user };
  } catch (error) {
    console.error("Auth validation error:", error);
    return { isValid: false, error: "Authentication validation failed" };
  }
};

export async function POST(request: NextRequest) {
  // Validate Supabase authentication
  const authResult = await validateSupabaseAuth(request);
  if (!authResult.isValid) {
    return NextResponse.json(
      { error: authResult.error || "Unauthorized access" },
      { status: 401 }
    );
  }

  try {
    // Check if GitHub token is available
    if (!GITHUB_TOKEN) {
      console.warn("GitHub token not configured, upload may fail");
      // Don't fail immediately, let the upload attempt handle the error
    } else {
      console.log("GitHub token is configured");
    }

    // Get form data and extract file
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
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
    const uploadHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/vnd.github.v3+json',
    };

    // Only add authorization header if token is available
    if (GITHUB_TOKEN) {
      uploadHeaders['Authorization'] = `token ${GITHUB_TOKEN}`;
    }

    const response = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents/${filePath}`,
      {
        method: 'PUT',
        headers: uploadHeaders,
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

      // Provide more helpful error messages
      let errorMessage = "Failed to upload to GitHub";
      if (response.status === 401) {
        errorMessage = "GitHub token is invalid or expired";
      } else if (response.status === 403) {
        errorMessage = "GitHub token doesn't have permission to upload to this repository";
      } else if (response.status === 404) {
        errorMessage = "GitHub repository not found";
      }

      return NextResponse.json(
        {
          error: errorMessage,
          details: errorData,
          status: response.status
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
        message: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
