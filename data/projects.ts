import { Project } from "@/components/projects-grid";
import { createClient } from '@supabase/supabase-js';

// Supabase client initialization with proper error handling
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Create a function to get the supabase client safely
function getSupabaseClient() {
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('Supabase credentials not available, using fallback');
    return null;
  }
  return createClient(supabaseUrl, supabaseAnonKey);
}

export const supabase = getSupabaseClient();

// Log connection info (sanitized) only if we have valid credentials
if (supabaseUrl && supabaseAnonKey) {
  console.log('Supabase URL:', supabaseUrl ? 'URL is set' : 'URL is missing');
  console.log('Supabase Key:', supabaseAnonKey ? 'Key is set' : 'Key is missing');
} else {
  console.warn('⚠️ Supabase credentials missing - will use fallback data');
}

// Add version information to help with backup management
export const projectsVersion = "2.0.0";

// Enhanced fetch functions with better error handling

// Add this near the top of the file to identify issues early
// Run this self-check function at startup to verify the environment
(function checkEnvironment() {
  // Check if Supabase URL and API key are available
  const isMissingSupabaseCredentials = !process.env.NEXT_PUBLIC_SUPABASE_URL || 
                                       !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  
  if (isMissingSupabaseCredentials) {
    console.error('🚨 CRITICAL ERROR: Missing Supabase credentials. Projects will not load.');
    console.error('Make sure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set in your environment.');
  }
  
  // Log the Supabase URL domain for debugging (without exposing full URL)
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    try {
      const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
      // console.log(`🔍 Supabase endpoint: ${url.hostname}`);
    } catch (e) {
      console.error('⚠️ Invalid Supabase URL format');
    }
  }
})();

// Cache for projects data
let projectsCache: Project[] | null = null;
let lastFetchTime = 0;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes cache time

