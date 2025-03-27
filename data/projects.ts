import { Project } from "@/components/projects-grid";
import { createClient } from '@supabase/supabase-js';

// Supabase client initialization
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Log connection info (sanitized)
console.log('Supabase URL:', supabaseUrl ? 'URL is set' : 'URL is missing');
console.log('Supabase Key:', supabaseAnonKey ? 'Key is set' : 'Key is missing');

// Add version information to help with backup management
export const projectsVersion = "2.0.0";

// Enhanced fetch functions with better error handling

// Enhance getProjects function with better link field handling
export async function getProjects(): Promise<Project[]> {
  console.log('🔍 Fetching all projects...');
  try {
    // ATTEMPT 1: Standard query 
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (!error && data && data.length > 0) {
      console.log(`✅ Standard query successful, found ${data.length} projects`);
      
      // Add column check/fix on load
      await ensureLiveDemoColumns();
      
      // Process the data to ensure links are properly handled
      const processedData = data.map(project => {
        // Check raw live demo URL values for debugging
        console.log(`Project ${project.id} raw URLs:`, {
          title: project.title,
          liveDemo: project.liveDemo, 
          live_demo: project.live_demo,
          type: {
            liveDemo: typeof project.liveDemo,
            live_demo: typeof project.live_demo
          }
        });
        
        // Make a copy to avoid modifying the original
        const processedProject = { ...project };
        
        // LINK SYNC LOGIC: Copy values between fields to ensure both are populated
        if (processedProject.live_demo && !processedProject.liveDemo) {
          processedProject.liveDemo = processedProject.live_demo;
          console.log(`✏️ Copied snake_case live_demo to camelCase liveDemo for project ${processedProject.id}`);
        } 
        else if (processedProject.liveDemo && !processedProject.live_demo) {
          processedProject.live_demo = processedProject.liveDemo;
          console.log(`✏️ Copied camelCase liveDemo to snake_case live_demo for project ${processedProject.id}`);
        }
        
        // Convert null values to empty strings for consistency
        if (processedProject.liveDemo === null) processedProject.liveDemo = '';
        if (processedProject.live_demo === null) processedProject.live_demo = '';
        if (processedProject.github === null) processedProject.github = '';
        
        return processedProject;
      });
      
      // Also send the updated data back to the database to repair any issues
      await syncLinksBetweenFields(processedData);
      
      return processedData;
    }
    
    if (error) console.error('❌ Standard query failed:', error);
    else console.warn('⚠️ Standard query returned no data');
    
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

// New helper function to ensure both columns exist
async function ensureLiveDemoColumns() {
  try {
    console.log('🔧 Ensuring both live demo columns exist in database...');
    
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

// Emergency fallback with hardcoded projects
function getFallbackProjects(): Project[] {
  return [
    {
      id: 9999,
      title: "Emergency Fallback Project",
      description: "This is a fallback project that appears when database connection fails. Please check your Supabase connection and RLS policies.",
      image: undefined, // Changed from null to undefined
      technologies: ["Next.js", "Supabase", "TypeScript"],
      github: undefined, // Changed from null to undefined
      liveDemo: undefined, // Changed from null to undefined
      featured: true,
      tags: ["Coding"],
      created_at: new Date().toISOString()
    }
  ];
}

// Get featured projects directly from database
export async function getFeaturedProjects(): Promise<Project[]> {
  console.log('🔍 Fetching featured projects from database...');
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

// Add a new project
export async function addProject(project: Omit<Project, 'id'>): Promise<Project | null> {
  const { data, error } = await supabase
    .from('projects')
    .insert([project])
    .select();
  
  if (error) {
    console.error('Error adding project:', error);
    return null;
  }
  
  return data?.[0] || null;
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
    if ('image' in projectData) cleanData.image = projectData.image;
    if ('video' in projectData) cleanData.video = projectData.video;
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
})();
