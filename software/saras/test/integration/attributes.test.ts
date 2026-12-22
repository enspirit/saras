// Attributes: what an organisation wants to know of each email. Their values are given by
// members, by hand: nothing decides one on its own.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { furnishedAttribute } from '../../src/domain/attributes/first-attributes.ts';
import { STATUS_VALUES, attributeGiven, inColorsKept, recolored } from '../../src/domain/attributes/computations/attributes.ts';
import type { Verdict } from '../../src/domain/refusal.ts';
import { createClient, join } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

const outcome = (verdict: Verdict<unknown>): string => (verdict.ok ? 'ok' : `${verdict.refusal.kind}: ${verdict.refusal.problem.code}`);

test('an attribute needs a name, and a choice two values; of a way of deciding it, nothing is kept', () => {
  assert.equal(outcome(attributeGiven({ name: '', values: ['a', 'b'] })), 'invalid: attributes.nameRequired');
  assert.equal(outcome(attributeGiven({ name: 'Topic', values: ['a', 'a', ' '] })), 'invalid: attributes.valuesRequired');
  assert.equal(outcome(attributeGiven({ name: 'Assignee', kind: 'member' })), 'ok');
  const given = attributeGiven({ name: 'Topic', values: ['a', 'b'], decidedBy: 'elo', elo: 'null' });
  assert.deepEqual(given.ok && given.value, { name: 'Topic', kind: 'choice', values: [{ label: 'a', color: 'grey' }, { label: 'b', color: 'grey' }] });
});

test('the values of the pre-configured attribute take the colours given at their places, and keep theirs where none we know is given', () => {
  const colors = (given: unknown): (string | undefined)[] => recolored(STATUS_VALUES, given).map((value) => value.color);
  const cases: [string, unknown, string[]][] = [
    ['a colour for each', [{ color: 'red' }, { color: 'blue' }, { color: 'yellow' }, { color: 'orange' }, { color: 'teal' }], ['red', 'blue', 'yellow', 'orange', 'teal']],
    ['for the first ones only', [{ label: 'x', color: 'red' }], ['red', 'purple', 'green', 'grey', 'grey']],
    ['a colour we do not know', [{ color: 'pink' }, { color: 'blue' }], ['blue', 'blue', 'green', 'grey', 'grey']],
    ['values as their labels alone', ['x', 'y'], ['blue', 'purple', 'green', 'grey', 'grey']],
    ['nothing', undefined, ['blue', 'purple', 'green', 'grey', 'grey']],
    ['not a list', { color: 'red' }, ['blue', 'purple', 'green', 'grey', 'grey']],
  ];
  for (const [what, given, expected] of cases) assert.deepEqual(colors(given), expected, what);
  assert.deepEqual(recolored(STATUS_VALUES, [{ label: 'Renamed', key: 'x', color: 'red' }])[0]?.key, 'sort', 'a value keeps its key');
  assert.equal(recolored(STATUS_VALUES, [{ label: 'Renamed', key: 'x', color: 'red' }])[0]?.color, 'red', 'and takes the colour given');
  const kept = (json: string | undefined): (string | undefined)[] => inColorsKept(STATUS_VALUES, json).map((value) => value.color);
  assert.deepEqual([kept(undefined), kept('[]')], [['blue', 'purple', 'green', 'grey', 'grey'], ['blue', 'purple', 'green', 'grey', 'grey']], 'kept with no colour, as before colours were kept');
  assert.deepEqual(kept('[{"key":"waiting","color":"blue"},{"key":"gone","color":"red"}]'), ['blue', 'purple', 'blue', 'grey', 'grey'], 'kept by the key of each value');
});

let stack: Stack;
before(async () => (stack = await startStack()));
after(() => stack.stop());

const client = () => createClient(() => stack.url);
const alice = client(); // administrator
const bruno = client(); // member
let topic: string;
let priority: string;

interface Listed { id: number; subject: string; attributes: Record<string, { value: string }> }
const toSort = async (as = alice): Promise<Listed[]> => (await as('GET', '/emails?box=sort')).body.emails;
const about = async (subject: RegExp, as = alice): Promise<Listed> => (await toSort(as)).find((e) => subject.test(e.subject))!;

