import './loadEnv.js';

import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { runMigrations } from './db/migrate.js';
import { seedModuleCatalog } from './services/moduleService.js';
import { seedSubscriptionPlans } from './services/subscriptionService.js';
import { requireAuth } from './middleware/requireAuth.js';
import { requireRole } from './middleware/requireRole.js';
import { requireTenantScope } from './middleware/requireTenantScope.js';
import publicRouter from './routes/public/index.js';
import platformRouter from './routes/platform/index.js';
import tenantRouter from './routes/tenant/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

// Railway terminates TLS at its edge and forwards plain HTTP internally —
// trusting the proxy makes req.secure reflect the real client-facing
// protocol so the auth cookie's Secure flag is set correctly in production
// without breaking local HTTP dev/testing.
app.set('trust proxy', 1);

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true, name: 'Virelo API' }));

// Three namespaces, three auth contexts, middleware applied once per
// namespace here rather than per-route — a new route file under
// routes/tenant/* can't accidentally ship without tenant scoping.
app.use('/api/public', publicRouter);
app.use('/api/platform', requireAuth, requireRole('platform_owner'), platformRouter);
// requireRole here just rules out garbage roles — requireTenantScope is the
// real gate: tenant_admin/tenant_user resolve their own tenant, and
// platform_owner only gets through with an active Support Mode session.
app.use('/api/tenant', requireAuth, requireRole('tenant_admin', 'tenant_user', 'platform_owner'), requireTenantScope, tenantRouter);

// In production the client is pre-built and served by this same process
// (single Railway service). In local dev the client instead runs on its own
// Vite dev server, proxying /api here, so this is skipped when the build
// output doesn't exist.
const clientDistPath = path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

app.use((err: Error, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

async function start() {
  await runMigrations();
  await seedModuleCatalog();
  await seedSubscriptionPlans();
  app.listen(config.port, () => {
    console.log(`Virelo API listening on http://localhost:${config.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
