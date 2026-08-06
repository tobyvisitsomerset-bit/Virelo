// Foundation for most providers — no real OAuth/API wiring yet except
// where noted. `oauthSupported` tells the client whether "Connect" should
// launch a real provider OAuth flow or just show the "coming soon" stub.
export const INTEGRATION_PROVIDERS = [
  { key: 'ga4', name: 'Google Analytics 4', description: 'Traffic and engagement analytics.', oauthSupported: true },
  { key: 'mailerlite', name: 'MailerLite', description: 'Email marketing and campaigns.', oauthSupported: false },
  { key: 'xero', name: 'Xero', description: 'Accounting and invoicing.', oauthSupported: false },
  { key: 'facebook', name: 'Facebook Pages', description: 'Page stats and post performance.', oauthSupported: false },
  { key: 'instagram', name: 'Instagram', description: 'Account stats and post performance.', oauthSupported: false },
] as const;

export type IntegrationProviderKey = (typeof INTEGRATION_PROVIDERS)[number]['key'];
