const fs = require('fs');
const path = require('path');

const {
  Client,
  ManagementAPIClient,
  RelationalFieldType,
  SimpleFieldType,
} = require('@hygraph/management-sdk');

const MODEL_API_ID = 'Certificate';
const MODEL_API_ID_PLURAL = 'Certificates';
const MODEL_DISPLAY_NAME = 'Certificate';
const CONTENT_TYPE_NAME = 'Certificate';

const FIELD_DEFINITIONS = [
  {
    apiId: 'slug',
    displayName: 'Slug',
    kind: 'simple',
    required: true,
    unique: true,
    type: SimpleFieldType.String,
  },
  {
    apiId: 'legacyId',
    displayName: 'Legacy ID',
    kind: 'simple',
    unique: true,
    type: SimpleFieldType.String,
  },
  {
    apiId: 'title',
    displayName: 'Title',
    kind: 'simple',
    required: true,
    type: SimpleFieldType.String,
  },
  {
    apiId: 'issuer',
    displayName: 'Issuer',
    kind: 'simple',
    type: SimpleFieldType.String,
    isList: true,
  },
  {
    apiId: 'issueDate',
    displayName: 'Issue Date',
    kind: 'simple',
    type: SimpleFieldType.Date,
  },
  {
    apiId: 'description',
    displayName: 'Description',
    kind: 'simple',
    type: SimpleFieldType.String,
    formRenderer: 'GCMS_MULTI_LINE',
  },
  {
    apiId: 'image',
    displayName: 'Image',
    kind: 'asset',
    isList: true,
  },
  {
    apiId: 'imageUrl',
    displayName: 'Image URL',
    kind: 'simple',
    type: SimpleFieldType.String,
  },
  {
    apiId: 'imageUrls',
    displayName: 'Image URLs',
    kind: 'simple',
    type: SimpleFieldType.String,
    isList: true,
  },
  {
    apiId: 'images',
    displayName: 'Images',
    kind: 'simple',
    type: SimpleFieldType.String,
    isList: true,
  },
  {
    apiId: 'imageAssets',
    displayName: 'Image Assets',
    kind: 'asset',
    isList: true,
  },
  {
    apiId: 'technologies',
    displayName: 'Technologies',
    kind: 'simple',
    type: SimpleFieldType.String,
    isList: true,
  },
  {
    apiId: 'credentialUrl',
    displayName: 'Credential URL',
    kind: 'simple',
    type: SimpleFieldType.String,
  },
  {
    apiId: 'featured',
    displayName: 'Featured',
    kind: 'simple',
    type: SimpleFieldType.Boolean,
  },
  {
    apiId: 'tags',
    displayName: 'Tags',
    kind: 'simple',
    type: SimpleFieldType.String,
    isList: true,
  },
];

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

  const attemptedFiles = [];

  for (const envFile of envFiles) {
    const fullPath = path.join(repoRoot, envFile);
    attemptedFiles.push(fullPath);
    parseEnvFile(fullPath);
  }

  for (const envFile of envFiles) {
    const fullPath = path.join(__dirname, envFile);
    attemptedFiles.push(fullPath);
    parseEnvFile(fullPath);
  }

  const debug =
    process.env.HYGRAPH_PROVISION_DEBUG === '1' || process.env.DEBUG === '1';

  if (debug) {
    const existingFiles = attemptedFiles.filter((p) => fs.existsSync(p));
    console.log('[hygraph:provision-certificates] Env file scan:');
    console.log(
      existingFiles.length
        ? existingFiles.map((p) => `  - found: ${p}`).join('\n')
        : '  - (no env files found in expected locations)',
    );
  }
}

loadEnvironmentVariables();

function getEnvValue(primaryName, fallbackNames = []) {
  for (const name of [primaryName, ...fallbackNames]) {
    const value = process.env[name];
    if (typeof value === 'string' && value.trim() !== '') {
      return value.trim();
    }
  }

  return undefined;
}

function buildGraphqlHeaders(token) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

async function fetchGraphql(endpoint, token, query) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: buildGraphqlHeaders(token),
    body: JSON.stringify({ query }),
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
    const errorBody = payload ? JSON.stringify(payload) : rawBody;
    throw new Error(
      `GraphQL request failed: ${response.status} ${response.statusText} ${errorBody}`,
    );
  }

  if (payload?.errors?.length) {
    const message = payload.errors
      .map((error) => error.message || 'Unknown Hygraph error')
      .join('; ');
    throw new Error(message);
  }

  return payload?.data ?? {};
}

function normalizeFieldName(field) {
  return typeof field === 'string' ? field.trim() : '';
}

async function inspectCertificateSchema(endpoint, token) {
  try {
    const data = await fetchGraphql(
      endpoint,
      token,
      `
        query CertificateSchema {
          __type(name: "${CONTENT_TYPE_NAME}") {
            name
            fields {
              name
            }
          }
        }
      `,
    );

    const certificateType = data.__type;
    const fieldNames = new Set(
      Array.isArray(certificateType?.fields)
        ? certificateType.fields
            .map((field) => normalizeFieldName(field?.name))
            .filter(Boolean)
        : [],
    );

    return {
      exists: Boolean(certificateType),
      fieldNames,
    };
  } catch (error) {
    const debug =
      process.env.HYGRAPH_PROVISION_DEBUG === '1' || process.env.DEBUG === '1';
    if (debug) {
      console.warn(
        '[hygraph:provision-certificates] Schema inspection failed, continuing with optimistic provisioning:',
        error && error.message ? error.message : error,
      );
    }

    return {
      exists: false,
      fieldNames: new Set(),
    };
  }
}

