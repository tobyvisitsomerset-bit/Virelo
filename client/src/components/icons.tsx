import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

const base = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export function AuditIcon(props: IconProps) {
  return (
    <svg {...base} className="h-6 w-6" {...props}>
      <path d="M9 3h6a1 1 0 011 1v1H8V4a1 1 0 011-1z" />
      <rect x="5" y="5" width="14" height="16" rx="2" />
      <path d="M9 11l2 2 4-4" />
    </svg>
  );
}

export function AnalyticsIcon(props: IconProps) {
  return (
    <svg {...base} className="h-6 w-6" {...props}>
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </svg>
  );
}

export function CrmIcon(props: IconProps) {
  return (
    <svg {...base} className="h-6 w-6" {...props}>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
      <circle cx="17" cy="7" r="2.3" />
      <path d="M15.2 12.2c2.4.4 4.3 2.5 4.3 5" />
    </svg>
  );
}

export function TaskIcon(props: IconProps) {
  return (
    <svg {...base} className="h-6 w-6" {...props}>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8 12l2.5 2.5L16 9" />
    </svg>
  );
}

export function AutomationIcon(props: IconProps) {
  return (
    <svg {...base} className="h-6 w-6" {...props}>
      <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z" />
    </svg>
  );
}

export function AiIcon(props: IconProps) {
  return (
    <svg {...base} className="h-6 w-6" {...props}>
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function WebsiteIcon(props: IconProps) {
  return (
    <svg {...base} className="h-6 w-6" {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 4 6 4 9s-1.5 6.4-4 9c-2.5-2.6-4-6-4-9s1.5-6.4 4-9z" />
    </svg>
  );
}

export function ShieldIcon(props: IconProps) {
  return (
    <svg {...base} className="h-6 w-6" {...props}>
      <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

export function PuzzleIcon(props: IconProps) {
  return (
    <svg {...base} className="h-6 w-6" {...props}>
      <path d="M9 4h4a1 1 0 011 1v2.2a1.8 1.8 0 003.5.7 1.8 1.8 0 013.5.7V12a1 1 0 01-1 1h-2.2a1.8 1.8 0 00-.7 3.5 1.8 1.8 0 01-.7 3.5H12a1 1 0 01-1-1v-2.2a1.8 1.8 0 00-3.5-.7 1.8 1.8 0 01-3.5-.7V12a1 1 0 011-1h2.2a1.8 1.8 0 00.7-3.5A1.8 1.8 0 018 5V5a1 1 0 011-1z" />
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg {...base} className="h-5 w-5" {...props}>
      <path d="M5 12l5 5 9-11" />
    </svg>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <svg {...base} className="h-5 w-5" {...props}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <svg {...base} className="h-5 w-5" {...props}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function HomeIcon(props: IconProps) {
  return (
    <svg {...base} className="h-5 w-5" {...props}>
      <path d="M4 11l8-7 8 7" />
      <path d="M6 10v10h12V10" />
    </svg>
  );
}

export function UsersIcon(props: IconProps) {
  return (
    <svg {...base} className="h-5 w-5" {...props}>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
      <circle cx="17" cy="7" r="2.3" />
      <path d="M15.2 12.2c2.4.4 4.3 2.5 4.3 5" />
    </svg>
  );
}

export function PlugIcon(props: IconProps) {
  return (
    <svg {...base} className="h-5 w-5" {...props}>
      <path d="M9 3v5M15 3v5M6 8h12l-1 5a5 5 0 01-10 0l-1-5z" />
      <path d="M12 17v4" />
    </svg>
  );
}

export function GridIcon(props: IconProps) {
  return (
    <svg {...base} className="h-5 w-5" {...props}>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </svg>
  );
}

export function ActivityIcon(props: IconProps) {
  return (
    <svg {...base} className="h-5 w-5" {...props}>
      <path d="M3 12h4l2-7 4 14 2-7h6" />
    </svg>
  );
}

export function LifeBuoyIcon(props: IconProps) {
  return (
    <svg {...base} className="h-5 w-5" {...props}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="3.5" />
      <path d="M6.3 6.3l3.3 3.3M17.7 6.3l-3.3 3.3M6.3 17.7l3.3-3.3M17.7 17.7l-3.3-3.3" />
    </svg>
  );
}

export function CreditCardIcon(props: IconProps) {
  return (
    <svg {...base} className="h-5 w-5" {...props}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18" />
      <path d="M7 15h4" />
    </svg>
  );
}

export function GearIcon(props: IconProps) {
  return (
    <svg {...base} className="h-5 w-5" {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 13a7.97 7.97 0 000-2l2-1.5-2-3.5-2.4.5a8 8 0 00-1.7-1L14.7 3h-4l-.6 2.5a8 8 0 00-1.7 1l-2.4-.5-2 3.5L5.6 11a7.97 7.97 0 000 2l-2 1.5 2 3.5 2.4-.5a8 8 0 001.7 1l.6 2.5h4l.6-2.5a8 8 0 001.7-1l2.4.5 2-3.5-2-1.5z" />
    </svg>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <svg {...base} className="h-3.5 w-3.5" {...props}>
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}
