// The threads of every step in one list, as a board shown as a list reads them (web/pages/in-one-list.ts).
// Run alone with
//   node --test test/unit/in-one-list.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ThreadSummary } from '../../shared/email.ts';
import type { StepKey } from '../../shared/workflow.ts';
import { inOneList } from '../../web/pages/in-one-list.ts';

/** A thread of a step, somebody else having last written on that day of December, and we on `lastDay` when given. */
const thread = (id: number, status: StepKey, day: number, lastDay = day): ThreadSummary =>
  ({ id, status, date: `2026-12-${String(day).padStart(2, '0')}T10:00:00.000Z`, lastDate: `2026-12-${String(lastDay).padStart(2, '0')}T10:00:00.000Z` }) as ThreadSummary;

const CASES: [string, ThreadSummary[], Partial<Record<StepKey, number>>, number[]][] = [
  ['nothing told is an empty list', [], {}, []],
  ['ordered by when somebody else last wrote, not by our answer', [thread(1, 'todo', 3, 9), thread(2, 'sent', 5)], { todo: 1, sent: 1 }, [2, 1]],
  ['dated alike, the greater id first', [thread(1, 'todo', 5), thread(2, 'sent', 5)], { todo: 1, sent: 1 }, [2, 1]],
  ['every step told whole: every thread', [thread(1, 'todo', 9), thread(2, 'todo', 8), thread(3, 'none', 1)], { todo: 2, none: 1 }, [1, 2, 3]],
  ['a step told in part stops the list at its last one told', [thread(1, 'todo', 9), thread(2, 'todo', 8), thread(3, 'none', 1)], { todo: 300, none: 1 }, [1, 2]],
  ['what is more recent than the stop stays, whatever its step', [thread(1, 'todo', 9), thread(2, 'none', 8), thread(3, 'todo', 7), thread(4, 'none', 1)], { todo: 300, none: 2 }, [1, 2, 3]],
  ['two steps told in part: the list stops at the more recent stop', [thread(1, 'todo', 9), thread(2, 'sent', 8), thread(3, 'todo', 7), thread(4, 'sent', 6)], { todo: 50, sent: 50 }, [1, 2, 3]],
];

for (const [name, threads, counts, ids] of CASES) {
  test(name, () => assert.deepEqual(inOneList(threads, counts).map((e) => e.id), ids));
}
