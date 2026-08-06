import { useState } from 'react';

const SIZE_CLASSES = { sm: 'h-6 w-6 rounded-lg p-1', md: 'h-10 w-10 rounded-xl p-2' };
const TEXT_SIZE_CLASSES = { sm: 'h-6 w-6 rounded-lg text-xs', md: 'h-10 w-10 rounded-xl text-sm' };

// Served from Simple Icons' own CDN (cdn.simpleicons.org) — no bundled
// dependency. Falls back to a plain monogram badge if there's no slug for
// this provider, or if the image fails to load for any reason.
export function BrandIcon({ name, slug, size = 'md' }: { name: string; slug?: string; size?: 'sm' | 'md' }) {
  const [failed, setFailed] = useState(false);

  if (!slug || failed) {
    return (
      <div className={`flex shrink-0 items-center justify-center bg-ink-100 font-semibold text-ink-500 ${TEXT_SIZE_CLASSES[size]}`}>
        {name.charAt(0)}
      </div>
    );
  }

  return (
    <div className={`flex shrink-0 items-center justify-center bg-ink-50 ${SIZE_CLASSES[size]}`}>
      <img
        src={`https://cdn.simpleicons.org/${slug}`}
        alt=""
        className="h-full w-full object-contain"
        onError={() => setFailed(true)}
      />
    </div>
  );
}
