import { useState } from 'react';
import { ChevronDownIcon } from './icons.tsx';

export type FaqEntry = { question: string; answer: string };

function FaqItem({ entry, defaultOpen = false }: { entry: FaqEntry; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-ink-100 py-5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-4 text-left"
        aria-expanded={open}
      >
        <span className="text-base font-semibold text-ink-900">{entry.question}</span>
        <ChevronDownIcon className={`h-5 w-5 shrink-0 text-ink-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <p className="mt-3 text-sm leading-relaxed text-ink-500">{entry.answer}</p>}
    </div>
  );
}

export function FaqAccordion({ items }: { items: FaqEntry[] }) {
  return (
    <div className="divide-y-0">
      {items.map((entry, i) => (
        <FaqItem key={entry.question} entry={entry} defaultOpen={i === 0} />
      ))}
    </div>
  );
}
