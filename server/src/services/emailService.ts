import { desc } from 'drizzle-orm';
import { db } from '../db/client.js';
import { emails } from '../db/schema.js';
import { config } from '../config.js';

export type SendEmailInput = {
  to: string;
  subject: string;
  bodyText: string;
  templateKey?: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
};

async function sendViaResend(input: SendEmailInput): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: config.resendFromEmail,
      to: input.to,
      subject: input.subject,
      text: input.bodyText,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    return { ok: false, error: `Resend ${res.status}: ${body}` };
  }
  return { ok: true };
}

// Sends through Resend when RESEND_API_KEY is configured; otherwise falls
// back to logging + persisting only, so local dev never needs real
// credentials. Either way every send is recorded in `emails` — a delivery
// failure degrades to a logged `failed` row rather than breaking whatever
// action triggered the email (e.g. approving an access request should
// still succeed even if the invite email bounces).
export async function sendEmail(input: SendEmailInput): Promise<void> {
  console.log(`[email] to=${input.to} subject="${input.subject}"\n${input.bodyText}`);

  let status: 'sent' | 'failed' = 'sent';
  if (config.resendApiKey) {
    const result = await sendViaResend(input);
    if (!result.ok) {
      console.error(`[email] Resend delivery failed: ${result.error}`);
      status = 'failed';
    }
  }

  await db.insert(emails).values({
    toEmail: input.to,
    subject: input.subject,
    bodyText: input.bodyText,
    templateKey: input.templateKey,
    relatedEntityType: input.relatedEntityType,
    relatedEntityId: input.relatedEntityId,
    status,
    sentAt: status === 'sent' ? new Date() : null,
  });
}

// Lets a Platform Owner see exactly what a consumer would receive — and
// grab the invite link straight from the body — without needing real email
// delivery configured or having to dig through server logs.
export async function listRecentEmails(limit = 50) {
  return db.select().from(emails).orderBy(desc(emails.id)).limit(limit);
}
