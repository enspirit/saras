// Where a member looked, and what a look changes (src/domain/access/computations/looks.ts).
// Run alone with
//   node --test test/unit/looks.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PLACES_KEPT, PROCESS, lookAt, looked, momentOf, placeOf, withLook } from '../../src/domain/access/computations/looks.ts';
import type { Look, Looks } from '../../src/domain/access/computations/looks.ts';

const at = (h: number, min = 0): string => new Date(Date.UTC(2026, 11, 15, h, min)).toISOString();
const NOW = new Date(at(15));

const LOOKED: [string, Look | undefined, boolean, Look][] = [
  ['the first look: no visit ended yet', undefined, false, { at: at(15), since: null }],
  ['a second look during the first visit: it highlights from the first', { at: at(14, 50), since: null }, false, { at: at(15), since: at(14, 50) }],
  ['a look during a visit leaves when the one before ended', { at: at(14, 50), since: at(9) }, false, { at: at(15), since: at(9) }],
  ['just under half an hour away is the same visit', { at: at(14, 31), since: at(9) }, false, { at: at(15), since: at(9) }],
  ['half an hour away: they come back, and the visit before ended when they last looked', { at: at(14, 30), since: at(9) }, false, { at: at(15), since: at(14, 30) }],
  ['a day away', { at: at(1), since: at(0) }, false, { at: at(15), since: at(1) }],
  ['having seen everything, the visit ends now', { at: at(14, 50), since: at(9) }, true, { at: at(15), since: at(15) }],
  ['having seen everything on a first look', undefined, true, { at: at(15), since: at(15) }],
];

for (const [name, before, seen, expected] of LOOKED) {
  test(name, () => assert.deepEqual(looked(before, NOW, seen), expected));
}

const LOOKS: Looks = { [PROCESS]: { at: at(14, 50), since: at(9) }, 7: { at: at(11), since: at(8) } };

const MOMENTS: [string, Looks, string, string | null][] = [
  ['the place on screen: when its last visit ended', LOOKS, PROCESS, at(9)],
  ['a board left a while ago: when it was last looked at', LOOKS, '7', at(11)],
  ['a board never looked at goes by the process', LOOKS, '8', at(9)],
  ['nowhere looked at: nothing', {}, '8', null],
  ['during the very first visit: since it began', { [PROCESS]: { at: at(14, 50), since: null } }, PROCESS, at(14, 50)],
];

for (const [name, looks, place, expected] of MOMENTS) {
  test(`the moment of a place, ${name}`, () => assert.equal(momentOf(looks, place, NOW), expected));
}

test('a place is the process, or a board by its number', () => {
  assert.deepEqual([placeOf(), placeOf(7)], [PROCESS, '7']);
  assert.deepEqual([lookAt(LOOKS, '7'), lookAt(LOOKS, '8')], [LOOKS[7], LOOKS[PROCESS]]);
});

test('a look is kept with the others, and only the most recent places are remembered', () => {
  assert.deepEqual(withLook(LOOKS, '7', { at: at(15), since: at(11) }), { ...LOOKS, 7: { at: at(15), since: at(11) } });
  const many = Object.fromEntries(Array.from({ length: PLACES_KEPT }, (_, i) => [String(i + 1), { at: at(1, i), since: null }]));
  const kept = withLook(many, PROCESS, { at: at(15), since: null });
  assert.equal(Object.keys(kept).length, PLACES_KEPT);
  assert.ok(kept[PROCESS] && !kept[1] && kept[2], 'the oldest is forgotten');
});
