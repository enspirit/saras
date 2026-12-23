// A value of an attribute keeps its key, whatever else changes of the attribute (decision 0152): a
// conversation holds the key of its value, and so do a board that filters on it and a rule that
// gives it. Removing a value moved the conversations of the values after it onto the next one.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { valuesKeyed } from '../../src/domain/attributes/computations/attributes.ts';
import type { ValueKept } from '../../src/domain/attributes/computations/attributes.ts';
import type { ValueGiven } from '../../shared/attribute.ts';
import { createClient } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

const kept = (...labels: string[]): ValueKept[] => labels.map((label, place) => ({ key: String(place + 1), label, color: 'grey' }));
const given = (...values: (string | [string, string])[]): ValueGiven[] =>
  values.map((value) => (typeof value === 'string' ? { label: value, color: 'grey' } : { key: value[0], label: value[1], color: 'grey' }));
const told = (values: ValueKept[]): string[] => values.map(({ key, label, gone }) => `${key}=${label}${gone ? ' (gone)' : ''}`);

test('each value given keeps its key: the one it names, that of its label, that at its place when it names none, or one never given', () => {
  const cases: [string, ValueKept[], ValueGiven[], string[]][] = [
    ['a new attribute: numbered from 1', [], given('Sales', 'Support'), ['1=Sales', '2=Support']],
    ['one in the middle removed, by labels', kept('Sales', 'Support', 'Billing'), given('Sales', 'Billing'), ['1=Sales', '3=Billing', '2=Support (gone)']],
    ['one in the middle removed, by keys', kept('Sales', 'Support', 'Billing'), given(['1', 'Sales'], ['3', 'Billing']), ['1=Sales', '3=Billing', '2=Support (gone)']],
    ['one renamed, naming no key: the one at its place', kept('Billing', 'Sales'), given('Invoices', 'Sales'), ['1=Invoices', '2=Sales']],
    ['one renamed, by its key, and moved', kept('Billing', 'Sales'), given(['2', 'Sales'], ['1', 'Invoices']), ['2=Sales', '1=Invoices']],
    ['other values, fewer', kept('High', 'Normal', 'Low'), given('Now', 'Later'), ['1=Now', '2=Later', '3=Low (gone)']],
    ['one added at the end', kept('Sales', 'Support'), given(['1', 'Sales'], ['2', 'Support'], 'Billing'), ['1=Sales', '2=Support', '3=Billing']],
    ['the last removed, then one added: never the key of the last', [...kept('Sales', 'Support'), { key: '3', label: 'Billing', gone: true }], given(['1', 'Sales'], ['2', 'Support'], 'Planning'), ['1=Sales', '2=Support', '4=Planning', '3=Billing (gone)']],
    ['a value removed, given again: its key back', [...kept('Sales'), { key: '2', label: 'Support', gone: true }], given(['1', 'Sales'], 'Support'), ['1=Sales', '2=Support']],
    ['the place of a value taken by its label: a new key', kept('Sales', 'Support'), given('New', 'Sales'), ['3=New', '1=Sales', '2=Support (gone)']],
    ['a key no value has: as if it named none', kept('Sales', 'Support'), given(['9', 'Sales'], ['8', 'Other']), ['1=Sales', '3=Other', '2=Support (gone)']],
    ['a member attribute made a choice', [], given('Front', 'Back'), ['1=Front', '2=Back']],
  ];
  for (const [what, before, values, expected] of cases) assert.deepEqual(told(valuesKeyed(before, values)), expected, what);
});

let stack: Stack;
before(async () => (stack = await startStack()));
after(() => stack.stop());

const alice = createClient(() => stack.url);
const leftBehind = readFileSync(join(import.meta.dirname, '../../scripts/values-left-behind.sql'), 'utf8');

test('a value removed in the middle moves no conversation, nor a board, onto another; the conversations that had it are counted as left behind', async () => {
  assert.equal((await alice('POST', '/auth/signup', { email: 'alice@acme.example', password: 'un-bon-mot-de-passe', organization: 'Acme', language: 'en' })).status, 201);
  const topic = (await alice('POST', '/attributes', { name: 'Topic', values: ['Sales', 'Support', 'Billing'] })).body.key;
  await connectInbox(alice, stack.imapAccount);
  const emails: { id: number }[] = (await alice('GET', '/emails?box=sort')).body.emails.slice(0, 3);
  for (const [place, email] of emails.entries()) await alice('PUT', `/emails/${email.id}/attributes/${topic}`, { value: String(place + 1) });
  const board = (await alice('POST', '/boards', { name: 'Billing', shared: false, mode: 'list', filter: { attributes: { [topic]: ['3'] } } })).body;
  const values = (await alice('GET', '/attributes')).body.find((a: { key: string }) => a.key === topic).values;
  const edited = await alice('PUT', `/attributes/${topic}`, { name: 'Topic', kind: 'choice', values: [values[0], values[2]] }); // as the form sends them
  assert.deepEqual(edited.body.values.map((v: { key: string; label: string }) => `${v.key}=${v.label}`), ['1=Sales', '3=Billing']);
  const now: { id: number; attributes: Record<string, { value: string }> }[] = (await alice('GET', '/emails?box=sort')).body.emails;
  assert.deepEqual(emails.map(({ id }) => now.find((email) => email.id === id)?.attributes[topic]?.value), ['1', '2', '3'], 'each keeps the key it had');
  assert.equal((await alice('GET', '/boards')).body.find((b: { id: number }) => b.id === board.id).count, 1, 'the board of Billing still shows the conversation of Billing');
  assert.deepEqual(await stack.db.query(leftBehind), [{ organisation: (await alice('GET', '/me')).body.organization.id, attribute: Number(topic), value: '2', 'value is': 'removed', conversations: 1 }]);
});

test('a conversation holding a key its attribute never had, as an edit of the version before left it, is counted as unknown', async () => {
  await stack.db.run(`UPDATE attributes SET values_json = '[{"key":"1","label":"Sales"},{"key":"2","label":"Billing"}]' WHERE key IS NULL`);
  const counted = (await stack.db.query<{ value: string; 'value is': string }>(leftBehind)).map((row) => `${row.value} ${row['value is']}`);
  assert.deepEqual(counted, ['3 unknown'], 'key 2 is a value again: only the conversation of 3 is seen to be wrong');
});
