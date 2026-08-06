import { eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { subscriptionPlans, tenantSubscriptions } from '../db/schema.js';

export async function listPlans() {
  return db.select().from(subscriptionPlans).where(eq(subscriptionPlans.isActive, true));
}

export async function getPlanById(id: string) {
  const [row] = await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.id, id));
  return row ?? null;
}

export async function getSubscriptionForTenant(tenantId: string) {
  const [row] = await db
    .select({
      id: tenantSubscriptions.id,
      status: tenantSubscriptions.status,
      currentPeriodStart: tenantSubscriptions.currentPeriodStart,
      currentPeriodEnd: tenantSubscriptions.currentPeriodEnd,
      trialEndsAt: tenantSubscriptions.trialEndsAt,
      plan: subscriptionPlans,
    })
    .from(tenantSubscriptions)
    .innerJoin(subscriptionPlans, eq(tenantSubscriptions.planId, subscriptionPlans.id))
    .where(eq(tenantSubscriptions.tenantId, tenantId));
  return row ?? null;
}

// Placeholder billing — no real payment processing. Assigning a plan just
// records the choice with a nominal one-month period, so both dashboards
// have something real to display before Stripe/Chargebee (or similar)
// gets wired in later.
export async function assignPlanToTenant(tenantId: string, planId: string) {
  const now = new Date();
  const periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  const [row] = await db
    .insert(tenantSubscriptions)
    .values({ tenantId, planId, status: 'active', currentPeriodStart: now, currentPeriodEnd: periodEnd })
    .onConflictDoUpdate({
      target: tenantSubscriptions.tenantId,
      set: { planId, status: 'active', currentPeriodStart: now, currentPeriodEnd: periodEnd },
    })
    .returning();
  return row;
}

export async function seedSubscriptionPlans() {
  const plans = [
    {
      key: 'starter',
      name: 'Starter',
      priceCents: 4900,
      billingPeriod: 'monthly',
      features: ['Up to 5 team members', 'Core dashboard & activity logs', 'Email support', '1 connected integration'],
    },
    {
      key: 'growth',
      name: 'Growth',
      priceCents: 14900,
      billingPeriod: 'monthly',
      features: ['Up to 25 team members', 'All Starter features', 'Priority support', 'Unlimited integrations', 'Guided onboarding'],
    },
    {
      key: 'enterprise',
      name: 'Enterprise',
      priceCents: 0,
      billingPeriod: 'custom',
      features: ['Unlimited team members', 'All Growth features', 'Dedicated onboarding', 'Custom modules & SLAs'],
    },
  ];

  for (const plan of plans) {
    await db.insert(subscriptionPlans).values(plan).onConflictDoNothing({ target: subscriptionPlans.key });
  }
}
