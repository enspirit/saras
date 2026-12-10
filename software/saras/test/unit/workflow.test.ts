// The path of a thread, as its header draws it (decision 0058): every step in the order of the workflow,
// the way each lies from the step the thread stands in, and the natural move that leads to it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STEPS, STEP_KEYS, pathFrom } from '../../shared/workflow.ts';
import type { StepKey } from '../../shared/workflow.ts';

/** A path in a few letters: `<` a step back, `>` a step forward, `*` the step the thread stands in; doubled when a natural move leads to the step. */
const drawn = (key: StepKey): string => pathFrom(key).map(({ way, move }) => (way === 'here' ? '*' : (way === 'back' ? '<' : '>').repeat(move ? 2 : 1))).join(' ');

test('the path says which way each step lies, and which ones a natural move leads to', () => {
  const cases: [StepKey, string][] = [
    ['sort', '* >> > >> >>'],
    ['todo', '< * >> >> >'],
    ['sent', '< << * >> >'],
    ['none', '< << < * >'],
    ['ignored', '<< < < < *'],
  ];
  for (const [key, path] of cases) assert.equal(drawn(key), path, key);
});

test('the path holds every step, in the order of the workflow, and what the move to it says', () => {
  for (const key of STEP_KEYS) assert.deepEqual(pathFrom(key).map((step) => step.key), [...STEP_KEYS], key);
  assert.deepEqual(pathFrom('sent').map((step) => step.move), [undefined, 'workflow.backToOurCamp', undefined, 'workflow.markSolved', undefined]);
});

test('the steps that leave the path are not shown on it: archived alone, and never the first step', () => {
  assert.deepEqual(STEPS.filter((step) => !step.shown).map((step) => step.key), ['ignored']);
  assert.deepEqual(pathFrom('sort').filter((step) => !step.shown).map((step) => step.key), ['ignored']);
});
