import { config } from '../config.js';

// Generic Anthropic Messages API wrapper, reusable by any future Claude
// feature — raw fetch rather than the @anthropic-ai/sdk package the
// Toolkit used, matching Virelo's existing house style (every integration
// provider — GA4, Facebook, Xero — talks to its API via fetch, never an
// SDK). Returns null on any failure (missing key, network error, bad
// response) rather than throwing, so callers just check for null and
// surface a friendly error — same contract the Toolkit's version used.

export function isClaudeEnabled(): boolean {
  return Boolean(config.anthropicApiKey);
}

export type AskClaudeInput = { systemPrompt: string; userPrompt: string; maxTokens?: number };

export async function askClaude({ systemPrompt, userPrompt, maxTokens = 700 }: AskClaudeInput): Promise<string | null> {
  if (!config.anthropicApiKey) return null;

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.anthropicApiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: config.claudeModel,
        max_tokens: maxTokens,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as { content?: { type: string; text?: string }[] };
    const text = data.content?.find((block) => block.type === 'text')?.text;
    return text ?? null;
  } catch {
    return null;
  }
}
