# Hygraph Certificates Setup

Use a single `Certificate` model in Hygraph for the portfolio certificates page.

## What is connected

- The app reads certificate data from Hygraph through [lib/hygraph.ts](lib/hygraph.ts).
- The public certificates route at [app/api/certificates/route.ts](app/api/certificates/route.ts) is Hygraph-backed.
- The app treats certificate writes as read-only; create/edit/delete should happen in Hygraph.
- [data/certificates.ts](data/certificates.ts) remains as the migration source and fallback if Hygraph is unavailable.

## Automated model provisioning

Create or update the Hygraph model from this repo with:

```bash
npm run hygraph:provision-certificates
```

That script expects:

- `HYGRAPH_MANAGEMENT_TOKEN` - a Hygraph permanent auth token with schema permissions
- `HYGRAPH_CONTENT_API_URL` - the Hygraph Content API endpoint for the target project/environment
- `HYGRAPH_ENVIRONMENT_ID` - optional, but required if the token does not include `ENVIRONMENT_READ`
- It also accepts the compatibility aliases `HYGRAPH_MIGRATION_TOKEN`, `HYGRAPH_ENDPOINT`, `HYGRAPH_MANAGEMENT_API_URL`, and `hygraph_managemnts_token`.

The script creates the `Certificate` model and skips fields that already exist, so reruns are safe when only missing fields need to be added.

To debug env loading without printing secrets, set `HYGRAPH_PROVISION_DEBUG=1`.

## Static data migration

Move the current certificates from [data/certificates.ts](data/certificates.ts) into Hygraph with:

```bash
npm run hygraph:migrate-certificates
```

That migration:

- reads the existing static certificate data from the repo
- preserves the current `/certificates/*.png` image paths in `imageUrl`, `imageUrls`, and `images` when those fields exist
- upserts by `slug`, using the current certificate `id`, so reruns do not create duplicates
- publishes each migrated entry so the app can read it immediately
- requires a Hygraph token with `create` and `publish` permissions on the `Certificate` model for the `DRAFT` and `PUBLISHED` stages

## Environment variables

- `HYGRAPH_CONTENT_API_URL` - Hygraph Content API endpoint for the certificate model.
- `HYGRAPH_CONTENT_API_TOKEN` - Bearer token for private Content API reads and migration writes. If the Hygraph API permissions are private, the `/api/certificates` route returns `403 not allowed` without this value.
- `HYGRAPH_MANAGEMENT_TOKEN` - Can be used by the migration as a fallback write token when `HYGRAPH_CONTENT_API_TOKEN` is unavailable.

## Suggested schema

Model: `Certificate`

- `slug` - Single line text, required, unique. Use the current route id, for example `cybersecurity-foundations`.
- `legacyId` - Single line text, unique. Also stores the old local id for compatibility.
- `title` - Single line text, required.
- `issuer` - List of strings.
- `issueDate` - Date.
- `description` - Multi-line text.
- `image` - Asset relation list for Hygraph-uploaded certificate images.
- `imageUrl` - Single image URL or public path.
- `imageUrls` - List of image URLs or public paths.
- `images` - Backward-compatible list of image URLs or public paths.
- `imageAssets` - Backward-compatible Asset relation list.
- `technologies` - List of strings.
- `credentialUrl` - URL or single line text.
- `featured` - Boolean.
- `tags` - List of strings.

## Notes

- The app normalizes Hygraph data into the existing `Certificate` UI shape.
- If `image` or `imageAssets` has assets, the app uses those URLs first; otherwise it uses `imageUrl`, `imageUrls`, or `images`.
- The static migration now inspects the existing `Certificate` model and adapts list values to scalar fields when needed, so it can run against manually-created models as well as the provisioned schema.
- New Hygraph entries must be published before they appear on the portfolio.
- Add or update future certificates in Hygraph and the `/certificates` page will reflect them after the next request/cache refresh.