test('an organisation starts with "Stands in" alone, which is where a thread stands; the priority it is furnished with is its own, in its administrator\'s language', async () => {
  assert.equal((await alice('POST', '/auth/signup', { email: 'alice@acme.example', password: 'un-bon-mot-de-passe', organization: 'Acme', language: 'fr-BE' })).status, 201);
  assert.deepEqual((await alice('GET', '/attributes')).body.map((a: { key: string }) => a.key), ['status'], 'nothing of its own until it is asked for');
  assert.equal((await alice('POST', '/organization/furnishing', { workflow: 'camps', attributes: ['priority'] })).status, 200);
  const [stands, own, ...others] = (await alice('GET', '/attributes')).body;
  assert.deepEqual([stands.key, stands.system, stands.values.map((v: { key: string }) => v.key)], ['status', true, ['sort', 'ours', 'waiting', 'closed', 'dropped']]);
  assert.deepEqual(Object.keys(stands).sort(), ['key', 'kind', 'name', 'system', 'values'], 'an attribute is what it is called and its values: nothing decides it');
  assert.deepEqual([own.name, own.system, own.kind, others.length], ['Priorité', false, 'choice', 0]);
  assert.deepEqual(own.values, [{ key: '1', label: 'Haute', color: 'red' }, { key: '2', label: 'Normale', color: 'grey' }, { key: '3', label: 'Basse', color: 'blue' }]);
  assert.match(own.key, /^[0-9]+$/, 'named by its number, like any attribute the organisation makes');
  assert.deepEqual(['en', 'en-GB', 'de', 'fr'].map((language) => furnishedAttribute('priority', language).name), ['Priority', 'Priority', 'Priority', 'Priorité'], 'in English where we do not have the language');
  priority = own.key;
});

test('an administrator makes an attribute with its values; one with no name, or a choice with a single value, is refused', async () => {
  assert.equal((await alice('POST', '/attributes', { name: '', values: ['Sales', 'Planning'] })).body.code, 'attributes.nameRequired');
  assert.equal((await alice('POST', '/attributes', { name: 'Topic', values: ['Sales'] })).body.code, 'attributes.valuesRequired');
  const made = await alice('POST', '/attributes', { name: 'Topic', values: ['Sales', 'Planning'] });
  assert.equal(made.status, 201);
  assert.deepEqual(made.body, { key: made.body.key, name: 'Topic', kind: 'choice', system: false, values: [{ key: '1', label: 'Sales', color: 'grey' }, { key: '2', label: 'Planning', color: 'grey' }] });
  topic = made.body.key;
});

test('emails fetched afterwards have no value for it until a member gives one, by hand; a board filters on it', async () => {
  await connectInbox(alice, stack.imapAccount);
  assert.ok((await toSort()).every((e) => e.attributes[topic] === undefined), 'nothing decides a value on its own');
  const [quote, meeting] = [await about(/devis/), await about(/rendez-vous/)];
  assert.equal((await alice('PUT', `/emails/${quote.id}/attributes/${topic}`, { value: '1' })).status, 200);
  assert.equal((await alice('PUT', `/emails/${meeting.id}/attributes/${topic}`, { value: '2' })).status, 200);
  assert.deepEqual([(await about(/devis/)).attributes[topic], (await about(/rendez-vous/)).attributes[topic]], [{ value: '1' }, { value: '2' }]);
  assert.equal((await about(/Merci/)).attributes[topic], undefined, 'nobody said anything of this one');
  const board = await alice('POST', '/boards', { name: 'Sales', shared: false, mode: 'list', filter: { attributes: { [topic]: ['1'] } } });
  assert.equal(board.body.count, 1);
});

test('a value given by hand is one of the attribute\'s; it is changed, and taken away; where a thread stands is not given this way', async () => {
  const quote = await about(/devis/);
  assert.equal((await alice('PUT', `/emails/${quote.id}/attributes/${topic}`, { value: '9' })).body.code, 'attributes.valueUnknown');
  assert.equal((await alice('PUT', `/emails/${quote.id}/attributes/status`, { value: 'ours' })).body.code, 'attributes.valueUnknown');
  assert.equal((await alice('PUT', `/emails/${quote.id}/attributes/0`, { value: '1' })).body.code, 'attributes.notFound');
  assert.equal((await alice('PUT', `/emails/${quote.id}/attributes/${topic}`, { value: '2' })).status, 200);
  assert.deepEqual((await about(/devis/)).attributes[topic], { value: '2' });
  assert.equal((await alice('PUT', `/emails/${quote.id}/attributes/${topic}`, { value: null })).status, 200);
  assert.equal((await about(/devis/)).attributes[topic], undefined);
  assert.equal((await alice('PUT', `/emails/${quote.id}/attributes/${topic}`, { value: '1' })).status, 200);
});

