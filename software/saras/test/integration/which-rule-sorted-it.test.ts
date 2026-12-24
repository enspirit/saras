// "By a rule" says which one (decision 0156): a line that sorts a conversation, at a fetch or applied now, is kept as the one that did;
// changed or taken away since, that is said; of a conversation sorted before it was kept, no line is named; and the headers of
// the email that started it are told beside, to who may use its mailbox and nobody else.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient, signUp } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

let stack: Stack;
const me = createClient(() => stack.url);
const stranger = createClient(() => stack.url);
let mailbox: number;
let shop: number;

const arrives = (id: string, from: string): void => void stack.arrives('INBOX', [
  `From: Shop <${from}>`, 'To: me@corp.example', `Subject: News ${id}`, `Message-ID: <${id}@shop.example>`, `Date: ${new Date().toUTCString()}`,
  'List-Unsubscribe: <https://shop.example/leave?who=me>', 'Precedence: bulk', '', 'Our sales.']);
const emailOf = async (id: string): Promise<number> => (await stack.db.one<{ id: number }>('SELECT id FROM emails WHERE message_id = $1', [`<${id}@shop.example>`]))!.id;
const rules = async (id: string) => (await me('GET', `/emails/${await emailOf(id)}/rules`)).body;
const named = async (id: string) => ((said) => [said.rules.map((rule: { line: { id: number }; known: string }) => [rule.line.id, rule.known]), said.unknown])(await rules(id));
const write = async (line: object): Promise<number> => (await me('POST', '/sorting-lines', { mailbox, ...line })).body.line.id;

before(async () => {
  stack = await startStack();
  await signUp(me, 'bob@corp.example');
  await signUp(stranger, 'eve@elsewhere.example');
  mailbox = await connectInbox(me, stack.imapAccount, true);
  shop = await write({ pattern: '@shop.example', gives: { status: 'dropped' } });
  arrives('a', 'news@shop.example');
  await me('POST', `/mailboxes/${mailbox}/fetch`);
});
after(() => stack.stop());

test('a conversation sorted as it starts names its line, and the headers it had', async () => {
  const { rules: [rule], headers } = await rules('a');
  assert.deepEqual([rule.line.id, rule.line.pattern, rule.line.canManage, rule.known], [shop, '@shop.example', true, 'kept']);
  const header = (name: string) => headers.find((one: { name: string }) => one.name === name)?.value;
  assert.deepEqual([header('From'), header('List-Unsubscribe'), header('Precedence')], ['Shop <news@shop.example>', null, 'bulk']);
});

test('one sorted by a line applied now names it, and a more precise line written later does not take its place', async () => {
  arrives('b', 'team@other.example');
  await me('POST', `/mailboxes/${mailbox}/fetch`);
  assert.deepEqual(await named('b'), [[], false]);
  const other = await write({ pattern: '@other.example', gives: { status: 'closed' } });
  await write({ pattern: 'team@other.example', gives: { status: 'closed' } });
  assert.deepEqual(await named('b'), [[[other, 'kept']], false]);
});

test('sorted before it was kept, no line is named, and that is said', async () => {
  await stack.db.run(`UPDATE threads SET lines_json = '{}' WHERE id = (SELECT thread_ref FROM emails WHERE id = $1)`, [await emailOf('a')]);
  assert.deepEqual(await named('a'), [[], true]);
  await stack.db.run(`UPDATE threads SET lines_json = $2 WHERE id = (SELECT thread_ref FROM emails WHERE id = $1)`, [await emailOf('a'), JSON.stringify({ status: shop })]);
});

test('a line that gives something else since says so, and one taken away is named no more', async () => {
  assert.equal(await write({ pattern: '@shop.example', gives: { status: 'closed' } }), shop);
  assert.deepEqual(await named('a'), [[[shop, 'changed']], false]);
  await me('DELETE', `/sorting-lines/${shop}`);
  assert.deepEqual(await named('a'), [[], true]);
});

test('a conversation a member moved is no rule\'s, and nobody else is told of it', async () => {
  await me('POST', `/emails/${await emailOf('a')}/status`, { status: 'ours' });
  assert.deepEqual(await named('a'), [[], false]);
  assert.equal((await stranger('GET', `/emails/${await emailOf('a')}/rules`)).status, 404);
});
