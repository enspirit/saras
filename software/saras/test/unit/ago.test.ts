// How long ago a moment was, as the card of a conversation says it under a day (web/i18n/ago.ts).
// Run alone with
//   node --test test/unit/ago.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { agoOf } from '../../web/i18n/ago.ts';

const NOW = Date.parse('2026-12-14T15:00:00Z');
const [SECOND, MINUTE, HOUR] = [1_000, 60_000, 3_600_000];

const CASES: [string, number, ReturnType<typeof agoOf>][] = [
  ['this very moment is now', 0, { unit: 'now', count: 0 }],
  ['under a minute is now', 59 * SECOND, { unit: 'now', count: 0 }],
  ['a moment ahead of the clock is now', -5 * MINUTE, { unit: 'now', count: 0 }],
  ['a minute is one minute', MINUTE, { unit: 'minutes', count: 1 }],
  ['minutes are whole, counted down', 12 * MINUTE + 59 * SECOND, { unit: 'minutes', count: 12 }],
  ['an hour is one hour', HOUR, { unit: 'hours', count: 1 }],
  ['hours are whole, counted down', 2 * HOUR + 50 * MINUTE, { unit: 'hours', count: 2 }],
  ['the last hour of a day is still hours', 24 * HOUR - SECOND, { unit: 'hours', count: 23 }],
  ['a day is said by its date', 24 * HOUR, null],
];

for (const [name, past, expected] of CASES) test(name, () => assert.deepEqual(agoOf(NOW - past, NOW), expected));
