import type { Project } from "@/types/project";
import { featuredProjects as fallbackFeatured } from '@/data/featured-projects';

// Cache for projects data
let projectsCache: Project[] | null = null;
let lastFetchTime = 0;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes cache time

// A more robust fallback mechanism
function getFallbackProjects(): Project[] {
  return [
    {
      id: 9999,
      title: "API Connection Error",
      description: "The application couldn't fetch project data from the API. This could be a server issue or a network problem.",
      image: "/images/fallback-project.jpg",
      technologies: ["Next.js", "API"],
      github: "https://github.com/your-username/portfolio-troubleshooting",
      liveDemo: undefined,
      live_demo: undefined,
      featured: true,
      tags: ["Error"],
      created_at: new Date().toISOString()
    },
  ];
}

export function invalidateProjectsCache() {
  projectsCache = null;
  lastFetchTime = 0;
  console.log('Projects cache invalidated.');
}

async function apiFetch(url: string, options: RequestInit = {}) {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error(`API Error: ${response.status} ${response.statusText}`, `URL: ${url}`, `Details: ${errorBody}`);
    throw new Error(`Request to ${url} failed.`);
  }
  
  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export async function getProjects(forceRefresh = false): Promise<Project[]> {
  const now = Date.now();
  if (!forceRefresh && projectsCache && (now - lastFetchTime < CACHE_TTL)) {
    console.log("Using cached projects data");
    return projectsCache;
  }

  console.log('🔍 Fetching all projects via API...');
  try {
    const data: Project[] = await apiFetch('/api/projects');
    
    if (!data || data.length === 0) {
      console.warn('⚠️ API returned no projects, using fallback.');
      return getFallbackProjects();
    }
    
    console.log(`✅ Successfully retrieved ${data.length} projects`);
    
    projectsCache = data;
    lastFetchTime = now;
    
    return data;
  } catch (error) {
    console.error('❌ Exception in getProjects:', error);
    return getFallbackProjects();
  }
}

export async function getFeaturedProjects(): Promise<Project[]> {
  console.log('🔍 Fetching featured projects via API...');
  try {
    const data: Project[] = await apiFetch('/api/projects?featured=true');
    if (!data || data.length === 0) {
        console.warn('⚠️ No featured projects from API, using static fallback.');
        return fallbackFeatured;
    }
    console.log(`✅ Found ${data.length} featured projects`);
    return data;
  } catch (error) {
    console.error('❌ Error fetching featured projects, using static fallback:', error);
    return fallbackFeatured;
  }
}

export async function getProjectsByTag(tag: string): Promise<Project[]> {
  console.log(`🔍 Fetching projects with tag: ${tag} via API...`);
  try {
    const data: Project[] = await apiFetch(`/api/projects?tag=${encodeURIComponent(tag)}`);
    console.log(`📋 Found ${data.length} projects with tag ${tag}`);
    return data || [];
  } catch (error) {
    console.error(`❌ Exception in getProjectsByTag:`, error);
    return [];
  }
}

export async function addProject(project: Omit<Project, 'id'>): Promise<Project | null> {
  console.warn('Project writes are now handled in Hygraph, not the local API.');
  void project;
  return null;
}

export async function updateProject(id: number, projectData: Partial<Project>): Promise<boolean> {
  console.warn(`Project updates are now handled in Hygraph, not the local API.`, { id, projectData });
  return false;
}

export async function deleteProject(id: number): Promise<boolean> {
  console.warn(`Project deletes are now handled in Hygraph, not the local API.`, { id });
  return false;
}
