import { Project } from "@/components/projects-grid";

// LocalStorage keys
const PROJECTS_STORAGE_KEY = "portfolio_projects";
const LAST_UPDATE_KEY = "portfolio_last_update";

/**
 * Gets all projects from localStorage
 */
export function getClientProjects(): Project[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const storedProjects = localStorage.getItem(PROJECTS_STORAGE_KEY);
    return storedProjects ? JSON.parse(storedProjects) : [];
  } catch (error) {
    console.error("Error reading projects from localStorage:", error);
    return [];
  }
}

/**
 * Saves projects to localStorage
 */
export function saveClientProjects(projects: Project[]): boolean {
  if (typeof window === 'undefined') return false;
  
  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    localStorage.setItem(LAST_UPDATE_KEY, new Date().toISOString());
    return true;
  } catch (error) {
    console.error("Error saving projects to localStorage:", error);
    return false;
  }
}

/**
 * Adds a new project to localStorage
 */
export function addClientProject(project: Project): boolean {
  const projects = getClientProjects();
  
  // Prevent duplicates
  if (projects.some(p => p.title === project.title)) {
    return false;
  }
  
  projects.push(project);
  return saveClientProjects(projects);
}

/**
 * Updates an existing project in localStorage
 */
export function updateClientProject(originalTitle: string, updatedProject: Partial<Project>): boolean {
  const projects = getClientProjects();
  const index = projects.findIndex(p => p.title === originalTitle);
  
  if (index === -1) return false;
  
  projects[index] = { ...projects[index], ...updatedProject };
  return saveClientProjects(projects);
}

/**
 * Deletes a project from localStorage
 */
export function deleteClientProject(title: string): boolean {
  const projects = getClientProjects();
  const filteredProjects = projects.filter(p => p.title !== title);
  
  if (filteredProjects.length === projects.length) {
    return false; // No project was removed
  }
  
  return saveClientProjects(filteredProjects);
}

/**
 * Creates a backup of projects in localStorage
 */
export function createClientBackup(): boolean {
  const projects = getClientProjects();
  try {
    const timestamp = new Date().toISOString().replace(/:/g, '-');
    localStorage.setItem(`portfolio_backup_${timestamp}`, JSON.stringify(projects));
    return true;
  } catch (error) {
    console.error("Error creating backup:", error);
    return false;
  }
}

/**
 * Gets last update timestamp
 */
export function getLastUpdateTime(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(LAST_UPDATE_KEY);
}

/**
 * Initializes client storage with server data if empty
 */
export function initializeClientStorage(serverProjects: Project[]): void {
  if (typeof window === 'undefined') return;
  
  // Only initialize if no client projects exist
  const clientProjects = getClientProjects();
  if (clientProjects.length === 0 && serverProjects.length > 0) {
    saveClientProjects(serverProjects);
  }
}

/**
 * Uploads a file to GitHub from client-side
 * This function can be used as a fallback when the server-side upload fails
 */
export async function uploadFileToGithub(file: File, authToken: string): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  
  try {
    // Generate a unique filename
    const timestamp = new Date().getTime();
    const safeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const uniqueFileName = `${timestamp}-${safeFileName}`;
    
    // Read the file as base64
    const fileArrayBuffer = await file.arrayBuffer();
    const fileContent = btoa(
      new Uint8Array(fileArrayBuffer)
        .reduce((data, byte) => data + String.fromCharCode(byte), '')
    );
    
    // Determine file path based on type
    const fileExtension = file.name.split('.').pop()?.toLowerCase() || '';
    const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(fileExtension);
    const isVideo = ['mp4', 'webm', 'mov'].includes(fileExtension);
    
    const filePath = isImage ? `images/${uniqueFileName}` : 
                     isVideo ? `videos/${uniqueFileName}` : 
                     `files/${uniqueFileName}`;
    
    // GitHub repository information
    const GITHUB_REPO_OWNER = "kryptic08";
    const GITHUB_REPO_NAME = "videoreposite";
    const GITHUB_REPO_BRANCH = "main";
    
    // Create GitHub API request
    const response = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents/${filePath}`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `token ${authToken}`,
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
      throw new Error(`GitHub API error: ${response.status}`);
    }
    
    const data = await response.json();
    
    // Return the raw file URL
    return `https://raw.githubusercontent.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/${GITHUB_REPO_BRANCH}/${filePath}`;
    
  } catch (error) {
    console.error("Error uploading file to GitHub:", error);
    return null;
  }
}

/**
 * Exports projects as a JSON string for sharing
 */
export function exportProjectsAsJson(): string {
  const projects = getClientProjects();
  return JSON.stringify(projects);
}

/**
 * Imports projects from a JSON string
 * @returns The number of projects imported
 */
export function importProjectsFromJson(jsonData: string): number {
  try {
    const projects = JSON.parse(jsonData) as Project[];
    
    if (!Array.isArray(projects)) {
      throw new Error("Invalid project data format");
    }
    
    // Merge with existing projects, avoiding duplicates
    const existingProjects = getClientProjects();
    const existingTitles = new Set(existingProjects.map(p => p.title));
    
    let importCount = 0;
    for (const project of projects) {
      // Basic validation
      if (!project.title || !project.description) continue;
      
      // Skip duplicates
      if (existingTitles.has(project.title)) continue;
      
      existingProjects.push(project);
      importCount++;
    }
    
    // Save the merged projects
    saveClientProjects(existingProjects);
    return importCount;
  } catch (error) {
    console.error("Error importing projects:", error);
    throw new Error("Failed to import projects: Invalid data format");
  }
}
