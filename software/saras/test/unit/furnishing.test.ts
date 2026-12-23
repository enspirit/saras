// The furnishing proposed to who starts an organisation, from what they say bothers them about email.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOTHERS, FURNISHED_ATTRIBUTES, furnishingFor, repliesOf, rulesOf, splitFor } from '../../shared/furnishing.ts';
import type { Bother, Who } from '../../shared/furnishing.ts';
import { furnishedAttribute } from '../../src/domain/attributes/first-attributes.ts';
import type { Verdict } from '../../src/domain/refusal.ts';
import { firstBoard, firstBoards } from '../../src/domain/boards/first-board.ts';
import { firstPrompt } from '../../src/domain/prompts/first-prompts.ts';
import { RECEIPT_WORDS, firstLines } from '../../src/domain/rules/first-lines.ts';
import { furnishingGiven } from '../../src/domain/settings/computations/settings.ts';

const outcome = (verdict: Verdict<unknown>): string => (verdict.ok ? 'ok' : `${verdict.refusal.kind}: ${verdict.refusal.problem.code}`);

/** A furnishing on one line: the workflow, its attributes, what it splits by, its rules, its replies. */
const said = (who: Who, ...bothers: Bother[]): string => {
  const { workflow, attributes, split, rules, replies } = furnishingFor({ who, bothers });
  return [workflow, attributes.join(' '), split ?? '-', rules.join(' '), replies.join(' ')].join(' | ');
};

const EVERY_REPLY = 'general acknowledge question problem request billing';

test('each problem, ticked alone, has its furnishing', () => {
  const cases: [Who, Bother, string][] = [
    ['alone', 'inbox', 'inbox | type | - | back rest aside | general'],
    ['alone', 'noise', 'inbox | type | - | back rest aside | general'],
    ['alone', 'mailboxes', 'camps | type | - | back rest aside | general'],
    ['alone', 'chase', 'camps | type relationship | - | back rest aside | general'],
    ['alone', 'turn', 'camps | type priority relationship | - | back rest aside | general'],
    ['alone', 'todos', 'tasks | type priority | - | back rest aside | general'],
    ['team', 'person', 'desk | type who category | who | back rest aside | general acknowledge'],
    ['team', 'repeat', `desk | type category | category | back rest aside | ${EVERY_REPLY}`],
    ['team', 'noise', 'inbox | type | - | back rest aside | general'],
    ['team', 'turn', 'camps | type priority relationship | - | back rest aside | general'],
    ['team', 'chase', 'camps | type relationship | - | back rest aside | general'],
    ['team', 'todos', 'tasks | type who priority | who | back rest aside | general'],
  ];
  for (const [who, bother, furnishing] of cases) assert.equal(said(who, bother), furnishing, `${who}: ${bother}`);
});

test('several problems add up: the first shown gives the workflow, whatever the order they were ticked in', () => {
  const cases: [Who, Bother[], string][] = [
    ['alone', ['turn', 'inbox'], 'inbox | type priority relationship | - | back rest aside | general'],
    ['alone', ['todos', 'turn'], 'camps | type priority relationship | - | back rest aside | general'],
    ['team', ['repeat', 'person'], `desk | type who category | who | back rest aside | ${EVERY_REPLY}`],
    ['team', ['todos', 'repeat'], `desk | type who priority category | who | back rest aside | ${EVERY_REPLY}`],
    ['team', ['person', 'repeat', 'turn', 'todos'], `desk | type who priority relationship category | who | back rest aside | ${EVERY_REPLY}`],
  ];
  for (const [who, bothers, furnishing] of cases) assert.equal(said(who, ...bothers), furnishing, `${who}: ${bothers.join(' ')}`);
});

test('a problem of the other side counts for nothing, and with nothing ticked the first workflow is proposed bare', () => {
  assert.equal(said('alone', 'person', 'repeat'), 'camps |  | - | back rest | general');
  assert.equal(said('team'), 'camps |  | - | back rest | general');
});

test('every problem offered takes the type, and every furnishing holds its attributes in the order they are offered', () => {
  for (const who of ['alone', 'team'] as const) {
    for (const bother of BOTHERS[who]) {
      const { attributes } = furnishingFor({ who, bothers: [bother] });
      assert.equal(attributes[0], 'type', `${who}: ${bother}`);
      assert.deepEqual(attributes, FURNISHED_ATTRIBUTES.filter((one) => attributes.includes(one)));
    }
  }
});

