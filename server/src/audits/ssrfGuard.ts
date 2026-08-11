import dns from 'node:dns/promises';
import net from 'node:net';

// The Toolkit's crawler never needed this — it was a single admin-operated
// tool crawling one known site (Visit Somerset's own domain). Virelo's
// audit crawler accepts an arbitrary URL from any tenant and fetches it
// server-side, so without this guard a malicious tenant could point an
// audit at http://169.254.169.254/... (cloud instance metadata),
// http://localhost:4000/..., or another internal Railway service and read
// the response back through the audit report. Every fetch in the crawl
// path — including every redirect hop, since a redirect can point
// somewhere the original URL didn't — goes through safeFetch() below.

const IPV4_BLOCKED_RANGES: [string, number][] = [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16], // includes the 169.254.169.254 cloud metadata address
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
];

function ipv4ToInt(ip: string): number {
  const parts = ip.split('.').map(Number);
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

function isBlockedIpv4(ip: string): boolean {
  const asInt = ipv4ToInt(ip);
  return IPV4_BLOCKED_RANGES.some(([base, maskBits]) => {
    const mask = maskBits === 0 ? 0 : (0xffffffff << (32 - maskBits)) >>> 0;
    return (asInt & mask) === (ipv4ToInt(base) & mask);
  });
}

function isBlockedIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === '::1' || normalized === '::') return true;
  if (normalized.startsWith('fe8') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) return true; // fe80::/10
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // fc00::/7 (unique local)
  const mapped = normalized.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isBlockedIpv4(mapped[1]);
  return false;
}

// Resolves the hostname and rejects if ANY resolved address (not just the
// first) is private/loopback/link-local/reserved — a hostname can resolve
// to multiple addresses, and only checking one leaves a gap.
export async function assertPublicUrl(urlString: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(urlString);
  } catch {
    throw new Error('Invalid URL');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Only http/https URLs are allowed');
  }

  let addresses: string[];
  try {
    const results = await dns.lookup(url.hostname, { all: true });
    addresses = results.map((r) => r.address);
  } catch {
    throw new Error(`Could not resolve host: ${url.hostname}`);
  }
  if (addresses.length === 0) throw new Error(`Could not resolve host: ${url.hostname}`);

  for (const address of addresses) {
    if (net.isIPv4(address) && isBlockedIpv4(address)) {
      throw new Error(`Refusing to fetch a private or internal address (${address})`);
    }
    if (net.isIPv6(address) && isBlockedIpv6(address)) {
      throw new Error(`Refusing to fetch a private or internal address (${address})`);
    }
  }

  return url;
}

const MAX_REDIRECTS = 6;
const FETCH_TIMEOUT_MS = 8_000;

export type SafeFetchResult = { response: Response; finalUrl: string; redirectCount: number };

// Follows redirects manually (rather than letting fetch() auto-follow) so
// every hop is re-validated through assertPublicUrl before being fetched —
// an initial URL can be public while a redirect Location header points
// somewhere internal.
export async function safeFetch(urlString: string, init: RequestInit = {}): Promise<SafeFetchResult> {
  let currentUrl = urlString;
  let redirectCount = 0;

  while (true) {
    const validated = await assertPublicUrl(currentUrl);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    let response: Response;
    try {
      response = await fetch(validated, { ...init, redirect: 'manual', signal: controller.signal });
    } finally {
      clearTimeout(timeout);
    }

    const location = response.headers.get('location');
    if ([301, 302, 303, 307, 308].includes(response.status) && location) {
      redirectCount++;
      if (redirectCount > MAX_REDIRECTS) throw new Error('Too many redirects');
      currentUrl = new URL(location, validated).toString();
      continue;
    }

    return { response, finalUrl: validated.toString(), redirectCount };
  }
}
