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
 * Fixes image URLs for proper display
 */
function fixImageUrl(url: string | undefined | null): string | undefined {
  if (!url) return undefined;
  
  // Handle kirbycope URLs specially
  if (url.includes("kirbycope")) {
    // If it's just a filename, add the full domain
    if (!url.includes("://") && !url.startsWith("/")) {
      return `https://video.kirbycope.com/${url.replace(/^.*[\/\\]/, '')}`;
    }
    
    // If it's a kirbycope URL but missing https, add it
    if (url.includes("video.kirbycope.com") && !url.startsWith("http")) {
      return `https://${url}`;
    }
  }
  
  // Handle local public directory paths
  if (url.startsWith('/')) {
    return url; // Keep relative paths as they are
  }
  
  // Already has protocol
  if (url.startsWith('http://') || url.startsWith('https://')) {
    // If it's a GitHub blob URL, convert to raw
    if (url.includes('github.com') && url.includes('/blob/')) {
      return url.replace('github.com', 'raw.githubusercontent.com').replace('/blob/', '/');
    }
    return url;
  }
  
  // Is a data URL
  if (url.startsWith('data:')) return url;
  
  // Protocol-relative URL
  if (url.startsWith('//')) return `https:${url}`;
  
  // If it looks like a path without a leading slash 
  // (no dots or common domain identifiers)
  if (!url.includes('.') && !url.includes('://')) {
    return `/${url}`;
  }
  
  // No protocol
  return `https://${url}`;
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
  
  // Ensure both forms of liveDemo field are present
  const newProject = { ...project };
  
  // Copy between fields to ensure consistency
  if (newProject.liveDemo && !newProject.live_demo) {
    newProject.live_demo = newProject.liveDemo;
  } else if (newProject.live_demo && !newProject.liveDemo) {
    newProject.liveDemo = newProject.live_demo;
  }
  
  // Fix image and video URLs
  if (newProject.image) {
    newProject.image = fixImageUrl(newProject.image);
  }
  
  if (newProject.video) {
    newProject.video = fixImageUrl(newProject.video);
  }
  
  // Add created_at timestamp if not present
  if (!newProject.created_at) {
    newProject.created_at = new Date().toISOString();
  }
  
  projects.push(newProject);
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
 * Uploads a file to GitHub from client-side with progress tracking
 * @param file The file to upload
 * @param authToken GitHub personal access token
 * @param onProgress Optional callback for upload progress (0-1)
 * @returns URL to the uploaded file or null if upload failed
 */
export async function uploadFileToGithub(
  file: File, 
  authToken: string, 
  onProgress?: (progress: number) => void
): Promise<string> {
  if (typeof window === 'undefined') return null;
  
  // Check file size - GitHub API has a 100MB limit, but we should stay well below that
  const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`File is too large (${(file.size / (1024 * 1024)).toFixed(2)}MB). Maximum size is 50MB.`);
  }
  
  try {
    // Call progress callback with initial value
    if (onProgress) onProgress(0.1);
    
    // DEBUG: Log the token info and first/last chars
    const tokenLength = authToken.length;
    if (tokenLength < 10) {
      throw new Error("GitHub token is too short to be valid");
    }
    console.log(`GitHub token received (${tokenLength} chars): ${authToken.substring(0, 4)}...${authToken.substring(tokenLength-4)}`);
    
    // Read the file as base64
    const fileArrayBuffer = await file.arrayBuffer();
    const fileContent = btoa(
      new Uint8Array(fileArrayBuffer)
        .reduce((data, byte) => data + String.fromCharCode(byte), '')
    );
    
    // Update progress - file converted to base64
    if (onProgress) onProgress(0.4);
    
    // Get file info and create unique safe filename
    const fileExtension = file.name.split('.').pop()?.toLowerCase() || '';
    const fileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_'); // Sanitize filename
    
    // Add a timestamp to ensure uniqueness
    const timestamp = new Date().getTime();
    const uniqueFileName = `${timestamp}_${fileName}`;
    
    // More comprehensive filetype detection
    const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'avif', 'bmp', 'tiff'].includes(fileExtension);
    const isVideo = ['mp4', 'webm', 'mov', 'avi', 'mkv', 'm4v'].includes(fileExtension);
    const contentType = isImage ? 'image' : isVideo ? 'video' : 'file';
    
    // Add some metadata for better debugging
    const commitMessage = `Upload ${contentType}: ${file.name} (${(file.size / (1024 * 1024)).toFixed(2)}MB)`;
    
    // Define repository options to try
    const repoOptions = [
      // Primary repository - the one specified by the user
      { owner: "kryptic08", name: "videoreposite", branch: "main" },
      // Fallbacks in case the primary fails
      { owner: "kirbycope", name: "videoreposite", branch: "main" },
      { owner: "kirbycope", name: "video-cdn", branch: "main" }
    ];
    
    let successfulUpload = false;
    let uploadResult;
    let lastError;
    let attempts = 0;
    let usedRepo = null;
    
    // Try each repository until one works
    for (const repo of repoOptions) {
      attempts++;
      try {
        console.log(`Attempt ${attempts}: Uploading to ${repo.owner}/${repo.name}...`);
        
        // Create a folder structure including the file type
        const folderPath = isImage ? 'images/' : isVideo ? 'videos/' : 'files/';
        const filePath = `${folderPath}${uniqueFileName}`;
        
        console.log(`File will be stored at: ${filePath}`);
        
        // First check if the repository exists at all
        const repoCheckResponse = await fetch(
          `https://api.github.com/repos/${repo.owner}/${repo.name}`,
          {
            method: 'GET',
            headers: {
              'Authorization': `token ${authToken}`,
              'Accept': 'application/vnd.github.v3+json',
            }
          }
        );
        
        if (!repoCheckResponse.ok) {
          const errorData = await repoCheckResponse.json();
          console.error(`Repository check failed for ${repo.owner}/${repo.name}:`, errorData);
          lastError = {
            message: `Repository not found: ${repo.owner}/${repo.name}`,
            details: errorData
          };
          continue; // Try next repository
        }
        
        console.log(`Repository ${repo.owner}/${repo.name} exists and is accessible`);
        
        // Update progress - about to send to GitHub
        if (onProgress) onProgress(0.6);
        
        const apiUrl = `https://api.github.com/repos/${repo.owner}/${repo.name}/contents/${filePath}`;
        console.log(`Making GitHub API request to: ${apiUrl}`);
        
        const uploadResponse = await fetch(
          apiUrl,
          {
            method: 'PUT',
            headers: {
              'Authorization': `token ${authToken}`,
              'Content-Type': 'application/json',
              'Accept': 'application/vnd.github.v3+json',
            },
            body: JSON.stringify({
              message: commitMessage,
              content: fileContent,
              branch: repo.branch
            })
          }
        );
        
        if (!uploadResponse.ok) {
          const errorText = await uploadResponse.text();
          let errorData;
          try {
            errorData = JSON.parse(errorText);
          } catch (e) {
            // If not JSON, use text as is
            errorData = { message: errorText };
          }
          
          console.error(`GitHub API error (${repo.owner}/${repo.name}):`, 
                       uploadResponse.status, uploadResponse.statusText, errorData);
          
          lastError = {
            status: uploadResponse.status,
            statusText: uploadResponse.statusText,
            message: errorData.message || "Unknown error",
            details: errorData
          };
          
          if (uploadResponse.status === 401) {
            throw new Error("GitHub token is invalid or expired");
          }
          
          continue; // Try the next repository
        }
        
        // Parse response data
        const responseText = await uploadResponse.text();
        let data;
        try {
          data = JSON.parse(responseText);
        } catch (e) {
          console.error("Failed to parse response as JSON:", responseText);
          lastError = { message: "Failed to parse response" };
          continue;
        }
        
        // If we got here, upload was successful
        console.log(`GitHub upload successful to ${repo.owner}/${repo.name}:`, data);
        uploadResult = data;
        successfulUpload = true;
        usedRepo = repo;
        break; // Exit the loop on success
      } catch (repoError) {
        console.error(`Error with ${repo.owner}/${repo.name}:`, repoError);
        lastError = repoError;
      }
    }
    
    // If all uploads failed, create a useful error message with all the details
    if (!successfulUpload) {
      const errorMessage = lastError?.message || "Unknown upload error";
      const errorDetails = lastError?.details ? JSON.stringify(lastError.details) : "";
      throw new Error(`GitHub upload failed after ${attempts} attempts: ${errorMessage} ${errorDetails}`);
    }
    
    // Final progress update - upload complete
    if (onProgress) onProgress(1);
    
    // For videos, always use the custom kirbycope domain
    if (isVideo) {
      const videoUrl = `https://video.kirbycope.com/${uniqueFileName}`;
      console.log(`Using custom video domain: ${videoUrl}`);
      
      // Add metadata for project creation
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(`upload_metadata_${uniqueFileName}`, JSON.stringify({
          timestamp: Date.now(),
          repository: usedRepo,
          size: file.size,
          type: contentType,
          originalFilename: file.name,
          githubUrl: uploadResult.content.download_url,
          customUrl: videoUrl,
          is_kirbycope_media: true
        }));
      }
      
      return videoUrl;
    }
    
    // For images, update info for project creation
    if (isImage && typeof window !== 'undefined') {
      window.localStorage.setItem(`upload_metadata_${uniqueFileName}`, JSON.stringify({
        timestamp: Date.now(),
        repository: usedRepo,
        size: file.size,
        type: contentType,
        originalFilename: file.name,
        githubUrl: uploadResult.content.download_url,
        is_github_media: true,
        media_repo_owner: usedRepo.owner,
        media_repo_name: usedRepo.name,
        media_repo_branch: usedRepo.branch
      }));
    }
    
    // For other files, return the GitHub URL
    return uploadResult.content.download_url;
  } catch (error) {
    console.error("Error uploading file to GitHub:", error);
    
    // Create a useful error for the calling code
    if (error instanceof Error) {
      throw error; // Re-throw the original error if it's already an Error object
    } else {
      // Convert other types to Error
      throw new Error(`GitHub upload failed: ${JSON.stringify(error)}`);
    }
  }
}