test('what a set of attributes allows: rules, replies, and what the board splits by', () => {
  assert.deepEqual(rulesOf([]), ['back', 'rest']);
  assert.deepEqual(rulesOf(['who']), ['back', 'rest']);
  assert.deepEqual(rulesOf(['type', 'category']), ['back', 'rest', 'aside']);
  assert.deepEqual(repliesOf(['type']), ['general', 'acknowledge']);
  assert.deepEqual(repliesOf(['category']).length, 6);
  assert.deepEqual([splitFor(['type', 'category', 'who']), splitFor(['type', 'category']), splitFor(['type', 'priority', 'relationship']), splitFor([])], ['who', 'category', null, null]);
});

/** A furnishing given, as it is kept, on one line; or why it is refused. */
const kept = (given: Record<string, unknown>): string => {
  const verdict = furnishingGiven(given);
  return verdict.ok ? [verdict.value.workflow, verdict.value.attributes.join(' '), verdict.value.rules.join(' '), verdict.value.split ?? '-', ...verdict.value.replies].join(' | ') : outcome(verdict);
};

test('a furnishing given: a workflow saras offers, attributes and rules it furnishes, each once and in the order they are offered', () => {
  const cases: [Record<string, unknown>, string][] = [
    [{ workflow: 'desk', attributes: ['category', 'type', 'type'] }, 'desk | type category |  | -'],
    [{ workflow: 'tasks', attributes: [] }, 'tasks |  |  | -'],
    [{ workflow: 'inbox', attributes: ['type'], rules: ['aside', 'rest', 'back', 'back'] }, 'inbox | type | back rest aside | -'],
    [{ workflow: 'camps', attributes: [], rules: ['rest'] }, 'camps |  | rest | -'],
    [{ workflow: 'desk', attributes: ['who', 'type'], split: 'who' }, 'desk | type who |  | who'],
    [{ workflow: 'desk', attributes: ['type'], split: 'who' }, 'invalid: organization.invalidFurnishing'],
    [{ workflow: 'pipeline', attributes: [] }, 'invalid: organization.invalidWorkflow'],
    [{ workflow: 'desk', attributes: ['mood'] }, 'invalid: organization.invalidFurnishing'],
    [{ workflow: 'desk' }, 'invalid: organization.invalidFurnishing'],
    [{ workflow: 'desk', attributes: ['type'], rules: ['route'] }, 'invalid: organization.invalidFurnishing'],
    [{ workflow: 'desk', attributes: ['priority'], rules: ['aside'] }, 'invalid: organization.invalidFurnishing'],
  ];
  for (const [given, said] of cases) assert.equal(kept(given), said, JSON.stringify(given));
});

test('the lines of the rules furnished: for every mailbox, and what nobody wrote by hand says what it is where the organisation has the type', () => {
  const type = { key: '12', name: 'Type', kind: 'choice' as const, system: false, values: ['From a person', 'Newsletter', 'Receipt', 'Notification'].map((label, place) => ({ key: String(place + 1), label })) };
  const said = (lines: ReturnType<typeof firstLines>): string[] =>
    lines.map(({ on = 'start', standingIn, afterDays, newsletter, machine, person, subject, gives }) => [on, standingIn?.join('+'), afterDays, newsletter && 'newsletter', machine && 'machine', person && 'person', subject, '>', gives.status, gives['12']].filter(Boolean).join(' '));
  assert.deepEqual(said(firstLines(['back', 'rest'], type)), ['start person > 1', 'write waiting+closed > ours', 'stay waiting 7 > ours']);
  assert.deepEqual(said(firstLines(['aside'], type)), [
    'start person > 1',
    'start newsletter > closed 2',
    `start machine ${RECEIPT_WORDS.join(' | ')} > closed 3`,
    'start machine > closed 4',
  ]);
  assert.equal(RECEIPT_WORDS.length, 8);
  assert.deepEqual(new Set(said(firstLines(['aside'])).map((line) => line.split(' > ')[1])), new Set(['closed']), 'without the type, they are put aside and say nothing');
  assert.deepEqual(said(firstLines(['aside'], { ...type, values: type.values.slice(0, 2) })).filter((line) => / [34]$/.test(line)), [], 'nor a value the type has no more');
  assert.deepEqual(firstLines([]), []);
});

