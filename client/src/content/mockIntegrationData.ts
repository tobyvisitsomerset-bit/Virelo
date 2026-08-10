import type { IntegrationStatus } from '../lib/api.ts';

// Presentational only — illustrates what a connected integration would
// eventually surface once the corresponding module is built. Not stored
// anywhere, not fetched from any API; keyed by provider so it only shows
// up next to the providers being demoed with a mock-connected state.
export type MockStat = { label: string; value: string };
export type MockTrendPoint = { date: string; value: number };
export type MockDetailRow = { primary: string; secondary: string; value: string };

export const MOCK_INTEGRATION_DATA: Record<string, MockStat[]> = {
  facebook: [
    { label: 'Page followers', value: '3,201' },
    { label: 'Posts this month', value: '18' },
    { label: 'Engagements', value: '2,140' },
  ],
  instagram: [
    { label: 'Followers', value: '5,872' },
    { label: 'Posts this month', value: '24' },
    { label: 'Avg. engagement rate', value: '4.8%' },
  ],
  mailchimp: [
    { label: 'Subscribers', value: '2,104' },
    { label: 'Campaigns sent', value: '3' },
    { label: 'Avg. open rate', value: '34%' },
  ],
  searchconsole: [
    { label: 'Clicks (28 days)', value: '8,940' },
    { label: 'Impressions (28 days)', value: '142,300' },
    { label: 'Avg. position', value: '12.4' },
  ],
};

// The single place every card/table decides "show real numbers or the
// mock preview" — real synced data (integration.lastMetrics, populated by
// the Integration Engine's sync.ts once a provider has a real
// DATA_SYNC_HANDLERS entry) always wins over the mock preview once it
// exists, even if there's only one real metric vs three mock ones. A
// connected integration with neither (most providers, still not synced)
// shows nothing rather than a fake number.
export function getDisplayStats(integration: IntegrationStatus): { stats: MockStat[]; isLive: boolean } {
  if (integration.lastMetrics && integration.lastMetrics.length > 0) {
    return {
      stats: integration.lastMetrics.map((m) => ({ label: m.sourceLabel, value: m.value.toLocaleString('en-GB') })),
      isLive: true,
    };
  }
  return { stats: MOCK_INTEGRATION_DATA[integration.provider] ?? [], isLive: false };
}

// Same real-over-mock preference as getDisplayStats, but for the detail
// table (top posts, recent campaigns) — real synced rows
// (integration.lastDetailRows, populated by sync.ts's DetailMapper layer)
// win over the mock table once they exist, even if there's only one real
// row vs three mock ones.
export function getDisplayDetail(
  integration: IntegrationStatus
): { title: string; columns: [string, string, string]; rows: MockDetailRow[]; isLive: boolean } | null {
  if (integration.lastDetailRows && integration.lastDetailRows.rows.length > 0) {
    return { ...integration.lastDetailRows, isLive: true };
  }
  const mock = MOCK_DETAIL_ROWS[integration.provider];
  return mock ? { ...mock, isLive: false } : null;
}

function trend(base: number, swing: number, days = 14): MockTrendPoint[] {
  const points: MockTrendPoint[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    // Deterministic pseudo-variation so the chart looks organic without
    // being random on every render.
    const wave = Math.sin(i * 0.9) * swing + Math.cos(i * 0.4) * (swing / 2);
    points.push({ date: date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), value: Math.max(0, Math.round(base + wave)) });
  }
  return points;
}

export const MOCK_TREND_DATA: Record<string, { label: string; points: MockTrendPoint[] }> = {
  facebook: { label: 'Page engagements per day', points: trend(140, 40) },
  instagram: { label: 'Followers gained per day', points: trend(28, 12) },
  mailchimp: { label: 'Email opens per day', points: trend(180, 60) },
  searchconsole: { label: 'Clicks per day', points: trend(320, 90) },
};

export type WeeklyTrend = { percentChange: number; tone: 'emerald' | 'amber' | 'red'; direction: 'up' | 'down' | 'flat' };

// Splits the 14-day mock series into two 7-day halves and compares their
// averages — a stand-in for a real week-over-week comparison until actual
// provider data is wired up.
export function getWeeklyTrend(provider: string): WeeklyTrend | null {
  const trendData = MOCK_TREND_DATA[provider];
  if (!trendData || trendData.points.length < 14) return null;

  const previousWeek = trendData.points.slice(0, 7);
  const currentWeek = trendData.points.slice(7, 14);
  const average = (points: MockTrendPoint[]) => points.reduce((sum, p) => sum + p.value, 0) / points.length;
  const previousAvg = average(previousWeek);
  const currentAvg = average(currentWeek);
  const percentChange = previousAvg === 0 ? 0 : ((currentAvg - previousAvg) / previousAvg) * 100;

  const tone: WeeklyTrend['tone'] = percentChange >= 3 ? 'emerald' : percentChange <= -3 ? 'red' : 'amber';
  const direction: WeeklyTrend['direction'] = percentChange >= 3 ? 'up' : percentChange <= -3 ? 'down' : 'flat';

  return { percentChange, tone, direction };
}

// Shown on Overview as a "Recommended action" whenever that provider's
// weekly trend comes back amber or red — rule-based, not AI-generated.
export const RECOMMENDED_ACTION_COPY: Record<string, string> = {
  facebook: 'Post more consistently on Facebook — engagement is trending down this week.',
  instagram: 'Refresh your Instagram content — follower growth has slowed this week.',
  mailchimp: 'Review your last email campaign — opens are trending down this week.',
  searchconsole: 'Check for technical or content issues — search clicks are down this week.',
};

export const MOCK_DETAIL_ROWS: Record<string, { title: string; columns: [string, string, string]; rows: MockDetailRow[] }> = {
  facebook: {
    title: 'Top posts',
    columns: ['Post', 'Published', 'Reach'],
    rows: [
      { primary: '"5 hidden gems near you"', secondary: '3 days ago', value: '4,820' },
      { primary: '"Behind the scenes at our shop"', secondary: '6 days ago', value: '3,110' },
      { primary: '"Weekend opening hours"', secondary: '9 days ago', value: '2,450' },
    ],
  },
  instagram: {
    title: 'Top posts',
    columns: ['Post', 'Published', 'Likes'],
    rows: [
      { primary: 'Reel: "A day in the life"', secondary: '2 days ago', value: '1,204' },
      { primary: 'Carousel: "New arrivals"', secondary: '5 days ago', value: '892' },
      { primary: 'Photo: "Team spotlight"', secondary: '8 days ago', value: '640' },
    ],
  },
  mailchimp: {
    title: 'Recent campaigns',
    columns: ['Campaign', 'Sent', 'Open rate'],
    rows: [
      { primary: 'August newsletter', secondary: '4 days ago', value: '38%' },
      { primary: 'New product announcement', secondary: '2 weeks ago', value: '31%' },
      { primary: 'Summer sale', secondary: '3 weeks ago', value: '34%' },
    ],
  },
  searchconsole: {
    title: 'Top search queries',
    columns: ['Query', 'Impressions', 'Clicks'],
    rows: [
      { primary: '"test business near me"', secondary: '12,400', value: '890' },
      { primary: '"test business reviews"', secondary: '8,120', value: '512' },
      { primary: '"test business opening hours"', secondary: '5,980', value: '340' },
    ],
  },
};
