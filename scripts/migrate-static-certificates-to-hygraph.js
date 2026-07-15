const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ts = require('typescript');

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
    return value.filter((entry) => typeof entry === 'string' && entry.trim() !== '');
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

function loadStaticCertificates() {
  const filePath = path.resolve(__dirname, '..', 'data', 'certificates.ts');
  const source = fs.readFileSync(filePath, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2019,
      esModuleInterop: true,
    },
    fileName: filePath,
  });

  const transpiledModule = { exports: {} };
  const sandbox = {
    module: transpiledModule,
    exports: transpiledModule.exports,
    require(request) {
      if (request === '@/components/certificates/certificate-grid') {
        return {};
      }

      return require(request);
    },
    console,
  };

  vm.runInNewContext(output.outputText, sandbox, { filename: filePath });
  const loadedCertificates = transpiledModule.exports.certificates;

  if (!Array.isArray(loadedCertificates)) {
    throw new Error('Could not load certificates export from data/certificates.ts.');
  }

  return loadedCertificates;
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

async function fetchCertificateFields(endpoint, token) {
  const data = await fetchGraphql(
    endpoint,
    token,
    `
      query CertificateFields {
        __type(name: "Certificate") {
          fields {
            name
            type {
              ${HYGRAPH_FIELD_TYPE_SELECTION}
            }
          }
        }
      }
    `,
  );

  const fields = data?.__type?.fields;
  return new Map(
    Array.isArray(fields)
      ? fields
          .filter((field) => typeof field?.name === 'string' && field.name.trim() !== '')
          .map((field) => [field.name, field])
      : [],
  );
}

function isListField(field) {
  let type = field?.type;
  while (type) {
    if (type.kind === 'LIST') {
      return true;
    }

    type = type.ofType;
  }

  return false;
}

function getNamedTypeName(field) {
  let type = field?.type;
  while (type) {
    if (type.name) {
      return type.name;
    }

    type = type.ofType;
  }

  return '';
}

function joinListForScalar(value) {
  return toStringArray(value).join(', ');
}

function adaptValueForField(field, value) {
  if (value === undefined || value === null) {
    return value;
  }

  if (isListField(field)) {
    return Array.isArray(value) ? value : [value];
  }

  if (Array.isArray(value)) {
    return joinListForScalar(value);
  }

  return value;
}

function normalizeCertificate(certificate) {
  const images = toStringArray(certificate.image);

  return {
    slug: certificate.id,
    legacyId: certificate.id,
    title: certificate.title ?? 'Untitled Certificate',
    issuer: toStringArray(certificate.issuer),
    issueDate: certificate.issueDate,
    description: certificate.description ?? '',
    imageUrl: images[0] ?? null,
    imageUrls: images,
    images,
    technologies: toStringArray(certificate.technologies),
    credentialUrl: normalizeUrl(certificate.credentialUrl),
    featured: Boolean(certificate.featured),
    tags: toStringArray(certificate.tags),
  };
}

function setField(data, fieldsByName, fieldName, value) {
  const field = fieldsByName.get(fieldName);
  if (!field) {
    return;
  }

  const namedType = getNamedTypeName(field);
  if (namedType === 'Asset') {
    return;
  }

  const adaptedValue = adaptValueForField(field, value);
  if (adaptedValue !== undefined && adaptedValue !== null) {
    data[fieldName] = adaptedValue;
  }
}

function buildCertificateInput(certificate, fieldsByName) {
  const candidateData = {
    slug: certificate.slug,
    legacyId: certificate.legacyId,
    title: certificate.title,
    issuer: certificate.issuer,
    issueDate: certificate.issueDate,
    description: certificate.description,
    imageUrls: certificate.imageUrls,
    images: certificate.images,
    technologies: certificate.technologies,
    featured: certificate.featured,
    tags: certificate.tags,
  };

  if (certificate.imageUrl) {
    candidateData.imageUrl = certificate.imageUrl;
  }

  if (certificate.credentialUrl) {
    candidateData.credentialUrl = certificate.credentialUrl;
  }

  const data = {};
  for (const [fieldName, value] of Object.entries(candidateData)) {
    setField(data, fieldsByName, fieldName, value);
  }

  return data;
}

async function upsertCertificate(contentApiUrl, token, certificate, fieldsByName) {
  const mutation = `
    mutation UpsertCertificate($where: CertificateWhereUniqueInput!, $upsert: CertificateUpsertInput!) {
      upsertCertificate(where: $where, upsert: $upsert) {
        id
        slug
        title
      }
    }
  `;

  const variables = {
    where: {
      slug: certificate.slug,
    },
    upsert: {
      create: buildCertificateInput(certificate, fieldsByName),
      update: buildCertificateInput(certificate, fieldsByName),
    },
  };

  try {
    const data = await fetchGraphql(contentApiUrl, token, mutation, variables);
    return data.upsertCertificate;
  } catch (error) {
    if (String(error && error.message ? error.message : error).includes('permission')) {
      throw new Error(
        'Hygraph rejected the certificate create/update mutation. The content token needs create and publish permissions for the Certificate model on the DRAFT/PUBLISHED stages.',
      );
    }

    throw error;
  }
}

async function publishCertificate(contentApiUrl, token, certificateId) {
  const mutation = `
    mutation PublishCertificate($where: CertificateWhereUniqueInput!) {
      publishCertificate(where: $where, to: [PUBLISHED]) {
        id
      }
    }
  `;

  await fetchGraphql(contentApiUrl, token, mutation, {
    where: { id: certificateId },
  });
}

async function main() {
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
    hygraphContentUrl ? null : 'HYGRAPH_CONTENT_API_URL',
    hygraphWriteToken ? null : 'HYGRAPH_CONTENT_API_TOKEN or HYGRAPH_MANAGEMENT_TOKEN',
  ].filter(Boolean);

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  console.log('[hygraph:migrate-certificates] Target Hygraph URL:', redact(hygraphContentUrl));

  const fieldsByName = await fetchCertificateFields(hygraphContentUrl, hygraphWriteToken);
  if (!fieldsByName.has('slug')) {
    throw new Error(
      'The Hygraph Certificate model is missing the required unique slug field. Run npm run hygraph:provision-certificates before migrating.',
    );
  }

  const certificates = loadStaticCertificates().map(normalizeCertificate);
  if (certificates.length === 0) {
    console.log('[hygraph:migrate-certificates] No static certificates found.');
    return;
  }
  console.log(
    `[hygraph:migrate-certificates] Found ${certificates.length} static certificates.`,
  );

  certificates.sort((a, b) => {
    const aTime = a.issueDate ? new Date(a.issueDate).getTime() : 0;
    const bTime = b.issueDate ? new Date(b.issueDate).getTime() : 0;
    if (aTime !== bTime) {
      return aTime - bTime;
    }
    return a.slug.localeCompare(b.slug);
  });

  let migrated = 0;
  for (const certificate of certificates) {
    const created = await upsertCertificate(
      hygraphContentUrl,
      hygraphWriteToken,
      certificate,
      fieldsByName,
    );
    await publishCertificate(hygraphContentUrl, hygraphWriteToken, created.id);
    migrated += 1;
    console.log(
      `[hygraph:migrate-certificates] Migrated ${certificate.slug}: ${certificate.title}`,
    );
  }

  console.log(`[hygraph:migrate-certificates] Completed ${migrated} certificate migrations.`);
}

main().catch((err) => {
  console.error(
    '[hygraph:migrate-certificates] Failed:',
    err && err.message ? err.message : err,
  );
  process.exit(1);
});