test('an attribute furnished is named in the language of who asks, in English when we do not have it', () => {
  const cases: [string, string, string][] = [
    ['en', 'Priority', 'High Normal Low'],
    ['fr', 'Priorité', 'Haute Normale Basse'],
    ['fr-BE', 'Priorité', 'Haute Normale Basse'],
    ['nl', 'Priority', 'High Normal Low'],
  ];
  for (const [language, name, values] of cases) {
    const priority = furnishedAttribute('priority', language);
    assert.equal(`${priority.name}: ${priority.values.map((value) => value.label).join(' ')}`, `${name}: ${values}`, language);
  }
  assert.deepEqual(furnishedAttribute('who', 'fr'), { name: 'Qui', kind: 'member', values: [] });
  assert.deepEqual(furnishedAttribute('type', 'fr').values[0], { label: 'D’une personne', color: 'grey' });
});

test('the board furnished splits by an attribute, a kanban per value, shared and named after it in the language of who asks', () => {
  const who = { key: '7', name: 'Qui' };
  assert.deepEqual(firstBoard(who, 'fr-BE'), { name: 'Par qui', shared: true, mode: 'kanban', filter: {}, split: { attribute: '7', mode: 'kanban' } });
  assert.equal(firstBoard({ key: '7', name: 'Who' }, 'nl').name, 'By who');
});

test('with the type, the boards furnished are the work, what a person wrote, and what is set aside, a list per other type', () => {
  const type = { key: '9', values: ['1', '2', '3', '4'].map((key) => ({ key })) };
  const [work, aside, ...more] = firstBoards(type, { key: '7', name: 'Who' }, 'en');
  assert.deepEqual(work, { name: 'Work', shared: true, mode: 'kanban', filter: { attributes: { '9': ['1'] } }, split: { attribute: '7', mode: 'kanban' } });
  assert.deepEqual(aside, { name: 'Set aside', shared: true, mode: 'list', filter: { attributes: { '9': ['2', '3', '4'] } }, split: { attribute: '9', mode: 'list' } });
  assert.deepEqual(more, []);
  assert.deepEqual(firstBoards(type, undefined, 'fr-BE').map(({ name, split }) => [name, split?.attribute]), [['À traiter', undefined], ['Mis de côté', '9']]);
});

test('without the type, one board, split by the attribute asked, and none when none is', () => {
  assert.deepEqual(firstBoards(undefined, { key: '7', name: 'Who' }, 'en').map(({ name }) => name), ['By who']);
  assert.deepEqual(firstBoards(undefined, undefined, 'en'), []);
});

test('the reply of a category is in the language of who asks, and suits the emails of its category where the organisation has it', () => {
  const category = { key: '14', values: ['Question', 'Problem', 'Request', 'Billing'].map((label, place) => ({ key: String(place + 1), label })) };
  assert.equal(firstPrompt('question', 'en', category).name, 'Answer to a question');
  assert.equal(firstPrompt('billing', 'fr-BE', category).name, 'Réponse sur la facturation');
  assert.equal(firstPrompt('problem', 'nl', category).name, 'Reply to a problem');
  assert.deepEqual(firstPrompt('request', 'en', category).affinity, { '14': ['3'] });
  assert.deepEqual(firstPrompt('billing', 'en', { ...category, values: category.values.slice(0, 2) }).affinity, {}, 'not a value the category has no more');
  assert.deepEqual(firstPrompt('question', 'en').affinity, {});
});

test('a furnishing given holds the replies asked: a reply of a category with the category only', () => {
  const cases: [Record<string, unknown>, string][] = [
    [{ workflow: 'desk', attributes: ['category'], replies: ['billing', 'general', 'billing'] }, 'desk | category |  | - | general | billing'],
    [{ workflow: 'desk', attributes: ['type'], replies: ['general'] }, 'desk | type |  | - | general'],
    [{ workflow: 'camps', attributes: [], replies: ['acknowledge'] }, 'camps |  |  | - | acknowledge'],
    [{ workflow: 'desk', attributes: ['type'], replies: ['question'] }, 'invalid: organization.invalidFurnishing'],
    [{ workflow: 'desk', attributes: ['category'], replies: ['thanks'] }, 'invalid: organization.invalidFurnishing'],
  ];
  for (const [given, said] of cases) assert.equal(kept(given), said, JSON.stringify(given));
});
