function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export const config = {
  port: Number(process.env.PORT) || 4000,
  databaseUrl: required('DATABASE_URL'),
  platformOwnerEmail: process.env.PLATFORM_OWNER_EMAIL,
  platformOwnerBootstrapPassword: process.env.PLATFORM_OWNER_BOOTSTRAP_PASSWORD,
  resendApiKey: process.env.RESEND_API_KEY,
  // Where the client app is reachable from a browser — used to build links
  // in emails (invitations, etc). In production the client is served from
  // this same process, so this is just this service's own public URL.
  appUrl: process.env.APP_URL || 'http://localhost:5173',
};
