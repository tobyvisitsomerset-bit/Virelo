import { db } from '../db/client.js';
import { emails } from '../db/schema.js';

export type SendEmailInput = {
  to: string;
  subject: string;
  bodyText: string;
  templateKey?: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
};

// No real provider wired up yet (see config.resendApiKey — unset for now).
// Every "send" logs to the console and persists a row in `emails` so the
// content (including invite links, during development) is inspectable
// without an inbox. Swapping in a real provider later only touches this
// function — every call site stays the same.
export async function sendEmail(input: SendEmailInput): Promise<void> {
  console.log(`[email] to=${input.to} subject="${input.subject}"\n${input.bodyText}`);
  await db.insert(emails).values({
    toEmail: input.to,
    subject: input.subject,
    bodyText: input.bodyText,
    templateKey: input.templateKey,
    relatedEntityType: input.relatedEntityType,
    relatedEntityId: input.relatedEntityId,
    status: 'sent',
    sentAt: new Date(),
  });
}
