// Foundation for most providers — no real OAuth/API wiring yet except
// where noted. `oauthSupported` tells the client whether "Connect" should
// launch a real provider OAuth flow or just show the "coming soon" stub.
// `iconSlug` is a simpleicons.org slug (served from cdn.simpleicons.org,
// no bundled dependency) — omitted where that brand has no icon there,
// in which case the client falls back to a monogram badge.
export type IntegrationCategory =
  | 'Marketing & Website'
  | 'Social Media'
  | 'Email Marketing'
  | 'CRM & Sales'
  | 'Ecommerce'
  | 'Productivity'
  | 'Bookings'
  | 'Accounting';

export const INTEGRATION_PROVIDERS = [
  // Marketing & Website
  { key: 'ga4', name: 'Google Analytics 4', description: 'Traffic and engagement analytics.', category: 'Marketing & Website', iconSlug: 'googleanalytics', oauthSupported: true },
  { key: 'searchconsole', name: 'Google Search Console', description: 'Search performance and indexing.', category: 'Marketing & Website', iconSlug: 'googlesearchconsole', oauthSupported: false },
  { key: 'clarity', name: 'Microsoft Clarity', description: 'Heatmaps and session recordings.', category: 'Marketing & Website', iconSlug: undefined, oauthSupported: false },
  { key: 'ahrefs', name: 'Ahrefs', description: 'SEO and backlink analysis.', category: 'Marketing & Website', iconSlug: undefined, oauthSupported: false },
  { key: 'semrush', name: 'Semrush', description: 'SEO, content, and competitor research.', category: 'Marketing & Website', iconSlug: 'semrush', oauthSupported: false },

  // Social Media
  { key: 'facebook', name: 'Facebook Pages', description: 'Page stats and post performance.', category: 'Social Media', iconSlug: 'facebook', oauthSupported: false },
  { key: 'instagram', name: 'Instagram', description: 'Account stats and post performance.', category: 'Social Media', iconSlug: 'instagram', oauthSupported: false },
  { key: 'linkedin', name: 'LinkedIn', description: 'Company page stats and posts.', category: 'Social Media', iconSlug: undefined, oauthSupported: false },
  { key: 'tiktok', name: 'TikTok', description: 'Account stats and video performance.', category: 'Social Media', iconSlug: 'tiktok', oauthSupported: false },
  { key: 'x', name: 'X', description: 'Post stats and engagement.', category: 'Social Media', iconSlug: 'x', oauthSupported: false },
  { key: 'youtube', name: 'YouTube', description: 'Channel and video analytics.', category: 'Social Media', iconSlug: 'youtube', oauthSupported: false },

  // Email Marketing
  { key: 'mailchimp', name: 'Mailchimp', description: 'Email marketing and automation.', category: 'Email Marketing', iconSlug: 'mailchimp', oauthSupported: false },
  { key: 'mailerlite', name: 'MailerLite', description: 'Email marketing and campaigns.', category: 'Email Marketing', iconSlug: undefined, oauthSupported: false },
  { key: 'brevo', name: 'Brevo', description: 'Email, SMS, and marketing automation.', category: 'Email Marketing', iconSlug: 'brevo', oauthSupported: false },
  { key: 'constantcontact', name: 'Constant Contact', description: 'Email marketing and campaigns.', category: 'Email Marketing', iconSlug: undefined, oauthSupported: false },

  // CRM & Sales
  { key: 'hubspot', name: 'HubSpot', description: 'CRM, marketing, and sales.', category: 'CRM & Sales', iconSlug: 'hubspot', oauthSupported: false },
  { key: 'salesforce', name: 'Salesforce', description: 'CRM and sales pipeline.', category: 'CRM & Sales', iconSlug: undefined, oauthSupported: false },
  { key: 'zoho', name: 'Zoho', description: 'CRM and business apps.', category: 'CRM & Sales', iconSlug: 'zoho', oauthSupported: false },

  // Ecommerce
  { key: 'shopify', name: 'Shopify', description: 'Store, orders, and products.', category: 'Ecommerce', iconSlug: 'shopify', oauthSupported: false },
  { key: 'woocommerce', name: 'WooCommerce', description: 'Store, orders, and products.', category: 'Ecommerce', iconSlug: 'woocommerce', oauthSupported: false },
  { key: 'stripe', name: 'Stripe', description: 'Payments and subscriptions.', category: 'Ecommerce', iconSlug: 'stripe', oauthSupported: false },

  // Productivity
  { key: 'microsoft365', name: 'Microsoft 365', description: 'Email, calendar, and files.', category: 'Productivity', iconSlug: undefined, oauthSupported: false },
  { key: 'googleworkspace', name: 'Google Workspace', description: 'Email, calendar, and files.', category: 'Productivity', iconSlug: undefined, oauthSupported: false },
  { key: 'teams', name: 'Microsoft Teams', description: 'Notifications and messages.', category: 'Productivity', iconSlug: undefined, oauthSupported: false },
  { key: 'slack', name: 'Slack', description: 'Notifications and messages.', category: 'Productivity', iconSlug: undefined, oauthSupported: false },

  // Bookings
  { key: 'bookingcom', name: 'Booking.com', description: 'Reservations and listings.', category: 'Bookings', iconSlug: 'bookingdotcom', oauthSupported: false },
  { key: 'airbnb', name: 'Airbnb', description: 'Reservations and listings.', category: 'Bookings', iconSlug: 'airbnb', oauthSupported: false },
  { key: 'expedia', name: 'Expedia', description: 'Reservations and listings.', category: 'Bookings', iconSlug: 'expedia', oauthSupported: false },
  { key: 'tripadvisor', name: 'Tripadvisor', description: 'Reviews and listings.', category: 'Bookings', iconSlug: 'tripadvisor', oauthSupported: false },
  { key: 'eventbrite', name: 'Eventbrite', description: 'Events and ticketing.', category: 'Bookings', iconSlug: undefined, oauthSupported: false },

  // Accounting (pre-existing, kept from the original catalog)
  { key: 'xero', name: 'Xero', description: 'Accounting and invoicing.', category: 'Accounting', iconSlug: 'xero', oauthSupported: false },
] as const satisfies readonly {
  key: string;
  name: string;
  description: string;
  category: IntegrationCategory;
  iconSlug: string | undefined;
  oauthSupported: boolean;
}[];

export type IntegrationProviderKey = (typeof INTEGRATION_PROVIDERS)[number]['key'];
