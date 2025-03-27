import { NextRequest, NextResponse } from "next/server";
import { supabase, getProjects } from "@/data/projects";
import { Project } from "@/components/projects-grid";
import { AUTH_CREDENTIALS } from "@/lib/constants";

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
 * GET handler for project debugging
 */
export async function GET(request: NextRequest) {
  // Require authentication for this endpoint
  if (!validateAuth(request)) {
    return NextResponse.json(
      { error: "Unauthorized access" },
      { status: 401 }
    );
  }

  try {
    // Test database connection first
    const { data: testData, error: testError } = await supabase
      .from('projects')
      .select('count', { count: 'exact', head: true });
    
    // Check for environment variables
    const envCheck = {
      supabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      supabaseKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      supabaseUrlMasked: process.env.NEXT_PUBLIC_SUPABASE_URL 
        ? process.env.NEXT_PUBLIC_SUPABASE_URL.replace(/[a-zA-Z0-9]{10,}/g, '***') 
        : null,
    };
    
    // Get projects using normal function
    let projects: Project[] = [];
    let projectsError = null;
    
    try {
      projects = await getProjects();
    } catch (error) {
      projectsError = error instanceof Error ? error.message : "Unknown error fetching projects";
    }
    
    // Try direct query
    const { data: directData, error: directError } = await supabase
      .from('projects')
      .select('*')
      .limit(5);
    
    // Combine all results
    return NextResponse.json({
      timestamp: new Date().toISOString(),
      environment: envCheck,
      connection: {
        status: testError ? 'error' : 'success',
        message: testError ? testError.message : 'Connection successful',
        count: testData,
      },
      getProjectsFunction: {
        status: projectsError ? 'error' : 'success',
        count: projects.length,
        error: projectsError,
        sampleTitles: projects.slice(0, 3).map(p => p.title),
      },
      directQuery: {
        status: directError ? 'error' : 'success',
        message: directError ? directError.message : 'Query successful',
        count: directData?.length || 0,
        error: directError ? directError.message : null,
      }
    });
  } catch (error) {
    console.error("Debug endpoint error:", error);
    return NextResponse.json(
      { 
        error: "Failed to debug projects",
        message: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