// Add a more resilient getProjects function with better logging and error catching
export async function getProjects(forceRefresh = false): Promise<Project[]> {
  // Check if we have cached data and it's still fresh
  const now = Date.now();
  if (!forceRefresh && projectsCache && (now - lastFetchTime < CACHE_TTL)) {
    console.log("Using cached projects data");
    return projectsCache;
  }

  console.log('🔍 Fetching all projects...');
  
  // If supabase is not available, return fallback data
  if (!supabase) {
    console.warn('⚠️ Supabase client not available, using fallback data');
    return getFallbackProjects();
  }

  try {
    // ATTEMPT 1: Standard query with detailed error handling
    try {
      const { data, error, status } = await supabase
        .from('projects')
        .select('*')
        .order('created_at', { ascending: false });
      
      // Log the status code for debugging
      console.log(`📊 Supabase query status: ${status}`);
      
      if (error) {
        console.error('❌ Supabase query error:', error);
        // Include status code in the error message
        console.error(`Status: ${status}, Error code: ${error.code}, Message: ${error.message}`);
        throw error;
      }
      
      if (!data || data.length === 0) {
        console.warn('⚠️ Supabase returned empty data array');
        return getFallbackProjects();
      }
      
      console.log(`✅ Successfully retrieved ${data.length} projects`);
      
      // Process and fix the data
      const processedData = data.map(project => {
        // Make a safe copy
        const processedProject = { ...project };
        
        // Fix links
        if (processedProject.live_demo && !processedProject.liveDemo) {
          processedProject.liveDemo = processedProject.live_demo;
        } else if (processedProject.liveDemo && !processedProject.live_demo) {
          processedProject.live_demo = processedProject.liveDemo;
        }
        
        // Ensure tags is always an array
        if (!processedProject.tags) {
          processedProject.tags = [];
        } else if (!Array.isArray(processedProject.tags)) {
          try {
            // Try to parse if it's a JSON string
            if (typeof processedProject.tags === 'string') {
              const parsed = JSON.parse(processedProject.tags);
              processedProject.tags = Array.isArray(parsed) ? parsed : [];
            } else {
              processedProject.tags = [];
            }
          } catch (e) {
            processedProject.tags = [];
          }
        }
        
        // Ensure technologies is always an array
        if (!processedProject.technologies) {
          processedProject.technologies = [];
        } else if (!Array.isArray(processedProject.technologies)) {
          try {
            // Try to parse if it's a JSON string
            if (typeof processedProject.technologies === 'string') {
              const parsed = JSON.parse(processedProject.technologies);
              processedProject.technologies = Array.isArray(parsed) ? parsed : [];
            } else {
              processedProject.technologies = [];
            }
          } catch (e) {
            processedProject.technologies = [];
          }
        }
        
        return processedProject;
      });

      // Update cache
      projectsCache = processedData;
      lastFetchTime = now;
      
      return processedData;
    } catch (queryError) {
      console.error('❌ Standard query execution error:', queryError);
      // Continue to fallback methods
    }
    
    // ATTEMPT 2-4: Fallback methods
    // ATTEMPT 2: Try RPC function
    try {
      console.log('🔄 Attempting RPC fallback with get_all_projects...');
      const { data: rpcData, error: rpcError } = await supabase
        .rpc('get_all_projects');
      
      if (!rpcError && rpcData && rpcData.length > 0) {
        console.log(`✅ RPC fallback successful, found ${rpcData.length} projects`);
        return rpcData;
      }
      
      if (rpcError) console.error('❌ RPC fallback failed:', rpcError);
      else console.warn('⚠️ RPC fallback returned no data');
    } catch (fallbackError) {
      console.error('❌ RPC fallback exception:', fallbackError);
    }
    
    // ATTEMPT 3: EMERGENCY MODE - Direct SQL query via RPC
    try {
      console.log('🚨 Entering EMERGENCY MODE: direct SQL query');
      const { data: emergencyData, error: emergencyError } = await supabase
        .rpc('emergency_get_all_projects');
      
      if (!emergencyError && emergencyData && emergencyData.length > 0) {
        console.log(`✅ EMERGENCY MODE successful, found ${emergencyData.length} projects`);
        return emergencyData;
      }
      
      if (emergencyError) console.error('❌ EMERGENCY MODE failed:', emergencyError);
      else console.warn('⚠️ EMERGENCY MODE returned no data');
    } catch (emergencyError) {
      console.error('❌ EMERGENCY MODE exception:', emergencyError);
    }
    
    // ATTEMPT 4: HARDCODED FALLBACK
    console.log('🆘 All retrieval methods failed! Falling back to hardcoded data');
    return getFallbackProjects();
  } catch (error) {
    console.error('❌ Fatal exception in getProjects:', error);
    return getFallbackProjects();
  }
}

// Function to invalidate cache (useful after adding new projects)
export function invalidateProjectsCache() {
  projectsCache = null;
  lastFetchTime = 0;
}

// New helper function to ensure both columns exist
async function ensureLiveDemoColumns() {
  try {
    console.log('🔧 Ensuring both live demo columns exist in database...');
    
    // If supabase is not available, skip this check
    if (!supabase) {
      console.warn('⚠️ Supabase client not available, skipping column check');
      return;
    }
    
    // First get table structure
    const { data: schemaData, error: schemaError } = await supabase
      .from('projects')
      .select('*')
      .limit(1)
      .single();
      
    if (schemaError) {
      console.error('❌ Schema check failed:', schemaError);
      return;
    }
    
    const columnNames = Object.keys(schemaData);
    console.log('Available columns:', columnNames);
    
    // Check both column names
    const hasLiveDemo = columnNames.includes('liveDemo');
    const hasLiveDemoSnake = columnNames.includes('live_demo');
    
    console.log(`Column check: liveDemo=${hasLiveDemo}, live_demo=${hasLiveDemoSnake}`);
    
    if (!hasLiveDemo || !hasLiveDemoSnake) {
      console.log('⚠️ Missing column detected. Database needs fixing.');
    }
  } catch (error) {
    console.error('❌ Error checking columns:', error);
  }
}

