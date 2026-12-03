// Turns a geocaching.com "My Finds" GPX export into aggregated statistics.
// Privacy and spoilers: only counts and dates leave this file. Never add cache names,
// codes, coordinates, log texts or hints to the output.
import { readFileSync, writeFileSync } from 'node:fs';
import { XMLParser } from 'fast-xml-parser';

const FOUND = new Set(['Found it', 'Attended', 'Webcam Photo Taken']);
const DAY = 86_400_000;

// geocaching.com stores log dates as Pacific time, so read the calendar day there.
const pacificDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Los_Angeles',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const bump = (map: Record<string, number>, key: string) => (map[key] = (map[key] ?? 0) + 1);

export function summarize(xml: string) {
  const { gpx } = new XMLParser({
    ignoreAttributes: false,
    removeNSPrefix: true,
    parseTagValue: false,
    isArray: (name) => name === 'wpt' || name === 'log',
    // Descriptions, hints and log texts are never needed, so do not even parse them.
    stopNodes: ['*.short_description', '*.long_description', '*.encoded_hints', '*.text'],
  }).parse(xml);

  const finders = new Set<string>();
  const finds = (gpx?.wpt ?? []).flatMap(({ cache }: any) =>
    (cache?.logs?.log ?? [])
      .filter((log: any) => FOUND.has(log.type))
      .map((log: any) => {
        finders.add(log.finder?.['#text'] ?? log.finder);
        return {
          date: pacificDay.format(new Date(log.date)),
          id: Number(log['@_id']),
          dt: `${Number(cache.difficulty)}/${Number(cache.terrain)}`,
          country: cache.country as string,
          region: cache.state && cache.state !== 'None' ? (cache.state as string) : null,
        };
      }),
  );
  if (!finds.length) throw new Error('No found logs: is this a "My Finds" GPX export?');
  if (finders.size > 1) throw new Error('Logs by several users: this is not a "My Finds" export.');
  finds.sort((a: any, b: any) => a.date.localeCompare(b.date) || a.id - b.id);

  const byYear: Record<string, number[]> = {};
  const dt: Record<string, number> = {};
  const countries: Record<string, { count: number; regions: Record<string, number> }> = {};
  for (const find of finds) {
    const [year, month] = find.date.split('-');
    (byYear[year] ??= Array(12).fill(0))[Number(month) - 1]++;
    bump(dt, find.dt);
    const country = (countries[find.country] ??= { count: 0, regions: {} });
    country.count++;
    if (find.region) bump(country.regions, find.region);
  }

  const days: string[] = [...new Set<string>(finds.map((f: any) => f.date))];
  let longest = { days: 0, from: '', to: '' };
  let start = 0;
  days.forEach((day, i) => {
    if (i && Date.parse(day) - Date.parse(days[i - 1]) !== DAY) start = i;
    if (i - start + 1 > longest.days) longest = { days: i - start + 1, from: days[start], to: day };
  });

  const byCount = (a: [string, number], b: [string, number]) => b[1] - a[1] || a[0].localeCompare(b[0]);

  return {
    exported: String(gpx.time).slice(0, 10),
    finds: finds.length,
    findingDays: days.length,
    first: days[0],
    last: days[days.length - 1],
    byYear,
    dt,
    countries: Object.entries(countries)
      .sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]))
      .map(([name, { count, regions }]) => ({
        name,
        count,
        regions: Object.entries(regions).sort(byCount).map(([name, count]) => ({ name, count })),
      })),
    longestStreak: longest,
    milestones: finds
      .map((f: any, i: number) => ({ n: i + 1, date: f.date as string }))
      .filter(({ n }: { n: number }) => n === 1 || n % 100 === 0),
  };
}

if (import.meta.main) {
  const input = process.argv[2];
  if (!input) throw new Error('Usage: npm run data:finds -- path/to/my-finds.gpx');
  const stats = summarize(readFileSync(input, 'utf8'));
  writeFileSync(new URL('../src/data/finds.json', import.meta.url), JSON.stringify(stats, null, 2) + '\n');
  console.log(`${stats.finds} finds, ${stats.first} to ${stats.last}`);
}
