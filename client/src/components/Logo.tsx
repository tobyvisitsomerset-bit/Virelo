type LogoProps = {
  variant?: 'dark' | 'light';
  withWordmark?: boolean;
  className?: string;
};

// Inline SVG rendition of the Virelo mark (black/red V) so it scales
// crisply at any size without shipping an image asset.
export function Logo({ variant = 'dark', withWordmark = true, className = '' }: LogoProps) {
  const strokeColor = variant === 'dark' ? '#0B0B0C' : '#FFFFFF';
  const textColor = variant === 'dark' ? 'text-ink-900' : 'text-white';

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 100 100" className="h-8 w-8 shrink-0" aria-hidden="true">
        <path d="M18 22 L48 78 L58 78 L28 22 Z" fill={strokeColor} />
        <path d="M82 22 L58 68 L48 50 L62 22 Z" fill="#E42313" />
      </svg>
      {withWordmark && <span className={`text-lg font-bold tracking-tight ${textColor}`}>VIRELO</span>}
    </span>
  );
}
