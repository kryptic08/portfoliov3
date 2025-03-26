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
