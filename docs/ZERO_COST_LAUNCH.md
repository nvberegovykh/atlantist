# Zero-Cost Launch Plan

**Goal:** make the complete Atlantist server-backed workspace usable with no recurring hosting spend, without deleting or risking the current database.

## Current state in the repository

`render.yaml` currently declares the web service, Redis/Key Value service and Postgres database with `plan: free`. The full application is an Express server backed by Postgres. The GitHub Pages site is only a static preview and cannot host the API, database, authentication, Wallt server routes or collaboration WebSocket server.

The login route at `/app` requires an authenticated session by default. The application already has a server-supported anonymous session flow (`POST /api/auth/init`) and guest bypass (`/app?guest=1`); the login page now exposes that route so a user can enter the full application without first configuring email delivery.

## Why not make Cloud Run the default

Cloud Run has a meaningful always-free request-based allowance, but Google requires an active billing account to use the Free Tier. Usage above the free limits on a paid billing account is billable. It is not an appropriate default for a user who requires a hard no-spend setup unless billing and spend controls are deliberately accepted.

## Recommended no-recurring-cost beta topology

| Layer | Target | Reason / limit |
|---|---|---|
| Application server | Render Free Web Service | Runs the existing Express app with minimal code changes; sleeps after 15 minutes idle and has monthly included instance-hour limits |
| PostgreSQL | Neon Free | Avoids Render's 30-day Free Postgres expiration; current Free offer lists 1 GB/project and 100 CU-hours/month/project |
| Redis | Optional / omitted for a single instance | Wallt session store already has an in-process fallback; memory cache degrades to no-op; rate limiting now has an in-process fallback |
| Static landing/docs | GitHub Pages | Already deployed; keep separate from the authenticated full application |
| Email | Optional for first launch | Guest mode works without email. Magic-link sign-in needs a configured email proxy or Resend key and a verified sender domain |
| AI | Optional / provider-dependent | Wallt's model calls require an API key and incur provider usage costs unless a separately funded/free provider is configured |

This is a low-traffic beta configuration, not a production availability guarantee. Render Free services can sleep/restart; Neon Free compute/storage/egress are capped; in-process state is not shared across instances and resets on process restart.

## Data migration — non-destructive order

**Do not remove the existing Render Postgres resource until the restored Neon database is verified.**

1. Confirm access to the current Render database and take a `pg_dump` backup.
2. Create a Neon Free project and database.
3. Restore the backup to Neon using `pg_restore` (or `psql` for a plain SQL dump).
4. Compare schema/migration state and row counts for critical tables: users/app_users, auth_sessions, projects, project_members, BIM elements, graph nodes/edges, curved surfaces, structural records, drawing_sheets and Wallt conversations.
5. Set Render's `DATABASE_URL` to the Neon connection string. Keep the old Render DB untouched during validation.
6. Deploy and verify `/health`, `/api/auth/health`, `/api/auth/db-check`, guest login, project create/open/save, graph persistence, curved-surface persistence, structural analysis, sheet CRUD/PDF export and Wallt behavior.
7. Only after successful verification, remove the old Render Postgres resource from the active blueprint/service configuration.

## Required application environment

- `DATABASE_URL`: required Postgres connection string.
- `NODE_ENV=production`, `PORT`, `CANONICAL_ORIGIN=https://atlantist.cloud`.
- `RESEND_API_KEY` and a verified `EMAIL_FROM`, or `POLSIA_EMAIL_PROXY_URL`, only if magic-link email sign-in is required.
- `OPENAI_API_KEY` (and optional `OPENAI_BASE_URL`) only if Wallt AI model calls are required.
- `REDIS_URL` is optional for a single-instance beta after the in-process fallbacks are used. If omitted, rate limits are per-process and reset on restart; WebSocket collaboration and Wallt ephemeral state are not durable/shared across instances.

Do not paste credentials into GitHub issues, source files or chat. Add secrets through the hosting provider's environment-variable controls.

## What is and is not complete

- [x] Free-tier resource declarations in the existing Render blueprint.
- [x] Guest entry path in the login page (subject to deploying the branch).
- [x] No-Redis in-process rate-limit fallback for a single-instance deployment.
- [x] Explicitly report unavailable email delivery rather than falsely claiming a magic link was sent.
- [ ] Create Neon project and migrate the live database.
- [ ] Set production environment secrets and verify live health/auth/database endpoints.
- [ ] Verify all application engines against the live database and current deployed commit.
- [ ] Confirm custom-domain DNS and deployment target in the hosting dashboard.

The remaining unchecked steps require access to the user's Render and Neon accounts and the live database credentials. They must not be simulated or claimed complete.

## Provider references

- [Render Free instances](https://render.com/docs/free)
- [Render free deployment guide](https://render.com/docs/your-first-deploy)
- [Neon Free plan update (October 2, 2026)](https://neon.com/blog/neon-free-plan-1-gb-per-project)
- [Google Cloud Free Tier requirements](https://docs.cloud.google.com/free/docs/free-cloud-features)
- [Cloud Run pricing and free tier](https://cloud.google.com/run/pricing)
