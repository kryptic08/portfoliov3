# Hygraph Projects Setup

Use a single `Project` model in Hygraph for the portfolio projects page.

## What is already connected

- The app now reads project data from Hygraph through [lib/hygraph.ts](lib/hygraph.ts).
- The public projects route at [app/api/projects/route.ts](app/api/projects/route.ts) is Hygraph-backed.
- The app treats project writes as read-only; create/edit/delete should happen in Hygraph.

## Automated model provisioning

You can create the Hygraph model from this repo with the management SDK script:

```bash
npm run hygraph:provision-projects
```

That script expects:

- `HYGRAPH_MANAGEMENT_TOKEN` - a Hygraph permanent auth token with schema permissions
- `HYGRAPH_CONTENT_API_URL` - the Hygraph Content API endpoint for the target project/environment
- `HYGRAPH_ENVIRONMENT_ID` - optional, but required if the token does not include `ENVIRONMENT_READ`
- It also accepts the compatibility aliases `HYGRAPH_MIGRATION_TOKEN`, `HYGRAPH_ENDPOINT`, `HYGRAPH_MANAGEMENT_API_URL`, `hygraph_managemnts_token`, and `Hygpah_managemen_api_url`.

The script creates the `Project` model and the fields required by the app.
It looks for env vars in this order: the existing process environment, then `.env.hygraph.local` (recommended), then `.env.local`, `.env`, `.env.production`, and `.env.development` in the repo root, then the same files next to the script.
Before it schedules any schema changes, the script introspects the current schema and skips fields that already exist. That makes reruns safer and prevents duplicate-model failures when you only need to add missing fields.
If `HYGRAPH_ENVIRONMENT_ID` is set, the script submits the migration directly and avoids the SDK environment lookup path that requires `ENVIRONMENT_READ`.

To debug env loading without printing secrets, set `HYGRAPH_PROVISION_DEBUG=1`.

## Supabase migration

To move the current Supabase project rows into Hygraph, run:

```bash
npm run hygraph:migrate-projects
```

That migration:

- reads projects from Supabase through the REST API
- preserves the existing media URLs in `imageUrl` and `videoUrl`
- keeps `image` and `video` available for future Hygraph asset uploads
- upserts by `legacySupabaseId` so reruns do not create duplicates
- publishes each migrated entry so the app can read it immediately
- requires a Hygraph token with `create` and `publish` permissions on the `Project` model for the `DRAFT` stage

## Important limitation

Hygraph model creation is handled separately through the provisioning script above. The app itself only reads content from the existing Hygraph model.

If you do not want to run the script, you can still create the model manually in the Hygraph schema UI and keep using the same content API settings.

## Environment variables

- `HYGRAPH_CONTENT_API_URL` - Hygraph Content API endpoint for the project model.
- `HYGRAPH_CONTENT_API_TOKEN` - Optional bearer token if the API is private.

## Suggested schema

Model: `Project`

- `title` - Single line text, required
- `description` - Multi-line text, required
- `image` - Asset relation, optional
- `video` - Asset relation, optional
- `videoAutoplay` - Boolean, optional
- `technologies` - List of strings, optional
- `github` - URL field, optional
- `liveDemo` - URL field, optional
- `featured` - Boolean, optional
- `tags` - List of strings, optional
- `is_kirbycope_media` - Boolean, optional
- `createdAt` - DateTime, optional

## Notes

- The app normalizes Hygraph data into the existing portfolio `Project` shape.
- The current implementation treats Hygraph as read-only for project content.
- Add new projects in Hygraph and the `/projects` page will reflect them after the next request.
