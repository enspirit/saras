// The path of a thread, as its header draws it (decision 0058): every step in the order of the workflow,
// the one the thread stands in, and whether the line draws each; no step is put forward over another (decision 0130).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { FIRST_STEP, SINKS, STEPS, STEP_KEYS, WORKFLOWS, WORKFLOW_KEYS, givenByRule, isWorkflow, keyNow, onPath, pathFrom, replies } from '../../shared/workflow.ts';
import { flatten, parameterNames } from '../../web/i18n/format.ts';
import type { StepKey } from '../../shared/workflow.ts';

/** A path in a few letters: `*` the step the thread stands in, `-` any other. */
const drawn = (key: StepKey): string => pathFrom(key).map(({ here }) => (here ? '*' : '-')).join(' ');

test('the path says the step the thread stands in, and every other alike', () => {
  const cases: [StepKey, string][] = [
    ['sort', '* - - - -'],
    ['ours', '- * - - -'],
    ['waiting', '- - * - -'],
    ['closed', '- - - * -'],
    ['dropped', '- - - - *'],
  ];
  for (const [key, path] of cases) assert.equal(drawn(key), path, key);
});

test('the path holds every step, in the order of the workflow', () => {
  for (const key of STEP_KEYS) assert.deepEqual(pathFrom(key).map((step) => step.key), [...STEP_KEYS], key);
});

test('the steps that put a thread away are not drawn on the path: archived alone, and never the first step', () => {
  assert.deepEqual(STEPS.filter((step) => !onPath(step)).map((step) => step.key), ['dropped']);
  assert.deepEqual(pathFrom('sort').filter((step) => !step.onPath).map((step) => step.key), ['dropped']);
});

test('what a step allows follows from its kind: one source, where a thread starts; a reply from what is open; a rule gives all but the source', () => {
  assert.deepEqual(STEPS.map((step) => step.kind), ['source', 'active', 'active', 'done', 'sink']);
  assert.equal(FIRST_STEP, 'sort');
  assert.deepEqual(STEPS.filter(replies).map((step) => step.key), ['sort', 'ours', 'waiting']);
  assert.deepEqual(SINKS.map((step) => step.key), ['dropped']);
  assert.deepEqual([...STEP_KEYS, 'elsewhere', undefined].filter(givenByRule), ['ours', 'waiting', 'closed', 'dropped']);
});

// The workflows an organisation chooses among (decision 0066): the same steps, in other words. The words of a workflow
// are a dialect of the interface (web/i18n.ts): under `workflows.<key>`, by the keys of the messages they stand for.
const root = new URL('../../', import.meta.url);
const wordsOf = (tag: string, section: string): Record<string, string> => flatten(JSON.parse(readFileSync(new URL(`public/i18n/${tag}/${section}.json`, root), 'utf8')));
const { languages, sections } = JSON.parse(readFileSync(new URL('public/i18n/index.json', root), 'utf8')) as { languages: { tag: string }[]; sections: string[] };

test('an organisation starts with the first workflow, which is said as the interface says it, and each has a name', () => {
  assert.equal(WORKFLOW_KEYS[0], 'camps');
  assert.deepEqual(WORKFLOWS.map(({ key, label }) => [key, label]), WORKFLOW_KEYS.map((key) => [key, `workflow.name.${key}`]));
  assert.deepEqual([isWorkflow('desk'), isWorkflow('pipeline'), isWorkflow(undefined)], [true, false, false]);
  for (const { tag } of languages) assert.deepEqual(Object.keys(wordsOf(tag, 'workflows')).filter((key) => key.startsWith('camps.')), [], tag);
});

test('every other workflow names every step in its own words, in every language', () => {
  const named = STEP_KEYS.map((key) => `box.${key}.label`);
  for (const { tag } of languages) {
    const words = wordsOf(tag, 'workflows');
    for (const workflow of WORKFLOW_KEYS.slice(1)) for (const key of named) assert.ok(words[`${workflow}.${key}`], `${tag}: ${workflow} says ${key}`);
  }
});

test('a workflow only says messages the interface has, with their parameters, and no two steps of it bear the same name', () => {
  for (const { tag } of languages) {
    const all = flatten(Object.fromEntries(sections.map((section) => [section, JSON.parse(readFileSync(new URL(`public/i18n/${tag}/${section}.json`, root), 'utf8'))])));
    for (const [key, message] of Object.entries(wordsOf(tag, 'workflows'))) {
      const [workflow, ...stoodFor] = key.split('.');
      assert.ok(isWorkflow(workflow), `${tag}: ${key} is of a workflow`);
      assert.deepEqual(parameterNames(message), parameterNames(all[stoodFor.join('.')] ?? `{no message}`), `${tag}: ${key}`);
    }
    for (const workflow of WORKFLOW_KEYS.slice(1)) assert.equal(new Set(STEP_KEYS.map((key) => all[`workflows.${workflow}.box.${key}.label`])).size, STEP_KEYS.length, `${tag}: ${workflow}`);
  }
});

test('an old key of a step is its new one, and nothing else is renamed (decision 0131)', () => {
  assert.deepEqual(['todo', 'sent', 'none', 'ignored', 'sort', 'ours', 'done', 'x'].map(keyNow), ['ours', 'waiting', 'closed', 'dropped', 'sort', 'ours', 'done', 'x']);
});