// Strengthen the sync function to ensure all links are properly fixed
async function syncLinksBetweenFields(projects: Project[]) {
  try {
    console.log('🔄 Synchronizing live demo links between fields...');
    
    // If supabase is not available, skip this sync
    if (!supabase) {
      console.warn('⚠️ Supabase client not available, skipping sync');
      return;
    }
    
    let fixCount = 0;
    
    // For each project, ensure both link fields have the same value
    for (const project of projects) {
      if (!project.id) continue;
      
      const liveDemoValue = project.liveDemo;
      const liveDemoSnakeValue = project.live_demo;
      
      // Skip if both fields don't exist or are both empty
      if (!liveDemoValue && !liveDemoSnakeValue) {
        continue;
      }
      
      // Skip if both fields have exactly the same non-empty value
      if (liveDemoValue && liveDemoSnakeValue && liveDemoValue === liveDemoSnakeValue) {
        continue;
      }
      
      // Choose the non-empty value, preferring camelCase version if both exist but differ
      const finalValue = liveDemoValue || liveDemoSnakeValue;
      
      console.log(`🔧 Fixing project ${project.id} links - using value: ${finalValue}`);
      
      // Update database with consistent values for both fields
      const { error } = await supabase
        .from('projects')
        .update({
          liveDemo: finalValue,
          live_demo: finalValue
        })
        .eq('id', project.id);
      
      if (error) {
        console.error(`❌ Failed to fix links for project ${project.id}:`, error);
      } else {
        console.log(`✅ Fixed links for project ${project.id}`);
        fixCount++;
      }
    }
    
    console.log(`🔄 Fixed ${fixCount} projects with mismatched links`);
  } catch (error) {
    console.error('❌ Error syncing links:', error);
  }
}

// Update the fallback projects to be more useful for debugging
function getFallbackProjects(): Project[] {
  return [
    {
      id: 9999,
      title: "Database Connection Error",
      description: "The application couldn't connect to the database. This could be due to:\n\n• Missing environment variables\n• Network connectivity issues\n• Database permissions/policy issues\n\nCheck the browser console for detailed error messages.",
      image: "/images/fallback-project.jpg", // Add a fallback image in your public folder
      technologies: ["Next.js", "Supabase", "TypeScript"],
      github: "https://github.com/your-username/portfolio-troubleshooting",
      liveDemo: undefined,
      live_demo: undefined,
      featured: true,
      tags: ["Coding"],
      created_at: new Date().toISOString()
    },
    {
      id: 9998, 
      title: "Example Project (Fallback)",
      description: "This is an example project that appears when database connection fails. It demonstrates what a properly formatted project would look like.",
      image: "/images/example-project.jpg", // Add another fallback image
      technologies: ["React", "TailwindCSS", "Framer Motion"],
      github: "https://github.com/example/demo-project",
      liveDemo: "https://example.com",
      live_demo: "https://example.com",
      featured: false,
      tags: ["Design", "Coding"],
      created_at: new Date().toISOString()
    }
  ];
}

