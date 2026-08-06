export type Testimonial = {
  quote: string;
  name: string;
  role: string;
  company: string;
};

export function TestimonialCard({ quote, name, role, company }: Testimonial) {
  return (
    <figure className="flex h-full flex-col justify-between rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
      <blockquote className="text-[15px] leading-relaxed text-ink-700">&ldquo;{quote}&rdquo;</blockquote>
      <figcaption className="mt-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-ink-900 text-sm font-semibold text-white">
          {name.charAt(0)}
        </div>
        <div>
          <p className="text-sm font-semibold text-ink-900">{name}</p>
          <p className="text-xs text-ink-500">
            {role} &middot; {company}
          </p>
        </div>
      </figcaption>
    </figure>
  );
}
