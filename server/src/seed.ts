import './loadEnv.js';
import { config } from './config.js';
import { countPlatformOwners, createPlatformOwner } from './services/userService.js';
import { seedModuleCatalog } from './services/moduleService.js';
import { seedSubscriptionPlans } from './services/subscriptionService.js';
import { pool } from './db/client.js';

async function seedPlatformOwner() {
  const existing = await countPlatformOwners();
  if (existing > 0) {
    console.log('A Platform Owner already exists — skipping bootstrap.');
    return;
  }
  if (!config.platformOwnerEmail || !config.platformOwnerBootstrapPassword) {
    console.log('PLATFORM_OWNER_EMAIL / PLATFORM_OWNER_BOOTSTRAP_PASSWORD not set — skipping bootstrap.');
    return;
  }
  const owner = await createPlatformOwner(config.platformOwnerEmail, 'Platform Owner', config.platformOwnerBootstrapPassword);
  console.log(`Bootstrapped Platform Owner: ${owner.email}`);
}

async function main() {
  await seedPlatformOwner();
  await seedModuleCatalog();
  await seedSubscriptionPlans();
  await pool.end();
}

main().catch((err) => {
  console.error('Seed failed', err);
  process.exit(1);
});