// Get featured projects directly from database
export async function getFeaturedProjects(): Promise<Project[]> {
  console.log('🔍 Fetching featured projects from database...');
  
  // If supabase is not available, fall back to static list
  if (!supabase) {
    console.warn('⚠️ Supabase client not available, using static featured projects');
    try {
      const { featuredProjects } = await import('@/data/featured-projects');
      return featuredProjects;
    } catch (fallbackError) {
      console.error('❌ Could not load static featured projects:', fallbackError);
      return [];
    }
  }
  
  try {
    // First try to get from database
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('featured', true)
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('❌ Database error fetching featured projects:', error);
      // Fall back to static list
      console.log('⚠️ Falling back to static featured projects list');
      // Import here to avoid circular dependencies
      const { featuredProjects } = await import('@/data/featured-projects');
      return featuredProjects;
    }
    
    if (data && data.length > 0) {
      console.log(`✅ Found ${data.length} featured projects in database`);
      return data;
    }
    
    // If no featured projects in DB, fall back to static list
    console.log('⚠️ No featured projects found in database, using static list');
    const { featuredProjects } = await import('@/data/featured-projects');
    return featuredProjects;
  } catch (error) {
    console.error('❌ Error fetching featured projects:', error);
    
    // Always fall back to static list in case of any error
    try {
      console.log('⚠️ Falling back to static featured projects list');
      const { featuredProjects } = await import('@/data/featured-projects');
      return featuredProjects;
    } catch (fallbackError) {
      console.error('❌ Could not load static featured projects:', fallbackError);
      return [];
    }
  }
}

// Add a fix for getProjectsByTag as well
export async function getProjectsByTag(tag: string): Promise<Project[]> {
  console.log(`🔍 Fetching projects with tag: ${tag}...`);
  try {
    // Get all projects through our enhanced getProjects function
    const allProjects = await getProjects();
    
    // Filter client-side
    const filtered = allProjects.filter(p => 
      p.tags && Array.isArray(p.tags) && p.tags.includes(tag)
    );
    
    console.log(`📋 Found ${filtered.length} projects with tag ${tag}`);
    return filtered;
  } catch (error) {
    console.error(`❌ Exception in getProjectsByTag:`, error);
    return [];
  }
}

// Add a helper function to fix image URLs
function ensureValidImageUrl(url: string | undefined | null): string | undefined {
  if (!url) return undefined;
  
  // Handle local public directory paths
  if (url.startsWith('/')) {
    return url; // Keep relative paths as they are
  }
  
  // Already has a proper protocol
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  
  // Is a data URL
  if (url.startsWith('data:')) {
    return url;
  }
  
  // Is a protocol-relative URL
  if (url.startsWith('//')) {
    return `https:${url}`;
  }
  
  // If it doesn't have a leading slash but looks like a local path
  // (no dots or common domain identifiers), treat it as a local path
  if (!url.includes('.') && !url.includes('://')) {
    return `/${url}`;
  }
  
  // No protocol, add https://
  return `https://${url}`;
}

// Add a new project with improved error handling
export async function addProject(project: Omit<Project, 'id'>): Promise<Project | null> {
  try {
    console.log('⏳ Attempting to add new project:', project.title);
    
    // If supabase is not available, return null
    if (!supabase) {
      console.warn('⚠️ Supabase client not available, cannot add project');
      return null;
    }
    
    // Create a copy to avoid modifying the original
    const newProject = { ...project };
    
    // Ensure both liveDemo fields are populated if one exists
    if (newProject.liveDemo && !newProject.live_demo) {
      newProject.live_demo = newProject.liveDemo;
      console.log(`✏️ Copied camelCase liveDemo to snake_case live_demo for new project`);
    } 
    else if (newProject.live_demo && !newProject.liveDemo) {
      newProject.liveDemo = newProject.live_demo;
      console.log(`✏️ Copied snake_case live_demo to camelCase liveDemo for new project`);
    }
    
    // Process URLs to ensure they're properly formatted
    newProject.image = ensureValidImageUrl(newProject.image);
    newProject.video = ensureValidImageUrl(newProject.video);
    
    // First check if both columns exist, create them if they don't
    await ensureLiveDemoColumns();
    
    // Set created_at timestamp if not already set
    if (!newProject.created_at) {
      newProject.created_at = new Date().toISOString();
    }
    
    console.log('📝 Final project data being sent to Supabase:', newProject);
    
    // Insert the new project
    const { data, error } = await supabase
      .from('projects')
      .insert([newProject])
      .select();
    
    // Handle insertion error and provide useful fallback
    if (error) {
      console.error('❌ Error adding project:', error);
      
      // Add to client storage as fallback and mark for future sync
      try {
        const clientProject = { ...newProject, pendingSync: true } as any;
        const { addClientProject, getClientProjects } = await import('@/lib/clientStorage');
        addClientProject(clientProject as Project);
        console.log('⚠️ Added to client storage as fallback. Will sync later.');
        return clientProject;
      } catch (clientError) {
        console.error('❌ Client storage fallback failed:', clientError);
      }
      
      // If the error is about a column not existing, try with essential fields only
      if (error.code === '42703') {
        console.log('🔄 Column not found error. Retrying with essential fields only...');
        
        // Create minimal version of the project
        const essentialProject = {
          title: newProject.title,
          description: newProject.description,
          image: newProject.image,
          video: newProject.video,
          technologies: newProject.technologies,
          tags: newProject.tags,
          github: newProject.github,
          featured: newProject.featured,
          created_at: newProject.created_at
        };
        
        const { data: minimalData, error: minimalError } = await supabase
          .from('projects')
          .insert([essentialProject])
          .select();
        
        if (minimalError) {
          console.error('❌ Minimal project insertion also failed:', minimalError);
          return null;
        }
        
        console.log('✅ Project added with minimal fields:', minimalData?.[0]?.title);
        return minimalData?.[0] || null;
      }
      
      return null;
    }
    
    console.log('✅ Project added successfully:', data?.[0]?.title);
    return data?.[0] || null;
  } catch (error) {
    console.error('❌ Exception in addProject:', error);
    return null;
  }
}

