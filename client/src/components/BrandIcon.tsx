import { useState } from 'react';

// Served from Simple Icons' own CDN (cdn.simpleicons.org) — no bundled
// dependency. Falls back to a plain monogram badge if there's no slug for
// this provider, or if the image fails to load for any reason.
export function BrandIcon({ name, slug }: { name: string; slug?: string }) {
  const [failed, setFailed] = useState(false);

  if (!slug || failed) {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-100 text-sm font-semibold text-ink-500">
        {name.charAt(0)}
      </div>
    );
  }

  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-50 p-2">
      <img
        src={`https://cdn.simpleicons.org/${slug}`}
        alt=""
        className="h-full w-full object-contain"
        onError={() => setFailed(true)}
      />
    </div>
  );
}
