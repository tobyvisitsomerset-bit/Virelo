import type { Testimonial } from '../components/TestimonialCard.tsx';
import type { PricingPlan } from '../components/PricingCard.tsx';
import type { FaqEntry } from '../components/FaqAccordion.tsx';

export type FeatureIcon = 'audit' | 'analytics' | 'crm' | 'task' | 'automation' | 'ai' | 'website' | 'megaphone' | 'mail';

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