function scheduleModelChanges(client, schemaState) {
  const { exists, fieldNames } = schemaState;

  if (!exists) {
    client.createModel({
      apiId: MODEL_API_ID,
      apiIdPlural: MODEL_API_ID_PLURAL,
      displayName: MODEL_DISPLAY_NAME,
      description: 'Portfolio certificates synced from Hygraph',
    });
  }

  for (const field of FIELD_DEFINITIONS) {
    if (fieldNames.has(field.apiId)) {
      continue;
    }

    if (field.kind === 'asset') {
      client.createRelationalField({
        apiId: field.apiId,
        displayName: field.displayName,
        parentApiId: MODEL_API_ID,
        type: RelationalFieldType.Asset,
        isList: field.isList,
        reverseField: {
          apiId: `${field.apiId}Certificate`,
          modelApiId: 'Asset',
          displayName: `${field.displayName} Certificate`,
          isUnidirectional: true,
        },
      });
      continue;
    }

    client.createSimpleField({
      apiId: field.apiId,
      displayName: field.displayName,
      modelApiId: MODEL_API_ID,
      type: field.type,
      isRequired: field.required,
      isList: field.isList,
      isUnique: field.unique,
      formRenderer: field.formRenderer,
    });
  }
}

function resolveHygraphConfig() {
  const contentApiUrl = getEnvValue('HYGRAPH_CONTENT_API_URL', [
    'HYGRAPH_ENDPOINT',
    'HYGRAPH_MANAGEMENT_API_URL',
  ]);
  const managementApiUrl = getEnvValue('HYGRAPH_MANAGEMENT_API_URL', [
    'HYGRAPH_ENDPOINT',
  ]);
  const managementToken = getEnvValue('HYGRAPH_MANAGEMENT_TOKEN', [
    'HYGRAPH_MIGRATION_TOKEN',
    'hygraph_managemnts_token',
  ]);
  const environmentId = getEnvValue('HYGRAPH_ENVIRONMENT_ID');

  return {
    contentApiUrl,
    managementApiUrl,
    managementToken,
    environmentId,
  };
}

async function main() {
  const { contentApiUrl, managementApiUrl, managementToken, environmentId } =
    resolveHygraphConfig();
  const migrationName = `provision-certificates-model-${Date.now()}`;

  const missingEnvVars = [
    contentApiUrl ? null : 'HYGRAPH_CONTENT_API_URL',
    managementToken ? null : 'HYGRAPH_MANAGEMENT_TOKEN',
  ].filter(Boolean);

  const debug =
    process.env.HYGRAPH_PROVISION_DEBUG === '1' || process.env.DEBUG === '1';

  if (debug) {
    console.log('[hygraph:provision-certificates] Required env presence:');
    console.log(
      [
        `  - HYGRAPH_CONTENT_API_URL: ${contentApiUrl ? 'present' : 'missing'}`,
        `  - HYGRAPH_MANAGEMENT_TOKEN: ${managementToken ? 'present' : 'missing'}`,
        `  - HYGRAPH_ENVIRONMENT_ID: ${environmentId ? 'present' : 'missing'}`,
      ].join('\n'),
    );
  }

  if (missingEnvVars.length > 0) {
    console.error(
      `Missing required environment variables: ${missingEnvVars.join(', ')}`,
    );
    console.error(
      'Tip: put these in .env.hygraph.local (recommended) or .env.local at the repo root.',
    );
    process.exit(1);
  }

  if (typeof contentApiUrl === 'string' && !contentApiUrl.startsWith('http')) {
    console.error(
      'HYGRAPH_CONTENT_API_URL must be a URL (for example https://api-eu-west-2.hygraph.com/v2/your-project-id/master).',
    );
    process.exit(1);
  }

  if (typeof managementToken === 'string' && managementToken.startsWith('http')) {
    console.error(
      'HYGRAPH_MANAGEMENT_TOKEN looks like a URL. It must be a Hygraph Permanent Auth Token, not an endpoint.',
    );
    process.exit(1);
  }

  const schemaState = await inspectCertificateSchema(contentApiUrl, managementToken);

  if (debug) {
    console.log(
      `[hygraph:provision-certificates] Certificate model ${schemaState.exists ? 'already exists' : 'is missing'}.`,
    );
    console.log(
      `[hygraph:provision-certificates] Existing fields: ${Array.from(schemaState.fieldNames).sort().join(', ') || '(none)'}`,
    );
  }

  const client = new Client({
    authToken: managementToken,
    endpoint: contentApiUrl,
    name: migrationName,
  });

  scheduleModelChanges(client, schemaState);

  if (environmentId) {
    const mgmtClient = new ManagementAPIClient(
      contentApiUrl,
      managementApiUrl || contentApiUrl,
      managementToken,
    );
    const result = await mgmtClient.submit({
      data: {
        environmentId,
        name: migrationName,
        changes: client.dryRun().map((migration) => ({
          [migration.operationName]: migration.params,
        })),
      },
    });

    console.log(
      `[hygraph:provision-certificates] Submitted migration ${result.id} with status ${result.status}.`,
    );
    return;
  }

  try {
    const result = await client.run(true);

    if (result.errors) {
      throw new Error(result.errors);
    }

    console.log(
      `[hygraph:provision-certificates] Finished at ${result.finishedAt} with status ${result.status}.`,
    );
  } catch (error) {
    throw new Error(
      `${error && error.message ? error.message : error}. Set HYGRAPH_ENVIRONMENT_ID to bypass environment lookup when the token does not include ENVIRONMENT_READ.`,
    );
  }
}

main().catch((err) => {
  console.error(
    '[hygraph:provision-certificates] Failed:',
    err && err.message ? err.message : err,
  );
  process.exit(1);
});
