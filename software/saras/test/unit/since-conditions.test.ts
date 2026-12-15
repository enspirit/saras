// What changed since a moment and whose turn it is, as conditions on emails (src/domain/emails/computations/since.ts,
// search.ts): a table of cases each, and no database. Conditions met in one statement number their parameters one
// set after the other: each set must name its own parameters, and those alone.
// Run alone with
//   node --test test/unit/since-conditions.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Conditions } from '../../src/domain/emails/computations/conditions.ts';
import { andChangedSince, changedInEachStep, changedSince } from '../../src/domain/emails/computations/since.ts';
import { turnConditions } from '../../src/domain/emails/computations/search.ts';
import { STEP_KEYS } from '../../shared/workflow.ts';

const SINCE = new Date('2026-12-14T09:12:00Z');

/** The parameters a set of conditions names, in order. */
const named = ({ sql }: Conditions): number[] => [...sql.join(' ').matchAll(/\$(\d+)/g)].map(([, n]) => Number(n)).sort((a, b) => a - b);

/** Whether sets of conditions, met in one statement, each name their own parameters, numbered one set after the other from `first`. */
function numberedInTurn(sets: Conditions[], first: number): void {
  let next = first;
  for (const set of sets) {
    assert.deepEqual([...new Set(named(set))], set.params.map((_, index) => next + index));
    next += set.params.length;
  }
}

test('a thread changed since a moment holds an email that came in after it, kept by saras after it, the moment being the parameter named', () => {
  assert.equal(changedSince(7), 'EXISTS (SELECT 1 FROM emails z WHERE z.thread_ref = e.thread_ref AND (z.date > $7 AND z.created_at > $7))');
});

const EACH: [string, number][] = [['from $3, as a statement of a member names them', 3], ['from wherever the sets before end', 11]];
for (const [name, first] of EACH) {
  test(`the threads changed in each step, one set per step in the order of the workflow, numbered ${name}`, () => {
    const sets = changedInEachStep(SINCE, first);
    assert.deepEqual(sets.map(({ params }) => params), STEP_KEYS.map((step) => [step, SINCE]));
    numberedInTurn(sets, first);
  });
}

const AND: [string, Conditions, number][] = [
  ['no condition but the moment', { sql: [], params: [] }, 3],
  ['a condition without a parameter', { sql: ["e.attachments_json <> '[]'"], params: [] }, 3],
  ['conditions with parameters, from $3', { sql: ['t.status = $3', 'e.subject ILIKE $4'], params: ['todo', '%devis%'] }, 3],
  ['conditions with parameters, further on', { sql: ['t.status = $9'], params: ['todo'] }, 9],
];
for (const [name, conditions, first] of AND) {
  test(`these conditions and that the thread changed: ${name}`, () => {
    const and = andChangedSince(conditions, SINCE, first);
    assert.deepEqual(and.sql.slice(0, -1), conditions.sql);
    assert.deepEqual(and.params, [...conditions.params, SINCE]);
    numberedInTurn([and], first);
  });
}

const TURNS: [string, Parameters<typeof turnConditions>[0], RegExp[]][] = [
  ['whoever, writing or not: no condition', {}, []],
  ['they wrote last', { lastWord: 'theirs' }, [/IS NOT TRUE$/]],
  ['we wrote last', { lastWord: 'ours' }, [/\) IS TRUE$/]],
  ['a reply waits', { drafting: true }, [/^\(\(SELECT .*'draft'.* IS TRUE\)$/s]],
  ['no reply waits', { drafting: false }, [/IS TRUE\) IS NOT TRUE$/s]],
  ['they wrote last and a reply waits: both', { lastWord: 'theirs', drafting: true }, [/IS NOT TRUE$/, /'draft'/]],
];
for (const [name, turn, said] of TURNS) {
  test(`whose turn it is: ${name}`, () => {
    const conditions = turnConditions(turn);
    assert.equal(conditions.length, said.length);
    said.forEach((pattern, index) => assert.match(conditions[index]!, pattern));
    assert.ok(conditions.every((sql) => !/\$\d/.test(sql)), 'whose turn it is takes no parameter');
  });
}
