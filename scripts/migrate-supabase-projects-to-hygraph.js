const fs = require('fs');
const path = require('path');

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return;
  }

  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const separatorIndex = line.indexOf('=');
    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    if (!key || process.env[key]) {
      continue;
    }

    let value = line.slice(separatorIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    process.env[key] = value;
  }
}

function loadEnvironmentVariables() {
  const repoRoot = path.resolve(__dirname, '..');
  const envFiles = [
    '.env.hygraph.local',
    '.env.local',
    '.env',
    '.env.production',
    '.env.development',
  ];

  for (const envFile of envFiles) {
    parseEnvFile(path.join(repoRoot, envFile));
  }

  for (const envFile of envFiles) {
    parseEnvFile(path.join(__dirname, envFile));
  }
}

loadEnvironmentVariables();

function getEnvValue(...names) {
  for (const name of names) {
    const value = process.env[name];
    if (typeof value === 'string' && value.trim() !== '') {
      return value.trim();
    }
  }

  return '';
}

function toStringArray(value) {
  if (Array.isArray(value)) {
    return value.filter((entry) => typeof entry === 'string');
  }

  if (typeof value === 'string' && value.trim() !== '') {
    return [value.trim()];
  }

  return [];
}

function normalizeUrl(value) {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

function redact(value) {
  if (!value) {
    return '<<missing>>';
  }

  if (value.length <= 8) {
    return '*'.repeat(value.length);
  }

  return `${value.slice(0, 4)}...${value.slice(-4)}`;
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  const rawBody = await response.text();
  let payload = null;
  if (rawBody) {
    try {
      payload = JSON.parse(rawBody);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const message = payload ? JSON.stringify(payload) : rawBody;
    throw new Error(`Request failed: ${response.status} ${response.statusText} ${message}`);
  }

  return payload;
}

async function fetchGraphql(endpoint, token, query, variables = {}) {
  const payload = await fetchJson(endpoint, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: JSON.stringify({ query, variables }),
  });

  if (payload?.errors?.length) {
    const message = payload.errors
      .map((error) => error.message || 'Unknown GraphQL error')
      .join('; ');
    throw new Error(message);
  }

  return payload?.data ?? {};
}

async function fetchSupabaseProjects(supabaseUrl, serviceKey) {
  const rows = [];
  const pageSize = 100;
  let offset = 0;

  while (true) {
    const url =
      `${supabaseUrl}/rest/v1/projects?select=*&order=created_at.asc.nullslast,id.asc` +
      `&limit=${pageSize}&offset=${offset}`;
    const data = await fetchJson(url, {
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
      },
    });

    if (!Array.isArray(data) || data.length === 0) {
      break;
    }

    rows.push(...data);
    if (data.length < pageSize) {
      break;
    }

    offset += pageSize;
  }

  return rows;
}

function normalizeSupabaseProject(project) {
  const image = normalizeUrl(project.image);
  const video = normalizeUrl(project.video);
  const liveDemo = normalizeUrl(project.liveDemo ?? project.live_demo);

  return {
    legacySupabaseId: String(project.id),
    title: project.title ?? 'Untitled Project',
    description: project.description ?? '',
    imageUrl: image,
    videoUrl: video,
    videoAutoplay: Boolean(project.videoAutoplay),
    technologies: toStringArray(project.technologies),
    github: normalizeUrl(project.github),
    liveDemo,
    featured: Boolean(project.featured),
    tags: toStringArray(project.tags),
    is_kirbycope_media: Boolean(project.is_kirbycope_media),
    created_at: project.created_at ?? null,
  };
}

function buildProjectInput(project) {
  const data = {
    legacySupabaseId: project.legacySupabaseId,
    title: project.title,
    description: project.description,
    videoAutoplay: project.videoAutoplay,
    technologies: project.technologies,
    github: project.github,
    liveDemo: project.liveDemo,
    featured: project.featured,
    tags: project.tags,
    is_kirbycope_media: project.is_kirbycope_media,
  };

  if (project.imageUrl) {
    data.imageUrl = project.imageUrl;
  }

  if (project.videoUrl) {
    data.videoUrl = project.videoUrl;
  }

  return data;
}

