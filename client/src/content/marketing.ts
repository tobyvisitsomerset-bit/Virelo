import type { Testimonial } from '../components/TestimonialCard.tsx';
import type { PricingPlan } from '../components/PricingCard.tsx';
import type { FaqEntry } from '../components/FaqAccordion.tsx';

export type FeatureIcon = 'audit' | 'analytics' | 'crm' | 'task' | 'automation' | 'ai' | 'website' | 'megaphone' | 'mail';

export const founderStory = {
  body: 'After years spent jumping between dashboards, spreadsheets, marketing platforms and reporting tools, one thing became clear: businesses don’t need more software — they need fewer disconnected systems. Virelo brings everything together in one place, helping businesses save time, reduce costs and make better decisions without the complexity of managing dozens of different tools.',
  credentials: [
    '8+ years in marketing & business operations',
    'Built from real operational challenges, not theory',
    'Founder-led support — direct access, not a queue',
    'Built for businesses juggling too many tools',
  ],
};

export const heroBenefits: string[] = [
  'Save staff hours through automation',
  'Reduce agency and software costs',
  'Improve marketing performance',
  'See all business data in one dashboard',
  'Eliminate repetitive manual tasks',
];

export type OutcomeIcon = 'money' | 'time' | 'growth' | 'unified';

export const painPoints: { title: string; body: string }[] = [
  {
    title: 'Rising software and agency costs',
    body: 'Every extra tool and retainer adds up, often with overlapping functionality you’re paying for twice.',
  },
  {
    title: 'Hours lost to manual reporting',
    body: 'Staff spend hours a week pulling numbers into spreadsheets instead of acting on what they mean.',
  },
  {
    title: 'No single view of performance',
    body: 'Marketing, sales and operations data lives behind five different logins, so it’s hard to see what’s actually working.',
  },
];

export const whyChooseVirelo: { icon: OutcomeIcon; title: string; body: string }[] = [
  {
    icon: 'money',
    title: 'Save Money',
    body: 'Reduce spending on multiple disconnected tools, agencies and manual processes.',
  },
  {
    icon: 'time',
    title: 'Save Staff Time',
    body: 'Automate repetitive tasks that normally consume hours every week.',
  },
  {
    icon: 'growth',
    title: 'Grow Faster',
    body: 'Understand what’s working across marketing, sales and operations with real-time insights.',
  },
  {
    icon: 'unified',
    title: 'One Login for Everything',
    body: 'Bring together social media, analytics, email marketing, websites and AI tools into a single workspace.',
  },
];

export const howItWorksSteps: { title: string; body: string }[] = [
  {
    title: 'Connect your tools',
    body: 'Link the marketing, analytics and business platforms you already use — with official OAuth logins, no API keys required.',
  },
  {
    title: 'Automate the busywork',
    body: 'Let Virelo handle repetitive reporting, admin and content tasks automatically, in the background.',
  },
  {
    title: 'Grow with real insights',
    body: 'See what’s working across marketing, sales and operations, and make faster, better-informed decisions.',
  },
];

export const hubDiagramOutputs: string[] = ['Insights', 'Automation', 'Reporting', 'AI', 'Growth'];

export type UseCaseIcon = 'megaphone' | 'grid' | 'users' | 'automation';

export const useCases: { icon: UseCaseIcon; audience: string; body: string }[] = [
  { icon: 'megaphone', audience: 'Marketing Teams', body: 'Track marketing ROI and campaign performance across every channel.' },
  { icon: 'grid', audience: 'Business Owners', body: 'See your whole business performance in one place, without chasing reports.' },
  { icon: 'users', audience: 'Agencies', body: 'Manage multiple client accounts and reporting from a single platform.' },
  { icon: 'automation', audience: 'Operations Teams', body: 'Automate repetitive processes and free up time for higher-value work.' },
];

export const homeFeatures: { icon: FeatureIcon; title: string; description: string }[] = [
  {
    icon: 'analytics',
    title: 'Campaign reporting & marketing ROI',
    description: 'Track campaign performance and marketing ROI across every channel in one live dashboard.',
  },
  {
    icon: 'megaphone',
    title: 'Social media analytics',
    description: 'Monitor audience engagement and social performance across Facebook, Instagram and more.',
  },
  {
    icon: 'mail',
    title: 'Email marketing performance',
    description: 'See open rates, campaigns sent and subscriber growth without logging into another platform.',
  },
  {
    icon: 'website',
    title: 'Website analytics & audits',
    description: 'Track traffic and search performance, and run structured website audits, all in one place.',
  },
  {
    icon: 'crm',
    title: 'Lead generation insights',
    description: 'Understand where your best leads come from and manage them through to close.',
  },
  {
    icon: 'task',
    title: 'Content planning',
    description: 'Plan, assign and track content and campaigns across your whole team, with visibility for everyone.',
  },
  {
    icon: 'automation',
    title: 'Automation & workflows',
    description: 'Cut the manual admin with workflows that trigger on the events your business already tracks.',
  },
  {
    icon: 'ai',
    title: 'AI-assisted tools',
    description: 'Draft content, summarise reports, and get suggestions grounded in your own business data.',
  },
];