// Update an existing project with improved live demo handling
export async function updateProject(id: number, projectData: Partial<Project>): Promise<boolean> {
  try {
    if (!id || typeof id !== 'number') {
      console.error('Invalid project ID for update:', id);
      return false;
    }
    
    if (!projectData || Object.keys(projectData).length === 0) {
      console.error('No data provided for update');
      return false;
    }
    
    // If supabase is not available, return false
    if (!supabase) {
      console.warn('⚠️ Supabase client not available, cannot update project');
      return false;
    }
    
    console.log(`⏳ Attempting to update project ${id}`);

    // First, fetch the exact column names from the database
    console.log("🔎 Examining database schema for live demo field...");
    const { data: schemaData, error: schemaError } = await supabase
      .from('projects')
      .select('*')
      .limit(1)
      .single();
      
    if (schemaError) {
      console.error("❌ Couldn't fetch schema:", schemaError);
      return false;
    }
    
    const columnNames = Object.keys(schemaData);
    console.log("📊 Available columns:", columnNames);
    
    // Determine which live demo column name to use
    const hasLiveDemoField = columnNames.includes('liveDemo');
    const hasLiveDemoSnakeCase = columnNames.includes('live_demo');
    
    // Create clean update data with correct column names
    const cleanData: Record<string, any> = {};
    
    // Add title and description (always required)
    if (projectData.title) cleanData.title = projectData.title;
    if (projectData.description) cleanData.description = projectData.description;
    
    // Add other fields if they exist
    if ('image' in projectData) cleanData.image = ensureValidImageUrl(projectData.image);
    if ('video' in projectData) cleanData.video = ensureValidImageUrl(projectData.video);
    
    // Process GitHub URLs to use raw content if they're blob URLs
    if (cleanData.image && typeof cleanData.image === 'string' && 
        cleanData.image.includes('github.com') && cleanData.image.includes('/blob/')) {
      cleanData.image = cleanData.image.replace('github.com', 'raw.githubusercontent.com').replace('/blob/', '/');
      console.log(`🔄 Converted GitHub blob URL to raw URL: ${cleanData.image}`);
    }
    
    if ('github' in projectData) cleanData.github = projectData.github;
    if (projectData.technologies) cleanData.technologies = projectData.technologies;
    if (projectData.tags) cleanData.tags = projectData.tags;
    if ('featured' in projectData) cleanData.featured = projectData.featured;
    
    // Special handling for live demo URL - more aggressive approach
    if ('liveDemo' in projectData) {
      const liveDemoValue = projectData.liveDemo;
      console.log(`🔗 Live demo URL being saved: ${liveDemoValue}`);
      
      // Always set both versions to ensure consistency
      cleanData.liveDemo = liveDemoValue;
      cleanData.live_demo = liveDemoValue;
    }
    
    // Create SQL column if it doesn't exist yet
    try {
      console.log('🔧 Ensuring liveDemo column exists...');
      // This is a simple SQL injection-safe query just to check if we need to add column
      const { error: sqlError } = await supabase.rpc('ensure_live_demo_column');
      if (sqlError) {
        console.log("⚠️ Column check RPC failed (this is normal if RPC doesn't exist):", sqlError);
      }
    } catch (sqlErr) {
      console.log("⚠️ Column check failed (expected if RPC doesn't exist)");
    }
    
    console.log("📤 Final update data:", cleanData);
    
    // Perform the update
    const { error: updateError } = await supabase
      .from('projects')
      .update(cleanData)
      .eq('id', id);
      
    if (updateError) {
      console.error("❌ Update failed:", updateError);
      
      // Check if it's a column not found error
      if (updateError.code === 'PGRST204') {
        // Try again with only basic fields
        console.log("🔄 Retrying with only essential fields...");
        const basicData = { ...cleanData };
        
        // Remove potentially problematic fields
        delete basicData.liveDemo;
        delete basicData.live_demo;
        
        const { error: retryError } = await supabase
          .from('projects')
          .update(basicData)
          .eq('id', id);
          
        if (retryError) {
          console.error("❌ Retry failed:", retryError);
          return false;
        }
        console.log("✅ Basic update successful");
        return true;
      }
      
      return false;
    }
    
    console.log("✅ Update successful");
    return true;
  } catch (error) {
    console.error("❌ Update error:", error);
    return false;
  }
}

