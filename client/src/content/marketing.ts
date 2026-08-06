import type { Testimonial } from '../components/TestimonialCard.tsx';
import type { PricingPlan } from '../components/PricingCard.tsx';
import type { FaqEntry } from '../components/FaqAccordion.tsx';

export type FeatureIcon = 'audit' | 'analytics' | 'crm' | 'task' | 'automation' | 'ai';

export const homeFeatures: { icon: FeatureIcon; title: string; description: string }[] = [
  {
    icon: 'audit',
    title: 'Audits & website reviews',
    description: 'Run structured audits across your websites, pages, and content, with issues tracked through to resolution.',
  },
  {
    icon: 'analytics',
    title: 'Analytics & reporting',
    description: 'Bring traffic, engagement, and performance data together in dashboards your whole team can read.',
  },
  {
    icon: 'crm',
    title: 'CRM & customer management',
    description: 'Manage contacts, deals, invoicing, and renewals without leaving the platform.',
  },
  {
    icon: 'task',
    title: 'Task & team management',
    description: 'Assign, track, and close out work across every team, with visibility for admins at a glance.',
  },
  {
    icon: 'automation',
    title: 'Automation & workflows',
    description: 'Cut repetitive admin with workflows that trigger on the events your business already tracks.',
  },
  {
    icon: 'ai',
    title: 'AI-assisted tools',
    description: 'Draft content, summarise reports, and get suggestions grounded in your own business data.',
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
    quote: 'The approval-based onboarding gave us real confidence handing this to our wider marketing team.',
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