export const integrationLogos: { name: string; slug: string }[] = [
  { name: 'Google Analytics', slug: 'googleanalytics' },
  { name: 'Facebook', slug: 'facebook' },
  { name: 'Instagram', slug: 'instagram' },
  { name: 'Mailchimp', slug: 'mailchimp' },
  { name: 'HubSpot', slug: 'hubspot' },
  { name: 'Shopify', slug: 'shopify' },
  { name: 'YouTube', slug: 'youtube' },
  { name: 'TikTok', slug: 'tiktok' },
  { name: 'Stripe', slug: 'stripe' },
  { name: 'Xero', slug: 'xero' },
];

export type CostStackItem = { label: string; monthlyCost: number };

// Example starting points only — not sourced from any specific
// competitor's current pricing, not verified market data. Used to
// pre-populate CostStackCalculator.tsx's editable rows so the section
// isn't empty on first paint; every value is user-editable there, and the
// component itself repeats the "example, not a quote" disclaimer next to
// the numbers rather than relying on this comment alone.
export const costStackItems: CostStackItem[] = [
  { label: 'Analytics & reporting tool', monthlyCost: 29 },
  { label: 'Social media analytics tool', monthlyCost: 49 },
  { label: 'Email marketing platform', monthlyCost: 35 },
  { label: 'Website & SEO audit tool', monthlyCost: 99 },
  { label: 'CRM & lead tracking tool', monthlyCost: 59 },
  { label: 'Agency/freelancer manual reporting time', monthlyCost: 300 },
];

export const costStackVirelo = { planName: 'Growth', monthlyCost: 149 };

export type TrustIcon = 'shield' | 'lock' | 'audit' | 'users';

export const trustPoints: { icon: TrustIcon; title: string; body: string }[] = [
  {
    icon: 'shield',
    title: 'Tenant isolation',
    body: 'Every business’s data is fully isolated at the database level — no exceptions.',
  },
  {
    icon: 'lock',
    title: 'Encrypted tokens',
    body: 'OAuth access tokens are encrypted at rest, never stored as plain text.',
  },
  {
    icon: 'audit',
    title: 'Full audit trail',
    body: 'Every action — including our own support access — is logged and reviewable.',
  },
  {
    icon: 'users',
    title: 'Approval-only access',
    body: 'Every business is manually reviewed before onboarding — no anonymous sign-ups.',
  },
];

export type HealthCheckOption = { label: string; score: 0 | 1 | 2 | 3 };
export type HealthCheckQuestion = { question: string; gap: string; options: HealthCheckOption[] };

export const healthCheckQuestions: HealthCheckQuestion[] = [
  {
    question: 'How do you track marketing performance across channels?',
    gap: 'No single view of marketing performance',
    options: [
      { label: 'We don’t track it consistently', score: 0 },
      { label: 'Manually, in spreadsheets', score: 1 },
      { label: 'A few separate tools or logins', score: 2 },
      { label: 'One connected dashboard', score: 3 },
    ],
  },
  {
    question: 'How many hours a week does your team spend on manual reporting or admin?',
    gap: 'Too much time lost to manual reporting',
    options: [
      { label: '10+ hours', score: 0 },
      { label: '6–10 hours', score: 1 },
      { label: '3–5 hours', score: 2 },
      { label: 'Under 3 hours', score: 3 },
    ],
  },
  {
    question: 'How many separate marketing or business tools do you currently pay for?',
    gap: 'Paying for too many disconnected tools',
    options: [
      { label: '6 or more', score: 0 },
      { label: '4–5', score: 1 },
      { label: '2–3', score: 2 },
      { label: '1 or fewer', score: 3 },
    ],
  },
  {
    question: 'How often do you review marketing ROI across all channels?',
    gap: 'Not reviewing marketing ROI often enough to catch problems early',
    options: [
      { label: 'Rarely or never', score: 0 },
      { label: 'A few times a year', score: 1 },
      { label: 'Monthly', score: 2 },
      { label: 'Weekly or more', score: 3 },
    ],
  },
  {
    question: 'Do you use automation for repetitive marketing tasks?',
    gap: 'Missing out on automation that could save hours every week',
    options: [
      { label: 'No automation at all', score: 0 },
      { label: 'A little, in one or two places', score: 1 },
      { label: 'Automation in most areas', score: 2 },
      { label: 'Fully automated where it matters', score: 3 },
    ],
  },
  {
    question: 'How confident are you that your team sees the full picture of business performance?',
    gap: 'Limited visibility into overall business performance',
    options: [
      { label: 'Not confident — data is scattered', score: 0 },
      { label: 'Somewhat — we piece it together', score: 1 },
      { label: 'Fairly confident', score: 2 },
      { label: 'Very confident — one clear view', score: 3 },
    ],
  },
];

