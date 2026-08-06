// Foundation only — no real OAuth/API wiring yet (see plan §"Integrations
// framework"). This is just the catalog of providers a tenant will
// eventually be able to connect; "connect" today just records intent.
export const INTEGRATION_PROVIDERS = [
  { key: 'ga4', name: 'Google Analytics 4', description: 'Traffic and engagement analytics.' },
  { key: 'mailerlite', name: 'MailerLite', description: 'Email marketing and campaigns.' },
  { key: 'xero', name: 'Xero', description: 'Accounting and invoicing.' },
  { key: 'facebook', name: 'Facebook Pages', description: 'Page stats and post performance.' },
  { key: 'instagram', name: 'Instagram', description: 'Account stats and post performance.' },
] as const;

export type IntegrationProviderKey = (typeof INTEGRATION_PROVIDERS)[number]['key'];
