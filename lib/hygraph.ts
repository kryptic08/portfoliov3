import type { Project } from "@/types/project";

type HygraphAsset = {
  url?: string | null;
};

type HygraphProject = {
  id?: string;
  legacySupabaseId?: string | null;
  title?: string;
  description?: string;
  image?: string | HygraphAsset | null;
  video?: string | HygraphAsset | null;
  imageUrl?: string | null;
  videoUrl?: string | null;
  videoAutoplay?: boolean | null;
  technologies?: string[] | string | null;
  github?: string | null;
  liveDemo?: string | null;
  live_demo?: string | null;
  featured?: boolean | null;
  tags?: string[] | string | null;
  createdAt?: string | null;
  created_at?: string | null;
  is_kirbycope_media?: boolean | null;
  isKirbycopeMedia?: boolean | null;
};

type HygraphConfig = {
  contentApiUrl: string;
  contentApiToken: string;
};

function getEnvValue(...names: string[]) {
  for (const name of names) {
    const value = process.env[name];
    if (typeof value === "string" && value.trim() !== "") {
      return value.trim();
    }
  }

  return "";
}

function getHygraphRuntimeConfig(): HygraphConfig {
  return {
    contentApiUrl: getEnvValue(
      "HYGRAPH_CONTENT_API_URL",
      "HYGRAPH_ENDPOINT",
      "HYGRAPH_MANAGEMENT_API_URL",
    ),
    contentApiToken: getEnvValue(
      "HYGRAPH_CONTENT_API_TOKEN",
      "HYGRAPH_MANAGEMENT_TOKEN",
      "HYGRAPH_MIGRATION_TOKEN",
      "hygraph_managemnts_token",
    ),
  };
}

function toStringArray(value: string[] | string | null | undefined) {
  if (Array.isArray(value)) {
    return value.filter((entry): entry is string => typeof entry === "string");
  }

  if (typeof value === "string" && value.trim() !== "") {
    return [value];
  }

  return [];
}

function toAssetUrl(value: string | HygraphAsset | null | undefined) {
  if (!value) {
    return undefined;
  }

  if (typeof value === "string") {
    return value;
  }

  return value.url ?? undefined;
}

function normalizeProject(project: HygraphProject): Project {
  const liveDemo = project.liveDemo ?? project.live_demo ?? undefined;
  const createdAt = project.createdAt ?? project.created_at ?? undefined;
  const isKirbycopeMedia =
    project.is_kirbycope_media ?? project.isKirbycopeMedia ?? undefined;
  const imageUrl = toAssetUrl(project.image) ?? project.imageUrl ?? undefined;
  const videoUrl = toAssetUrl(project.video) ?? project.videoUrl ?? undefined;

  return {
    id: project.id,
    legacySupabaseId: project.legacySupabaseId ?? undefined,
    title: project.title ?? "Untitled Project",
    description: project.description ?? "",
    image: imageUrl,
    video: videoUrl,
    imageUrl,
    videoUrl,
    videoAutoplay: project.videoAutoplay ?? undefined,
    technologies: toStringArray(project.technologies),
    github: project.github ?? undefined,
    liveDemo: liveDemo ?? undefined,
    live_demo: liveDemo ?? undefined,
    featured: project.featured ?? undefined,
    tags: toStringArray(project.tags),
    created_at: createdAt ?? undefined,
    is_kirbycope_media: isKirbycopeMedia ?? undefined,
  };
}

function buildHeaders() {
  const { contentApiToken } = getHygraphRuntimeConfig();
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };

  if (contentApiToken) {
    headers.Authorization = `Bearer ${contentApiToken}`;
  }

  return headers;
}

export function getHygraphConfig() {
  const { contentApiUrl, contentApiToken } = getHygraphRuntimeConfig();

  return {
    hasUrl: Boolean(contentApiUrl),
    hasToken: Boolean(contentApiToken),
  };
}

export async function fetchHygraphProjects(): Promise<Project[]> {
  const { contentApiUrl } = getHygraphRuntimeConfig();

  if (!contentApiUrl) {
    throw new Error("Missing HYGRAPH_CONTENT_API_URL environment variable.");
  }

  const response = await fetch(contentApiUrl, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify({
      query: `
        query Projects {
          projects(orderBy: createdAt_DESC) {
            id
            title
            description
            image {
              url
            }
            imageUrl
            video {
              url
            }
            videoUrl
            videoAutoplay
            technologies
            github
            liveDemo
            featured
            tags
            createdAt
            is_kirbycope_media
            legacySupabaseId
          }
        }
      `,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Hygraph request failed: ${response.status} ${response.statusText} ${errorBody}`,
    );
  }

  const result = await response.json();

  if (result.errors?.length) {
    const message = result.errors
      .map((error: { message?: string }) => error.message ?? "Unknown Hygraph error")
      .join("; ");
    throw new Error(message);
  }

  const projects = result?.data?.projects;

  if (!Array.isArray(projects)) {
    return [];
  }

  return projects.map(normalizeProject);
}
