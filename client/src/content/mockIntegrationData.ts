// Presentational only — illustrates what a connected integration would
// eventually surface once the corresponding module is built. Not stored
// anywhere, not fetched from any API; keyed by provider so it only shows
// up next to the 3-4 providers being demoed with a mock-connected state.
export type MockStat = { label: string; value: string };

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
