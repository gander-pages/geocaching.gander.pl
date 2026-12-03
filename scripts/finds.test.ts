import { test } from 'node:test';
import assert from 'node:assert/strict';
import { summarize } from './finds.ts';

const wpt = (date: string, id: number, type = 'Found it', finder = 'me', state = 'None') => `
  <wpt lat="1.2345" lon="6.7891"><name>GCSECRET</name>
    <groundspeak:cache>
      <groundspeak:difficulty>1.5</groundspeak:difficulty><groundspeak:terrain>2.0</groundspeak:terrain>
      <groundspeak:country>Poland</groundspeak:country><groundspeak:state>${state}</groundspeak:state>
      <groundspeak:encoded_hints>SPOILER</groundspeak:encoded_hints>
      <groundspeak:logs><groundspeak:log id="${id}">
        <groundspeak:date>${date}</groundspeak:date><groundspeak:type>${type}</groundspeak:type>
        <groundspeak:finder id="1">${finder}</groundspeak:finder><groundspeak:text>SPOILER</groundspeak:text>
      </groundspeak:log></groundspeak:logs>
    </groundspeak:cache>
  </wpt>`;
const gpx = (...points: string[]) =>
  `<gpx xmlns:groundspeak="x"><time>2026-01-10T00:00:00Z</time>${points.join('')}</gpx>`;

test('aggregates finds without leaking names, coordinates or texts', () => {
  const stats = summarize(
    gpx(
      wpt('2025-12-31T20:00:00Z', 1, 'Found it', 'me', 'Pomorskie'),
      wpt('2026-01-01T20:00:00Z', 2),
      wpt('2026-01-02T05:00:00Z', 3, 'Attended'), // still 1 January in Pacific time
      wpt('2026-01-04T20:00:00Z', 4),
      wpt('2026-01-05T20:00:00Z', 5, "Didn't find it"),
    ),
  );
  assert.equal(stats.finds, 4);
  assert.equal(stats.byYear['2025'][11], 1);
  assert.equal(stats.byYear['2026'][0], 3);
  assert.deepEqual(stats.dt, { '1.5/2': 4 });
  assert.deepEqual(stats.countries, [{ name: 'Poland', count: 4, regions: [{ name: 'Pomorskie', count: 1 }] }]);
  assert.deepEqual(stats.longestStreak, { days: 2, from: '2025-12-31', to: '2026-01-01' });
  assert.deepEqual(stats.milestones, [{ n: 1, date: '2025-12-31' }]);
  assert.doesNotMatch(JSON.stringify(stats), /SPOILER|GCSECRET|1\.2345|6\.7891/);
});

test('rejects files that are not a My Finds export', () => {
  assert.throws(() => summarize(gpx()), /No found logs/);
  const mixed = gpx(wpt('2026-01-01T20:00:00Z', 1), wpt('2026-01-01T20:00:00Z', 2, 'Found it', 'other'));
  assert.throws(() => summarize(mixed), /several users/);
});