async function upsertProject(contentApiUrl, token, project) {
  const mutation = `
    mutation UpsertProject($where: ProjectWhereUniqueInput!, $upsert: ProjectUpsertInput!) {
      upsertProject(where: $where, upsert: $upsert) {
        id
        legacySupabaseId
        title
      }
    }
  `;

  const variables = {
    where: {
      legacySupabaseId: project.legacySupabaseId,
    },
    upsert: {
      create: buildProjectInput(project),
      update: buildProjectInput(project),
    },
  };

  try {
    const data = await fetchGraphql(contentApiUrl, token, mutation, variables);
    return data.upsertProject;
  } catch (error) {
    if (String(error && error.message ? error.message : error).includes('permission')) {
      throw new Error(
        'Hygraph rejected the project create/update mutation. The content token needs create and publish permissions for the Project model on the DRAFT/PUBLISHED stages.',
      );
    }

    throw error;
  }
}

async function publishProject(contentApiUrl, token, projectId) {
  const mutation = `
    mutation PublishProject($where: ProjectWhereUniqueInput!) {
      publishProject(where: $where, to: [PUBLISHED]) {
        id
      }
    }
  `;

  await fetchGraphql(contentApiUrl, token, mutation, {
    where: { id: projectId },
  });
}

async function main() {
  const supabaseUrl = getEnvValue('NEXT_PUBLIC_SUPABASE_URL');
  const supabaseServiceKey = getEnvValue('SUPABASE_SERVICE_ROLE_KEY');
  const hygraphContentUrl = getEnvValue(
    'HYGRAPH_CONTENT_API_URL',
    'HYGRAPH_ENDPOINT',
  );
  const hygraphWriteToken = getEnvValue(
    'HYGRAPH_CONTENT_API_TOKEN',
    'HYGRAPH_MANAGEMENT_TOKEN',
    'HYGRAPH_MIGRATION_TOKEN',
    'hygraph_managemnts_token',
  );

  const missing = [
    supabaseUrl ? null : 'NEXT_PUBLIC_SUPABASE_URL',
    supabaseServiceKey ? null : 'SUPABASE_SERVICE_ROLE_KEY',
    hygraphContentUrl ? null : 'HYGRAPH_CONTENT_API_URL',
    hygraphWriteToken ? null : 'HYGRAPH_CONTENT_API_TOKEN or HYGRAPH_MANAGEMENT_TOKEN',
  ].filter(Boolean);

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  console.log('[hygraph:migrate] Source Supabase URL:', redact(supabaseUrl));
  console.log('[hygraph:migrate] Target Hygraph URL:', redact(hygraphContentUrl));

  const projects = await fetchSupabaseProjects(supabaseUrl, supabaseServiceKey);
  if (projects.length === 0) {
    console.log('[hygraph:migrate] No Supabase projects found.');
    return;
  }

  projects.sort((a, b) => {
    const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
    const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
    if (aTime !== bTime) {
      return aTime - bTime;
    }
    return String(a.id).localeCompare(String(b.id));
  });

  let migrated = 0;
  for (const sourceProject of projects) {
    const project = normalizeSupabaseProject(sourceProject);
    const created = await upsertProject(hygraphContentUrl, hygraphWriteToken, project);
    await publishProject(hygraphContentUrl, hygraphWriteToken, created.id);
    migrated += 1;
    console.log(
      `[hygraph:migrate] Migrated ${project.legacySupabaseId}: ${project.title}`,
    );
  }

  console.log(`[hygraph:migrate] Completed ${migrated} project migrations.`);
}

main().catch((err) => {
  console.error('[hygraph:migrate] Failed:', err && err.message ? err.message : err);
  process.exit(1);
});