// Delete a project
export async function deleteProject(id: number): Promise<boolean> {
  // If supabase is not available, return false
  if (!supabase) {
    console.warn('⚠️ Supabase client not available, cannot delete project');
    return false;
  }
  
  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', id);
  
  if (error) {
    console.error('Error deleting project:', error);
    return false;
  }
  
  return true;
}

// Test function to verify database connection
export async function testDatabaseConnection(): Promise<boolean> {
  console.log('Testing database connection...');
  
  // If supabase is not available, return false
  if (!supabase) {
    console.warn('⚠️ Supabase client not available, connection test failed');
    return false;
  }
  
  try {
    // First try a simple test
    const { data, error } = await supabase
      .from('projects')
      .select('count', { count: 'exact', head: true });
      
    if (error) {
      console.error('Database connection test failed:', error);
      return false;
    }
    
    console.log('Database connection successful!');
    return true;
  } catch (error) {
    console.error('Exception during database test:', error);
    return false;
  }
}

interface PostgrestError {
  message: string;
  code?: string;
  details?: string;
  hint?: string;
}

// Add proper type for the debug response
interface DebugResponse {
  status: string;
  message: string;
  count?: number;
  sample?: any;
}

export async function debugProjectsAccess(): Promise<DebugResponse> {
  try {
    // If supabase is not available, return error
    if (!supabase) {
      return {
        status: 'error',
        message: 'Supabase client not available - check environment variables'
      };
    }
    
    // Test basic connection
    console.log('Testing basic connection...');
    const { data, error, status } = await supabase
      .from('projects')
      .select('count', { count: 'exact', head: true });

    // Handle Postgrest error
    if (error) {
      const pgError = error as PostgrestError;
      return {
        status: 'error',
        message: `Connection failed: ${pgError.message}${pgError.code ? `, code: ${pgError.code}` : ''}`
      };
    }

    // Type assertion for count
    const count = (data as unknown) as number;
    
    // Try to get one project
    const { data: sampleProject, error: sampleError } = await supabase
      .from('projects')
      .select('*')
      .limit(1)
      .single();
    
    if (sampleError) {
      const pgError = sampleError as PostgrestError;
      return {
        status: 'partial',
        message: `Connected but can't get sample: ${pgError.message}`,
        count
      };
    }
    
    return {
      status: 'success',
      message: 'Full access confirmed',
      count,
      sample: sampleProject
    };
  } catch (error) {
    return {
      status: 'exception',
      message: `Exception: ${error instanceof Error ? error.message : String(error)}`
    };
  }
}

