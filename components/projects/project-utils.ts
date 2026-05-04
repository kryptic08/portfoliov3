import type { Project } from "@/types/project";

export function hasValidUrl(url: unknown): boolean {
  if (typeof url !== "string") {
    return false;
  }

  const trimmed = url.trim();
  return trimmed.length > 0;
}

export function fixUrl(url: string): string {
  if (!url) {
    return url;
  }

  if (url.startsWith("data:") || url.startsWith("/")) {
    return url;
  }

  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    if (url.startsWith("//")) {
      return `https:${url}`;
    }

    return `https://${url}`;
  }

  return url;
}

export function getProjectImage(project: Project): string | undefined {
  return project.imageUrl ?? project.image ?? undefined;
}

export function getProjectVideo(project: Project): string | undefined {
  return project.videoUrl ?? project.video ?? undefined;
}
