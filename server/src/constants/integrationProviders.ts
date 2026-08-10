// Provider catalog — presentational metadata only (name, description,
// category, logo). Whether a provider actually supports real OAuth connect
// is derived from integrations/registry.ts (whether a provider config is
// registered there), not stored here — see integrationService.ts's
// `readiness` field. Keeping that single-sourced is the whole point of the
// Integration Engine: a provider's OAuth capability lives in exactly one
// place, not duplicated across a catalog flag and a registry entry that
// could drift out of sync.
// `iconSlug` is a simpleicons.org slug (served from cdn.simpleicons.org,
// no bundled dependency) — omitted where that brand has no icon there,
// in which case the client falls back to a monogram badge.
//
// Category names double as the tenant portal's "Toolkit" section names
// (client/src/lib/integrationCategories.ts) — a connected integration's
// category is what unlocks that Toolkit section, so these strings are
// user-facing, not just internal grouping labels.
export type IntegrationCategory =
  | 'Website & Analytics'
  | 'Social Media'
  | 'Email Marketing'
  | 'CRM & Leads'
  | 'E-commerce'
  | 'Payments & Revenue'
  | 'Finance'
  | 'Productivity'
  | 'Bookings';

export const INTEGRATION_PROVIDERS = [
  // Website & Analytics
  { key: 'ga4', name: 'Google Analytics 4', description: 'Traffic and engagement analytics.', category: 'Website & Analytics', iconSlug: 'googleanalytics' },
  { key: 'searchconsole', name: 'Google Search Console', description: 'Search performance and indexing.', category: 'Website & Analytics', iconSlug: 'googlesearchconsole' },
  { key: 'clarity', name: 'Microsoft Clarity', description: 'Heatmaps and session recordings.', category: 'Website & Analytics', iconSlug: undefined },
  { key: 'ahrefs', name: 'Ahrefs', description: 'SEO and backlink analysis.', category: 'Website & Analytics', iconSlug: undefined },
  { key: 'semrush', name: 'Semrush', description: 'SEO, content, and competitor research.', category: 'Website & Analytics', iconSlug: 'semrush' },

  // Social Media
  { key: 'facebook', name: 'Facebook Pages', description: 'Page stats and post performance.', category: 'Social Media', iconSlug: 'facebook' },
  { key: 'instagram', name: 'Instagram', description: 'Account stats and post performance.', category: 'Social Media', iconSlug: 'instagram' },
  { key: 'linkedin', name: 'LinkedIn', description: 'Company page stats and posts.', category: 'Social Media', iconSlug: undefined },
  { key: 'tiktok', name: 'TikTok', description: 'Account stats and video performance.', category: 'Social Media', iconSlug: 'tiktok' },
  { key: 'x', name: 'X', description: 'Post stats and engagement.', category: 'Social Media', iconSlug: 'x' },
  { key: 'youtube', name: 'YouTube', description: 'Channel and video analytics.', category: 'Social Media', iconSlug: 'youtube' },

  // Email Marketing
  { key: 'mailchimp', name: 'Mailchimp', description: 'Email marketing and automation.', category: 'Email Marketing', iconSlug: 'mailchimp' },
  { key: 'mailerlite', name: 'MailerLite', description: 'Email marketing and campaigns.', category: 'Email Marketing', iconSlug: undefined },
  { key: 'brevo', name: 'Brevo', description: 'Email, SMS, and marketing automation.', category: 'Email Marketing', iconSlug: 'brevo' },
  { key: 'constantcontact', name: 'Constant Contact', description: 'Email marketing and campaigns.', category: 'Email Marketing', iconSlug: undefined },

  // CRM & Leads
  { key: 'hubspot', name: 'HubSpot', description: 'CRM, marketing, and sales.', category: 'CRM & Leads', iconSlug: 'hubspot' },
  { key: 'salesforce', name: 'Salesforce', description: 'CRM and sales pipeline.', category: 'CRM & Leads', iconSlug: undefined },
  { key: 'zoho', name: 'Zoho', description: 'CRM and business apps.', category: 'CRM & Leads', iconSlug: 'zoho' },

  // E-commerce
  { key: 'shopify', name: 'Shopify', description: 'Store, orders, and products.', category: 'E-commerce', iconSlug: 'shopify' },
  { key: 'woocommerce', name: 'WooCommerce', description: 'Store, orders, and products.', category: 'E-commerce', iconSlug: 'woocommerce' },

  // Payments & Revenue
  { key: 'stripe', name: 'Stripe', description: 'Payments and subscriptions.', category: 'Payments & Revenue', iconSlug: 'stripe' },

  // Finance
  { key: 'xero', name: 'Xero', description: 'Accounting and invoicing.', category: 'Finance', iconSlug: 'xero' },

  // Productivity
  { key: 'microsoft365', name: 'Microsoft 365', description: 'Email, calendar, and files.', category: 'Productivity', iconSlug: undefined },
  { key: 'googleworkspace', name: 'Google Workspace', description: 'Email, calendar, and files.', category: 'Productivity', iconSlug: undefined },
  { key: 'teams', name: 'Microsoft Teams', description: 'Notifications and messages.', category: 'Productivity', iconSlug: undefined },
  { key: 'slack', name: 'Slack', description: 'Notifications and messages.', category: 'Productivity', iconSlug: undefined },

  // Bookings
  { key: 'bookingcom', name: 'Booking.com', description: 'Reservations and listings.', category: 'Bookings', iconSlug: 'bookingdotcom' },
  { key: 'airbnb', name: 'Airbnb', description: 'Reservations and listings.', category: 'Bookings', iconSlug: 'airbnb' },
  { key: 'expedia', name: 'Expedia', description: 'Reservations and listings.', category: 'Bookings', iconSlug: 'expedia' },
  { key: 'tripadvisor', name: 'Tripadvisor', description: 'Reviews and listings.', category: 'Bookings', iconSlug: 'tripadvisor' },
  { key: 'eventbrite', name: 'Eventbrite', description: 'Events and ticketing.', category: 'Bookings', iconSlug: undefined },
] as const satisfies readonly {
  key: string;
  name: string;
  description: string;
  category: IntegrationCategory;
  iconSlug: string | undefined;
}[];

export type IntegrationProviderKey = (typeof INTEGRATION_PROVIDERS)[number]['key'];