test('the name and the values of "Stands in" cannot be changed, nor it deleted', async () => {
  const edited = await alice('PUT', '/attributes/status', { name: 'Renamed', values: ['x', 'y'] });
  assert.deepEqual([edited.status, edited.body.name, edited.body.values.map((v: { key: string }) => v.key)], [200, 'Stands in', ['sort', 'ours', 'waiting', 'closed', 'dropped']]);
  assert.equal((await alice('DELETE', '/attributes/status')).body.code, 'attributes.systemFixed');
});

test('the colours of "Stands in" are the organisation\'s: given with its values, kept until others are given', async () => {
  const colors = async () => (await alice('GET', '/attributes')).body[0].values.map((v: { color: string }) => v.color);
  assert.deepEqual(await colors(), ['blue', 'purple', 'green', 'grey', 'grey'], 'what they start with');
  const edited = await alice('PUT', '/attributes/status', { values: [{ label: 'Renamed', color: 'blue' }, { color: 'pink' }, { color: 'yellow' }] });
  assert.deepEqual(edited.body.values.slice(0, 3), [{ key: 'sort', label: 'To sort', color: 'blue' }, { key: 'ours', label: 'In our camp', color: 'purple' }, { key: 'waiting', label: 'In their camp', color: 'yellow' }]);
  assert.equal((await alice('PUT', '/attributes/status', {})).status, 200, 'with no value given, they are kept');
  assert.deepEqual(await colors(), ['blue', 'purple', 'yellow', 'grey', 'grey']);
});

test('members read the attributes; only administrators change them', async () => {
  await join(alice, bruno, 'bruno@acme.example');
  assert.equal((await bruno('GET', '/attributes')).body.length, 3);
  assert.equal((await bruno('POST', '/attributes', { name: 'Mine', values: ['a', 'b'] })).status, 403);
  assert.equal((await bruno('PUT', `/attributes/${topic}`, { name: 'Mine', values: ['a', 'b'] })).status, 403);
  assert.equal((await bruno('DELETE', `/attributes/${topic}`)).status, 403);
  assert.equal((await alice('DELETE', `/attributes/${topic}`)).status, 200);
  assert.equal((await alice('GET', '/attributes')).body.length, 2);
});

test('an attribute whose values are the members names each by the name they gave, or by their address when they gave none', async () => {
  const who = (await alice('POST', '/attributes', { name: 'Who', kind: 'member' })).body;
  assert.deepEqual(who.values.map((v: { label: string }) => v.label), ['alice@acme.example', 'bruno@acme.example']);
  assert.equal((await bruno('PUT', '/settings', { name: '  Bruno Petit ' })).status, 200);
  const labels = async (): Promise<string[]> => (await alice('GET', '/attributes')).body.find((a: { key: string }) => a.key === who.key).values.map((v: { label: string }) => v.label);
  assert.deepEqual(await labels(), ['alice@acme.example', 'Bruno Petit'], 'as the other members see them');
  assert.equal((await bruno('PUT', '/settings', { name: '' })).status, 200);
  assert.deepEqual(await labels(), ['alice@acme.example', 'bruno@acme.example'], 'a name taken back');
  assert.equal((await alice('DELETE', `/attributes/${who.key}`)).status, 200);
});

test('the priority an organisation was furnished with is its own: it is renamed, given other values, given to an email, and deleted', async () => {
  const edited = await alice('PUT', `/attributes/${priority}`, { name: 'Urgence', values: [{ label: 'Aujourd’hui', color: 'red' }, 'Plus tard'] });
  assert.deepEqual([edited.status, edited.body.name, edited.body.system, edited.body.values], [200, 'Urgence', false, [{ key: '1', label: 'Aujourd’hui', color: 'red' }, { key: '2', label: 'Plus tard', color: 'grey' }]]);
  const [quote] = (await alice('GET', '/emails?box=sort&search=devis')).body.emails;
  assert.equal((await alice('PUT', `/emails/${quote.id}/attributes/${priority}`, { value: '1' })).status, 200);
  assert.deepEqual((await about(/devis/)).attributes[priority], { value: '1' });
  assert.equal((await alice('DELETE', `/attributes/${priority}`)).status, 200);
  assert.deepEqual((await alice('GET', '/attributes')).body.map((a: { key: string }) => a.key), ['status'], 'what is left is where an email stands');
});
