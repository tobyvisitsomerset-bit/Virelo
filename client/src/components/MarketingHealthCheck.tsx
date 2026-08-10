import { useState } from 'react';
import { Button } from './Button.tsx';
import { CheckIcon } from './icons.tsx';
import { healthCheckQuestions, healthCheckTiers } from '../content/marketing.ts';

const TONE_CLASSES: Record<'red' | 'amber' | 'emerald', string> = {
  red: 'bg-red-50 text-red-700',
  amber: 'bg-amber-50 text-amber-700',
  emerald: 'bg-emerald-50 text-emerald-700',
};

const MAX_SCORE = healthCheckQuestions.reduce((sum, q) => sum + Math.max(...q.options.map((o) => o.score)), 0);

export function MarketingHealthCheck() {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const allAnswered = healthCheckQuestions.every((_, i) => answers[i] !== undefined);

  function selectAnswer(questionIndex: number, score: number) {
    setAnswers((prev) => ({ ...prev, [questionIndex]: score }));
    setSubmitted(false);
  }

  const totalScore = Object.values(answers).reduce((sum, s) => sum + s, 0);
  const percent = Math.round((totalScore / MAX_SCORE) * 100);
  const tier = healthCheckTiers.find((t) => percent >= t.min) ?? healthCheckTiers[healthCheckTiers.length - 1];
  const gaps = healthCheckQuestions.filter((_, i) => (answers[i] ?? 0) <= 1).map((q) => q.gap);

  return (
    <div className="w-full rounded-3xl border border-ink-100 bg-white p-8 shadow-card lg:p-12">
      <div className="flex flex-col gap-8">
        {healthCheckQuestions.map((q, qi) => (
          <div key={q.question}>
            <p className="text-sm font-semibold text-ink-900">
              {qi + 1}. {q.question}
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {q.options.map((option) => {
                const selected = answers[qi] === option.score;
                return (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => selectAnswer(qi, option.score)}
                    className={`flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${
                      selected
                        ? 'border-brand-500 bg-brand-50 text-brand-700 font-medium'
                        : 'border-ink-200 text-ink-600 hover:border-ink-300 hover:bg-ink-50'
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        selected ? 'border-brand-500 bg-brand-500 text-white' : 'border-ink-300'
                      }`}
                    >
                      {selected && <CheckIcon className="h-2.5 w-2.5" />}
                    </span>
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <Button type="button" size="lg" disabled={!allAnswered} onClick={() => setSubmitted(true)} className="w-fit">
          See my results
        </Button>

        {submitted && allAnswered && (
          <div className="rounded-2xl border border-ink-100 bg-ink-50 p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Your marketing health score</p>
                <p className="mt-1 text-3xl font-bold text-ink-900">{percent}/100</p>
              </div>
              <span className={`rounded-full px-3 py-1.5 text-sm font-semibold ${TONE_CLASSES[tier.tone]}`}>{tier.label}</span>
            </div>
            <p className="mt-3 text-sm text-ink-600">{tier.body}</p>

            {gaps.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Gaps we spotted</p>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {gaps.map((gap) => (
                    <li key={gap} className="flex items-start gap-2 text-sm text-ink-700">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                      {gap}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button to="/request-access" size="md">
                Request access
              </Button>
              <p className="text-xs text-ink-400">
                Want a deeper, expert-level review of your whole strategy? Our Red Team review module goes further — available once you&rsquo;re onboard.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
