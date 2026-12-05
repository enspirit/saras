// A board of no organisation: its owner's alone, seen in whichever organisation they act, it
// shows the emails of every organisation they are a member of. An email is still handled from
// its organisation (decision 0036).
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { mayBeAcross } from '../../src/domain/computations/boards.ts';
import { createClient, join, signUp } from '../support/client.ts';
import type { ApiClient, ApiResponse } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

let stack: Stack;
const client = () => createClient(() => stack.url);
const [alice, bruno, zoe] = [client(), client(), client()];
let across: number;
let elsewhere: number;

const refused = (answer: ApiResponse, status: number, code: string): void => assert.deepEqual([answer.status, answer.body.code], [status, code]);
const idOf = async (as: ApiClient, name: string): Promise<number> => (await as('GET', '/me')).body.organizations.find((o: { name: string }) => o.name === name).id;
const actIn = async (as: ApiClient, name: string): Promise<void> => assert.equal((await as('PUT', '/me/organization', { id: await idOf(as, name) })).status, 200);
const shownBy = async (as: ApiClient, boardId: number): Promise<number[]> => (await as('GET', `/boards/${boardId}/emails`)).body.emails.map((e: { organization: number }) => e.organization).sort();
const boardsOf = async (as: ApiClient): Promise<string[]> => (await as('GET', '/boards')).body.map((b: { name: string; count: number }) => `${b.name}: ${b.count}`);

/** Other has a mailbox of its own, shared, which holds one of the four emails that were fetched: what nothing but a second mail server would give. */
async function plantAMailboxInOther(): Promise<void> {
  const [mailbox] = await stack.db.query<{ id: number }>(
    `INSERT INTO accounts (org_id, user_id, shared, kind, email, display_name, config_enc)
     SELECT m.org_id, m.user_id, true, a.kind, 'contact@other.example', 'Other', a.config_enc
       FROM accounts a, memberships m JOIN users u ON u.id = m.user_id WHERE u.email = 'zoe@other.example' RETURNING id`);
  await stack.db.run('UPDATE emails SET account_id = $1 WHERE id = (SELECT max(id) FROM emails)', [mailbox!.id]);
  elsewhere = (await stack.db.query<{ id: number }>('SELECT max(id) AS id FROM emails'))[0]!.id;
}

before(async () => {
  stack = await startStack();
  assert.equal((await signUp(alice, 'alice@acme.example', 'Acme')).status, 201);
  await connectInbox(alice, stack.imapAccount, true);
  await join(alice, bruno, 'bruno@acme.example');
  assert.equal((await signUp(zoe, 'zoe@other.example', 'Other')).status, 201);
  const token = String((await zoe('POST', '/invitations', { email: 'bruno@acme.example', role: 'user' })).body.link).split('#/invitation/')[1]!;
  assert.equal((await bruno('POST', '/invitations/join', { token })).status, 201);
  await plantAMailboxInOther();
  await actIn(bruno, 'Acme');
});
after(() => stack.stop());

test('a board across organisations is not shared, whoever asks', () => {
  const said = (given: { across?: boolean; shared: boolean }): string => { const verdict = mayBeAcross(given); return verdict.ok ? 'ok' : verdict.refusal.problem.code; };
  assert.deepEqual([said({ shared: true }), said({ across: false, shared: true }), said({ across: true, shared: false })], ['ok', 'ok', 'ok']);
  assert.equal(said({ across: true, shared: true }), 'boards.acrossNotShared');
});

test('a member of two organisations makes a board across them, which shows the emails of both, each saying its own', async () => {
  const [acme, other] = [await idOf(bruno, 'Acme'), await idOf(bruno, 'Other')];
  const made = await bruno('POST', '/boards', { name: 'Everywhere', shared: false, across: true, filter: {} });
  assert.deepEqual([made.status, made.body.across, made.body.shared, made.body.canManage, made.body.count], [201, true, false, true, 4]);
  across = made.body.id;
  assert.deepEqual(await shownBy(bruno, across), [acme, acme, acme, other].sort());
  assert.equal((await bruno('GET', '/emails?box=all')).body.emails.length, 3, 'his boxes hold what is of the organisation he acts in');
  assert.deepEqual((await bruno('POST', '/boards/try', { filter: {}, across: true })).body.count, 4);
  assert.deepEqual((await bruno('POST', '/boards/try', { filter: {} })).body.count, 3);
  refused(await alice('POST', '/boards', { name: 'For all', shared: true, across: true, filter: {} }), 400, 'boards.acrossNotShared');
});

test('it is seen by its owner alone, in whichever organisation they act', async () => {
  for (const other of [alice, zoe]) refused(await other('GET', `/boards/${across}/emails`), 404, 'boards.notFound');
  assert.deepEqual(await boardsOf(alice), []);
  await actIn(bruno, 'Other');
  assert.deepEqual(await boardsOf(bruno), ['Everywhere: 4']);
  assert.equal((await shownBy(bruno, across)).length, 4);
  await actIn(bruno, 'Acme');
});

test('an email is handled from its organisation: one of another is not found until the person acts there', async () => {
  refused(await bruno('GET', `/emails/${elsewhere}`), 404, 'emails.notFound');
  assert.equal((await bruno('POST', '/emails/selection/status', { selection: { all: { board: across } }, status: 'ignored' })).body.changed, 3);
  await actIn(bruno, 'Other');
  const there = await bruno('GET', `/emails/${elsewhere}`);
  assert.deepEqual([there.status, there.body.status === 'ignored'], [200, false], 'the selection left the email of the other organisation as it was');
  await actIn(bruno, 'Acme');
});

test('a mailbox of another member, where it is not shared, is no more seen across organisations than within one', async () => {
  await stack.db.run(`UPDATE accounts SET shared = false WHERE email = 'contact@other.example'`);
  assert.deepEqual(await boardsOf(bruno), ['Everywhere: 3']);
  await stack.db.run(`UPDATE accounts SET shared = true WHERE email = 'contact@other.example'`);
});

test('made a board of the organisation acted in, it shows that one alone; and a board across organisations outlives a membership', async () => {
  const here = await bruno('PUT', `/boards/${across}`, { name: 'Here', shared: false, filter: {} });
  assert.deepEqual([here.body.across, here.body.count], [false, 3]);
  await actIn(bruno, 'Other');
  refused(await bruno('GET', `/boards/${across}/emails`), 404, 'boards.notFound');
  await actIn(bruno, 'Acme');
  assert.equal((await bruno('PUT', `/boards/${across}`, { name: 'Everywhere', shared: false, across: true, filter: {} })).body.count, 4);
  assert.equal((await bruno('DELETE', '/me/membership', { password: 'un-bon-mot-de-passe' })).status, 200);
  assert.deepEqual(await boardsOf(bruno), ['Everywhere: 1'], 'he acts in Other, and the board shows what is left to him');
});