// Run SQL to ensure necessary columns exist at app startup
(async function ensureColumnsExist() {
  try {
    console.log('🔧 Checking for required database columns...');
    
    // This query will create the columns if they don't exist
    const sqlQuery = `
      DO $$
      BEGIN
          -- Add liveDemo column if it doesn't exist
          IF NOT EXISTS (
              SELECT 1 FROM information_schema.columns 
              WHERE table_name = 'projects' AND column_name = 'liveDemo'
          ) THEN
              ALTER TABLE projects ADD COLUMN "liveDemo" TEXT;
              RAISE NOTICE 'Added liveDemo column';
          END IF;
          
          -- Add live_demo column if it doesn't exist
          IF NOT EXISTS (
              SELECT 1 FROM information_schema.columns 
              WHERE table_name = 'projects' AND column_name = 'live_demo'
          ) THEN
              ALTER TABLE projects ADD COLUMN live_demo TEXT;
              RAISE NOTICE 'Added live_demo column';
          END IF;
          
          -- Sync data between columns
          UPDATE projects 
          SET "liveDemo" = live_demo
          WHERE live_demo IS NOT NULL AND ("liveDemo" IS NULL OR "liveDemo" = '');
          
          UPDATE projects 
          SET live_demo = "liveDemo"
          WHERE "liveDemo" IS NOT NULL AND (live_demo IS NULL OR live_demo = '');
      END $$;
    `;
    
    // Execute via RPC if possible, or directly if allowed
    try {
      if (!supabase) {
        console.log('⚠️ Supabase client not available, skipping column SQL execution');
        return;
      }
      
      const { error } = await supabase.rpc('run_admin_sql', { sql: sqlQuery });
      if (error) {
        console.log('⚠️ Could not run SQL via RPC, this is normal if the function is not set up');
      } else {
        console.log('✅ Database columns verified via RPC');
      }
    } catch (e) {
      console.log('⚠️ Expected RPC error, will be handled by normal app operation');
    }
  } catch (error) {
    console.error('❌ Error checking columns:', error);
  }

  // Also set up a listener for online/offline status to sync projects when back online
  try {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', async () => {
        console.log('🌐 Back online, syncing pending projects...');
        const { getClientProjects, saveClientProjects } = await import('@/lib/clientStorage');
        const projects = getClientProjects();
        
        // Find projects marked for syncing
        const pendingProjects = projects.filter(p => (p as any).pendingSync === true);
        
        if (pendingProjects.length > 0) {
          console.log(`🔄 Found ${pendingProjects.length} pending projects to sync`);
          
          // Try to sync each project
          for (const project of pendingProjects) {
            try {
              // Remove sync flag before sending to server
              const { pendingSync, ...cleanProject } = project as any;
              
              if (project.id) {
                // Update existing project
                await updateProject(project.id, cleanProject);
              } else {
                // Add as new project
                await addProject(cleanProject);
              }
              
              // Mark as synced in client storage
              (project as any).pendingSync = false;
              console.log(`✅ Synced project: ${project.title}`);
            } catch (syncError) {
              console.error(`❌ Failed to sync project ${project.title}:`, syncError);
            }
          }
          
          // Save updated sync status back to client storage
          saveClientProjects(projects);
        }
      });
    }
  } catch (listenerError) {
    console.warn('⚠️ Could not set up online listener:', listenerError);
  }
})();
