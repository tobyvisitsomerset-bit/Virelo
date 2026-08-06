import { Fragment, useEffect, useState } from 'react';
import { api, type EmailLogEntry } from '../../lib/api.ts';
import { StatusBadge } from '../../components/StatusBadge.tsx';
import { Button } from '../../components/Button.tsx';

const URL_PATTERN = /(https?:\/\/[^\s]+)/g;

function BodyWithLinks({ text }: { text: string }) {
  const parts = text.split(URL_PATTERN);
  return (
    <>
      {parts.map((part, i) =>
        URL_PATTERN.test(part) ? (
          <a key={i} href={part} target="_blank" rel="noreferrer" className="break-all text-brand-600 underline hover:text-brand-700">
            {part}
          </a>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

export default function Emails() {
  const [emails, setEmails] = useState<EmailLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  useEffect(() => {
    api
      .listEmails()
      .then((result) => setEmails(result.emails))
      .finally(() => setLoading(false));
  }, []);

  function firstLink(text: string): string | null {
    const match = text.match(URL_PATTERN);
    return match ? match[0] : null;
  }

  async function copyLink(email: EmailLogEntry) {
    const link = firstLink(email.bodyText);
    if (!link) return;
    await navigator.clipboard.writeText(link);
    setCopiedId(email.id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink-900">Emails</h1>
      <p className="mt-1 text-sm text-ink-500">
        Every email the system has attempted to send — including the full content, so you can see exactly what a
        consumer receives (and grab a link straight from here) even if real delivery isn't set up yet.
      </p>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-ink-100 bg-white shadow-card">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-b border-ink-100 text-ink-500">
              <th className="px-5 py-3 font-medium">When</th>
              <th className="px-5 py-3 font-medium">To</th>
              <th className="px-5 py-3 font-medium">Subject</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium" />
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {loading && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-ink-400">
                  Loading…
                </td>
              </tr>
            )}
            {!loading && emails.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-ink-400">
                  No emails have been sent yet.
                </td>
              </tr>
            )}
            {emails.map((email) => (
              <Fragment key={email.id}>
                <tr>
                  <td className="px-5 py-4 text-ink-500">{new Date(email.createdAt).toLocaleString()}</td>
                  <td className="px-5 py-4 text-ink-700">{email.toEmail}</td>
                  <td className="px-5 py-4 text-ink-900">{email.subject}</td>
                  <td className="px-5 py-4">
                    <StatusBadge status={email.status} />
                  </td>
                  <td className="px-5 py-4">
                    <Button
                      size="md"
                      variant="ghost"
                      onClick={() => setExpandedId(expandedId === email.id ? null : email.id)}
                      className="!px-3 !py-1.5 !text-xs"
                    >
                      {expandedId === email.id ? 'Hide' : 'View'}
                    </Button>
                  </td>
                </tr>
                {expandedId === email.id && (
                  <tr>
                    <td colSpan={5} className="bg-ink-50 px-5 py-4">
                      <pre className="whitespace-pre-wrap break-words rounded-lg bg-white p-4 font-sans text-sm text-ink-700 shadow-sm">
                        <BodyWithLinks text={email.bodyText} />
                      </pre>
                      {firstLink(email.bodyText) && (
                        <Button size="md" variant="ghost" onClick={() => copyLink(email)} className="mt-3 !px-3 !py-1.5 !text-xs">
                          {copiedId === email.id ? 'Copied!' : 'Copy link'}
                        </Button>
                      )}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
