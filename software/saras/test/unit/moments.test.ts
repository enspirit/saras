// When each moment a board highlights what changed since is, from a given time (web/pages/moments.ts).
// Run alone with
//   node --test test/unit/moments.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { covering, momentAt } from '../../web/pages/moments.ts';
import type { Moment } from '../../web/pages/moments.ts';

/** Local times, as the member's clock says them. */
const at = (y: number, m: number, d: number, h = 0, min = 0): Date => new Date(y, m - 1, d, h, min);
const NOW = at(2026, 12, 14, 15, 7);
const LOOKED = at(2026, 12, 14, 9, 12);

const CASES: [string, Moment, Date, Date | undefined, Date | undefined][] = [
  ['since they last looked, when the server told it', 'looked', NOW, LOOKED, LOOKED],
  ['since they last looked, nothing before the server told it', 'looked', NOW, undefined, undefined],
  ['the last 15 minutes', '15m', NOW, undefined, at(2026, 12, 14, 14, 52)],
  ['the last hour', '1h', NOW, undefined, at(2026, 12, 14, 14, 7)],
  ['the last 4 hours, across midnight', '4h', at(2026, 12, 14, 1, 30), undefined, at(2026, 12, 13, 21, 30)],
  ['today starts at midnight', 'today', NOW, undefined, at(2026, 12, 14)],
  ['today, just after midnight', 'today', at(2026, 12, 14, 0, 1), undefined, at(2026, 12, 14)],
  ['yesterday starts at the midnight before', 'yesterday', NOW, undefined, at(2026, 12, 13)],
  ['yesterday, on the first of a month', 'yesterday', at(2026, 12, 1, 8), undefined, at(2026, 11, 30)],
  ['yesterday, on the first of a year', 'yesterday', at(2027, 1, 1, 8), undefined, at(2026, 12, 31)],
  ['the last 7 days', '7d', NOW, undefined, at(2026, 12, 7, 15, 7)],
];

for (const [name, moment, now, looked, expected] of CASES) {
  test(name, () => assert.deepEqual(momentAt(moment, now, looked), expected));
}

test('yesterday is the midnight before, the day after the clock changed (a day of 23 hours)', () => {
  const day = at(2026, 3, 30, 12);
  assert.deepEqual(momentAt('yesterday', day), at(2026, 3, 29));
});

const COVERING: [string, Date, Moment][] = [
  ['brought a moment ago: the last 15 minutes', at(2026, 12, 14, 15, 0), '15m'],
  ['brought 40 minutes ago: the last hour', at(2026, 12, 14, 14, 27), '1h'],
  ['brought 3 hours ago: the last 4 hours', at(2026, 12, 14, 12, 7), '4h'],
  ['brought this morning: today', at(2026, 12, 14, 8, 0), 'today'],
  ['brought yesterday evening: since yesterday', at(2026, 12, 13, 22, 0), 'yesterday'],
  ['brought three days ago: the last 7 days', at(2026, 12, 11, 9, 0), '7d'],
  ['brought a month ago: the last 7 days, the furthest back', at(2026, 11, 14, 9, 0), '7d'],
];

for (const [name, oldest, moment] of COVERING) {
  test(`what a fetch brought is shown since the shortest moment covering it: ${name}`, () => assert.equal(covering(oldest, NOW), moment));
}
