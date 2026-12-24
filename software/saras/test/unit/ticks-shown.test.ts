// What is ticked in a list, as the list is shown again (US-27): nothing is done to a conversation that is not seen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anyTicked, ticksOf, ticksShown, toggle } from '../../web/pages/ticks.ts';

const redraw = (): void => {};
const listed = (ids: number[], view = { box: 'sort' as const, search: '' }) => ({ view, ids, total: ids.length, redraw });

test('a conversation ticked stays so while its list shows it, and is ticked no more once the list does not', () => {
  const list = listed([11, 12, 13]);
  toggle(list, 0, false);
  toggle(list, 2, false);
  assert.deepEqual([...ticksShown(list).ids], [11, 13]);
  assert.deepEqual([...ticksShown(listed([12, 13])).ids], [13], 'filtered, or moved elsewhere');
  assert.deepEqual([...ticksShown(list).ids], [13], 'shown again, it is not ticked again');
  ticksShown(listed([12]));
  assert.equal(anyTicked(list.view), false);
});

test('every conversation of a view stays selected, whatever the list shows of it', () => {
  const list = listed([11, 12]);
  Object.assign(ticksOf(list.view), { ids: new Set([11, 12]), all: true });
  assert.equal(ticksShown(listed([12])).all, true);
  assert.equal(anyTicked(list.view), true);
});