export type HealthCheckTier = { min: number; label: string; body: string; tone: 'red' | 'amber' | 'emerald' };

export const healthCheckTiers: HealthCheckTier[] = [
  {
    min: 71,
    label: 'Strong foundation',
    body: 'You’re ahead of most businesses — but there’s still room to consolidate and automate further.',
    tone: 'emerald',
  },
  {
    min: 41,
    label: 'Room to grow',
    body: 'You’ve got some of the basics in place, but there are clear gaps costing you time and budget.',
    tone: 'amber',
  },
  {
    min: 0,
    label: 'High risk',
    body: 'You’re likely losing significant time and money to disconnected tools and manual work.',
    tone: 'red',
  },
];

export const testimonials: Testimonial[] = [
  {
    quote: 'Virelo replaced four separate tools for us. Our whole team finally works from the same source of truth.',
    name: 'Alex Morgan',
    role: 'Operations Director',
    company: 'Northfield Group',
  },
  {
    quote: 'We cut hours of manual reporting every week and reinvested that time straight back into campaigns.',
    name: 'Priya Shah',
    role: 'Marketing Director',
    company: 'Coastal Retail Group',
  },
  {
    quote: 'Support Mode is brilliant — we can see exactly what changed and why, every single time.',
    name: 'Daniel Reyes',
    role: 'IT Lead',
    company: 'Harborview Partners',
  },
];

export const pricingPlans: PricingPlan[] = [
  {
    name: 'Starter',
    price: '£49',
    description: 'For small teams getting their operations onto one platform.',
    features: ['Up to 5 team members', 'Core dashboard & activity logs', 'Email support', '1 connected integration'],
  },
  {
    name: 'Growth',
    price: '£149',
    description: 'For growing businesses that need more room and more modules.',
    features: ['Up to 25 team members', 'All Starter features', 'Priority support', 'Unlimited integrations', 'Guided onboarding'],
    highlighted: true,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    description: 'For larger organisations with custom requirements.',
    features: ['Unlimited team members', 'All Growth features', 'Dedicated onboarding', 'Custom modules & SLAs'],
    cta: 'Contact sales',
  },
];

export const faqEntries: FaqEntry[] = [
  {
    question: 'How does Request Access work?',
    answer:
      'Submit the Request Access form with your company details. Our team reviews every request and either approves or rejects it — there is no public self-registration anywhere on Virelo.',
  },
  {
    question: 'What happens after my request is approved?',
    answer:
      'We create your organisation and send your administrator an invitation by email. Once activated, your admin can invite the rest of your team and walk through a guided setup.',
  },
  {
    question: 'Can I control what each team member can see?',
    answer:
      'Yes. Tenant Admins manage their own organisation and users, while Tenant Users only see the areas and modules made available to them.',
  },
  {
    question: 'Is the Toolkit included?',
    answer:
      'The Toolkit and other business modules are being brought into Virelo as optional modules you can enable per organisation. Reach out if you want to know what is available today.',
  },
  {
    question: 'How is my data kept separate from other businesses?',
    answer:
      'Every organisation on Virelo is a fully isolated tenant. Data access is scoped at the platform level so one organisation can never see another’s information.',
  },
  {
    question: 'What does Support Mode mean for my data?',
    answer:
      'If our team ever needs to help troubleshoot something in your account, we enter a logged Support Mode session with a stated reason. Every action taken is recorded and visible to you in Support History.',
  },
  {
    question: 'Can I change plans later?',
    answer: 'Yes — plans can be changed at any time from your Billing page, or by contacting your account manager.',
  },
  {
    question: 'Do you offer a free trial?',
    answer: 'New organisations begin in a trial period as part of onboarding. Talk to us via Request Access for current trial terms.',
  },
];