// Helper function to convert File to base64
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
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

/**
 * Gets projects that need to be synced to the server
 */
export function getPendingSyncProjects(): Project[] {
  const projects = getClientProjects();
  return projects.filter(p => (p as any).pendingSync === true);
}

/**
 * Marks a project as synced in client storage
 */
export function markProjectSynced(projectId: number | string): boolean {
  const projects = getClientProjects();
  let found = false;
  
  const updatedProjects = projects.map(project => {
    if ((project.id && project.id === projectId) || project.title === projectId) {
      found = true;
      return { ...project, pendingSync: false };
    }
    return project;
  });
  
  if (!found) return false;
  
  return saveClientProjects(updatedProjects);
}

/**
 * Normalizes a URL to ensure it has a proper protocol, with special handling for kirbycope URLs
 */
export function normalizeUrl(url: string): string {
  if (!url) return url;
  
  // Handle kirbycope URLs specially
  if (url.includes("kirbycope")) {
    // Extract just the filename
    const filename = url.split('/').pop() || url;
    
    // If it doesn't have the proper domain, add it
    if (!url.includes("video.kirbycope.com")) {
      return `https://video.kirbycope.com/${filename}`;
    }
    
    // If it has the proper domain but no protocol
    if (url.includes("video.kirbycope.com") && !url.startsWith("http")) {
      return `https://${url}`;
    }
  }
  
  // Local paths stay as they are
  if (url.startsWith('/') && !url.startsWith('//')) {
    return url;
  }
  
  // Data URLs stay as they are
  if (url.startsWith('data:')) return url;
  
  // Add https for protocol-relative URLs
  if (url.startsWith('//')) return `https:${url}`;
  
  // Add https:// for URLs without protocol
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    return `https://${url}`;
  }
  
  // Convert GitHub blob URLs to raw URLs for direct image access
  if (url.includes('github.com') && url.includes('/blob/')) {
    return url.replace('github.com', 'raw.githubusercontent.com').replace('/blob/', '/');
  }
  
  return url;
}
