# Virelo

Virelo is a multi-tenant business operations SaaS platform: a public marketing site, an approval-gated Request
Access flow, a platform administration dashboard, and a per-business tenant dashboard. Access is never
self-serve — every business is reviewed and approved by a Platform Owner before a tenant is created.

This repo is the **SaaS shell only**. It is a standalone project, separate from the existing
[Visit Somerset Digital Toolkit](../visit-somerset-digital-toolkit) — the Toolkit will eventually be wired in as
one of several optional modules a tenant can enable, but that integration hasn't started yet.

## Stack

- **Server**: Node (ESM) + Express 4 + TypeScript, [Drizzle ORM](https://orm.drizzle.team/) over PostgreSQL.
- **Client**: React 18 + Vite + React Router 6 + Tailwind, TypeScript.
- **Auth**: custom HMAC-signed session cookie (no JWT, no session store), `scrypt` password hashing.
- **Deployment**: single Railway service — Express serves the pre-built client as static files alongside `/api/*`.

## Architecture at a glance

- **Three route namespaces**, each with its own auth boundary, mounted once in `server/src/index.ts`:
  - `/api/public/*` — no auth (marketing site data, login, Request Access, invitation accept).
  - `/api/platform/*` — `platform_owner` only.
  - `/api/tenant/*` — `tenant_admin` / `tenant_user`, or a `platform_owner` with an active Support Mode session.
    `requireTenantScope` (`server/src/middleware/requireTenantScope.ts`) is the single place `req.tenantId` gets
    set — every tenant-scoped service function takes `tenantId` as its first argument, so a route can't
    accidentally query across tenants.
- **Support Mode**: a Platform Owner can enter a logged, reason-required session against a tenant
  (`support_sessions` table) to help troubleshoot. Every action taken while in that session is attributed in
  `activity_logs` via a `support_session_id` FK — both the platform admin and the tenant can review exactly what
  happened and why (`Support sessions` / `Support history` pages).
- **Modules & integrations are foundations only** in this phase — the schema and toggle UI exist
  (`modules`, `tenant_modules`, `integrations` tables), but nothing is actually wired up to a real provider yet.

See `server/src/db/schema.ts` for the full data model.

## Local development

Requires Node ≥22.5 and a Postgres database.

```bash
# server
cd server
cp .env.example .env   # fill in DATABASE_URL, PLATFORM_OWNER_EMAIL, PLATFORM_OWNER_BOOTSTRAP_PASSWORD
npm install
npm run dev             # tsx watch, runs pending migrations on boot

# client (separate terminal)
cd client
npm install
npm run dev              # Vite dev server on :5173, proxies /api to :4000
```

On first boot, if no `platform_owner` account exists yet and `PLATFORM_OWNER_EMAIL` /
`PLATFORM_OWNER_BOOTSTRAP_PASSWORD` are set, the server creates that one account automatically — there is no
other way to create a Platform Owner (no public registration exists anywhere in the app). This bootstrap is
idempotent and safe to leave configured permanently.

### Useful server scripts

- `npm run dev` — watch mode, migrates + seeds module catalog and subscription plans on boot.
- `npm run seed` — manually re-run the Platform Owner bootstrap + catalog seeds.
- `npm run db:generate` — generate a new Drizzle migration after editing `db/schema.ts`.
- `npm run db:migrate` — apply pending migrations without starting the server.
- `npm run build` — type-check and compile to `dist/`.

## Deployment

Railway project `virelo` (separate from the Toolkit's Railway project) with a Postgres plugin attached. Root
`package.json`'s `build`/`start` scripts build both `client` and `server` and run the compiled server, which
serves the built client — this is exactly what `railway.json` invokes. See `server/.env.example` for the
required environment variables in production (Railway injects `DATABASE_URL` automatically once the Postgres
plugin is attached).
