import type { Project } from "@/types/project";
import type { Certificate } from "@/components/certificates/certificate-grid";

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

type HygraphCertificate = {
  id?: string;
  slug?: string | null;
  legacyId?: string | null;
  title?: string | null;
  issuer?: string[] | string | null;
  issueDate?: string | null;
  description?: string | null;
  image?: string[] | string | HygraphAsset[] | HygraphAsset | null;
  imageUrl?: string | null;
  imageUrls?: string[] | string | null;
  images?: string[] | string | null;
  imageAssets?: HygraphAsset[] | HygraphAsset | null;
  technologies?: string[] | string | null;
  credentialUrl?: string | null;
  featured?: boolean | null;
  tags?: string[] | string | null;
};

type HygraphConfig = {
  contentApiUrl: string;
  contentApiToken: string;
};

type HygraphFieldType = {
  kind?: string;
  name?: string | null;
  ofType?: HygraphFieldType | null;
};

type HygraphModelField = {
  name?: string;
  type?: HygraphFieldType | null;
};

const HYGRAPH_FIELD_TYPE_SELECTION = `
  kind
  name
  ofType {
    kind
    name
    ofType {
      kind
      name
      ofType {
        kind
        name
        ofType {
          kind
          name
          ofType {
            kind
            name
          }
        }
      }
    }
  }
`;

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

function toAssetUrls(
  value: string[] | string | HygraphAsset[] | HygraphAsset | null | undefined,
) {
  if (typeof value === "string") {
    return value.trim() ? [value.trim()] : [];
  }

  if (Array.isArray(value)) {
    return value
      .map((asset) => (typeof asset === "string" ? asset : asset?.url))
      .filter((url): url is string => typeof url === "string" && url !== "");
  }

  const url = toAssetUrl(value);
  return url ? [url] : [];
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

function normalizeCertificate(certificate: HygraphCertificate): Certificate {
  const imageAssetUrls = [
    ...toAssetUrls(certificate.image),
    ...toAssetUrls(certificate.imageAssets),
  ];
  const imageStringUrls = [
    ...toStringArray(certificate.imageUrl),
    ...toStringArray(certificate.imageUrls),
    ...toStringArray(certificate.images),
  ];
  const imageUrls = imageAssetUrls.length > 0 ? imageAssetUrls : imageStringUrls;

  return {
    id: certificate.slug ?? certificate.legacyId ?? certificate.id ?? "",
    title: certificate.title ?? "Untitled Certificate",
    issuer: toStringArray(certificate.issuer),
    issueDate: certificate.issueDate ?? "",
    description: certificate.description ?? "",
    image:
      imageUrls.length > 1
        ? imageUrls
        : imageUrls.length === 1
          ? imageUrls[0]
          : undefined,
    technologies: toStringArray(certificate.technologies),
    credentialUrl: certificate.credentialUrl ?? undefined,
    featured: Boolean(certificate.featured),
    tags: toStringArray(certificate.tags),
  };
}

function getNamedTypeName(type: HygraphFieldType | null | undefined): string {
  if (!type) {
    return "";
  }

  return type.name ?? getNamedTypeName(type.ofType);
}

const modelFieldsCache = new Map<string, Map<string, HygraphModelField & { name: string }>>();

async function fetchHygraphModelFields(modelName: string) {
  if (modelFieldsCache.has(modelName)) {
    return modelFieldsCache.get(modelName)!;
  }

  const { contentApiUrl } = getHygraphRuntimeConfig();

  const response = await fetch(contentApiUrl, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify({
      query: `
        query ModelFields($name: String!) {
          __type(name: $name) {
            fields {
              name
              type {
                ${HYGRAPH_FIELD_TYPE_SELECTION}
              }
            }
          }
        }
      `,
      variables: {
        name: modelName,
      },
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Hygraph schema request failed: ${response.status} ${response.statusText} ${errorBody}`,
    );
  }

  const result = await response.json();

  if (result.errors?.length) {
    const message = result.errors
      .map((error: { message?: string }) => error.message ?? "Unknown Hygraph error")
      .join("; ");
    throw new Error(message);
  }

  const fields = result?.data?.__type?.fields;

  const fieldMap = new Map(
    Array.isArray(fields)
      ? fields
          .filter(
            (field: HygraphModelField): field is HygraphModelField & { name: string } =>
              typeof field?.name === "string",
          )
          .map((field: HygraphModelField & { name: string }) => [field.name, field])
      : [],
  );

  if (fieldMap.size > 0) {
    modelFieldsCache.set(modelName, fieldMap);
  }

  return fieldMap;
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

export async function fetchHygraphCertificates(): Promise<Certificate[]> {
  const { contentApiUrl } = getHygraphRuntimeConfig();

  if (!contentApiUrl) {
    throw new Error("Missing HYGRAPH_CONTENT_API_URL environment variable.");
  }

  const fields = await fetchHygraphModelFields("Certificate");
  if (fields.size === 0) {
    throw new Error("Hygraph Certificate model is missing or has no readable fields.");
  }

  const optionalSelections: Record<string, string> = {
    slug: "slug",
    legacyId: "legacyId",
    title: "title",
    issuer: "issuer",
    issueDate: "issueDate",
    description: "description",
    imageUrl: "imageUrl",
    imageUrls: "imageUrls",
    images: "images",
    imageAssets: "imageAssets { url }",
    technologies: "technologies",
    credentialUrl: "credentialUrl",
    featured: "featured",
    tags: "tags",
  };
  const selections = [
    "id",
    ...Object.entries(optionalSelections)
      .filter(([fieldName]) => fields.has(fieldName))
      .map(([, selection]) => selection),
  ].join("\n            ");
  const imageField = fields.get("image");
  const imageTypeName = getNamedTypeName(imageField?.type);
  const imageSelection = fields.has("image")
    ? imageTypeName === "Asset"
      ? "image { url }"
      : "image"
    : "";
  const finalSelections = [selections, imageSelection].filter(Boolean).join("\n            ");
  const orderBy = fields.has("issueDate") ? "issueDate_DESC" : "createdAt_DESC";

  const response = await fetch(contentApiUrl, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify({
      query: `
        query Certificates {
          certificates(orderBy: ${orderBy}) {
            ${finalSelections}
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

  const certificates = result?.data?.certificates;

  if (!Array.isArray(certificates)) {
    return [];
  }

  return certificates.map(normalizeCertificate);
}
