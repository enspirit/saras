// A person who is a member of several organisations, before anybody can become one through the
// interface: the second membership is planted in the database. What an administrator does to a
// member is done to their membership, and a person outlives an organisation they were not
// alone in (decision 0033).
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient, join, signUp } from '../support/client.ts';
import type { ApiClient } from '../support/client.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

let stack: Stack;
const client = () => createClient(() => stack.url);
const [alice, bruno, carol, zoe, yan, dan] = [client(), client(), client(), client(), client(), client()];
const PASSWORD = 'un-bon-mot-de-passe';

before(async () => {
  stack = await startStack();
  assert.equal((await signUp(alice, 'alice@acme.example', 'Acme')).status, 201);
  await join(alice, bruno, 'bruno@acme.example');
  await join(alice, carol, 'carol@acme.example', 'admin');
  assert.equal((await signUp(zoe, 'zoe@other.example', 'Other')).status, 201);
  await join(zoe, yan, 'yan@other.example');
  assert.equal((await signUp(dan, 'dan@third.example', 'Third')).status, 201);
});
after(() => stack.stop());

const said = async (sql: string, params: unknown[] = []): Promise<string[]> => (await stack.db.query<{ said: string }>(sql, params)).map((row) => row.said);
/** A second membership, as accepting an invitation will give one. */
const alsoIn = (email: string, organization: string, role = 'user'): Promise<number> =>
  stack.db.run(`INSERT INTO memberships (user_id, org_id, role) SELECT u.id, o.id, $3 FROM users u, organizations o WHERE u.email = $1 AND o.name = $2`, [email, organization, role]);
const membershipsOf = (email: string): Promise<string[]> =>
  said(`SELECT o.name || ' as ' || m.role AS said FROM memberships m JOIN users u ON u.id = m.user_id JOIN organizations o ON o.id = m.org_id WHERE u.email = $1 ORDER BY o.name`, [email]);
/** What a server of the version before reads of a person. */
const usersSays = (email: string): Promise<string[]> => said(`SELECT o.name || ' as ' || u.role AS said FROM users u JOIN organizations o ON o.id = u.org_id WHERE u.email = $1`, [email]);
const idOf = async (email: string): Promise<number> => (await stack.db.one<{ id: number }>('SELECT id FROM users WHERE email = $1', [email]))!.id;
const signsIn = (as: ApiClient, email: string) => as('POST', '/auth/login', { email, password: PASSWORD });
const actsIn = async (as: ApiClient): Promise<string> => { const me = (await as('GET', '/me')).body; return `${me.organization.name} as ${me.role}`; };
const refused = (answer: { status: number; body: { code: string } }, status: number, code: string): void => assert.deepEqual([answer.status, answer.body.code], [status, code]);

test('a role is of the membership: appointed in one organisation, a person is what they were in the other', async () => {
  await alsoIn('bruno@acme.example', 'Other');
  assert.equal((await alice('PUT', `/members/${await idOf('bruno@acme.example')}`, { role: 'admin' })).status, 200);
  assert.deepEqual(await membershipsOf('bruno@acme.example'), ['Acme as admin', 'Other as user']);
  assert.deepEqual(await usersSays('bruno@acme.example'), ['Acme as admin'], 'the oldest, for a server of the version before');
  assert.equal(await actsIn(bruno), 'Acme as admin');
});

test('an administrator does not reset the access of a person who is a member elsewhere too', async () => {
  const [both, one] = [await idOf('bruno@acme.example'), await idOf('carol@acme.example')];
  refused(await alice('POST', `/members/${both}/password-reset`), 403, 'members.memberElsewhere');
  refused(await alice('DELETE', `/members/${both}/second-factor`), 403, 'members.memberElsewhere');
  assert.equal(await actsIn(bruno), 'Acme as admin', 'their sessions are left open');
  assert.equal((await alice('POST', `/members/${one}/password-reset`)).status, 201);
});

test('removed from an organisation, a person who is a member of another stays who they are there', async () => {
  const own = await bruno('POST', '/mailboxes/imap', { ...stack.imapAccount, email: 'bruno@acme.example' });
  const shared = await bruno('POST', '/boards', { name: 'Shared by Bruno', shared: true, filter: {} });
  const mine = await bruno('POST', '/boards', { name: 'Bruno alone', shared: false, filter: {} });
  assert.deepEqual([own.status, shared.status, mine.status], [201, 201, 201]);
  assert.equal((await alice('DELETE', `/members/${await idOf('bruno@acme.example')}`)).status, 200);
  assert.deepEqual(await membershipsOf('bruno@acme.example'), ['Other as user']);
  assert.deepEqual(await usersSays('bruno@acme.example'), ['Other as user']);
  assert.deepEqual(await said(`SELECT name || (CASE WHEN user_id = $1 THEN ' is alice''s' ELSE '' END) AS said FROM boards WHERE name LIKE '%Bruno%'`, [await idOf('alice@acme.example')]), ['Shared by Bruno is alice\'s']);
  assert.deepEqual(await said(`SELECT email AS said FROM accounts`), [], 'their own mailbox there goes with the membership');
  assert.equal((await bruno('GET', '/me')).status, 401, 'the session that acted there is closed');
  assert.equal((await signsIn(bruno, 'bruno@acme.example')).status, 200, 'with the password they had');
  assert.equal(await actsIn(bruno), 'Other as user');
});

test('the last membership ended, the person is gone', async () => {
  assert.equal((await zoe('DELETE', `/members/${await idOf('bruno@acme.example')}`)).status, 200);
  assert.deepEqual(await said(`SELECT email AS said FROM users WHERE email = 'bruno@acme.example'`), []);
  assert.equal((await signsIn(bruno, 'bruno@acme.example')).status, 401);
});

test('an organisation that is deleted spares who is a member of another, and takes the others', async () => {
  await alsoIn('yan@other.example', 'Acme');
  assert.deepEqual(await usersSays('yan@other.example'), ['Other as user']);
  assert.equal((await zoe('DELETE', '/organization', { password: PASSWORD, name: 'Other' })).status, 200);
  assert.deepEqual(await membershipsOf('yan@other.example'), ['Acme as user']);
  assert.deepEqual(await usersSays('yan@other.example'), ['Acme as user']);
  assert.equal((await yan('GET', '/me')).status, 401, 'signed out of the organisation that went');
  assert.equal((await signsIn(yan, 'yan@other.example')).status, 200);
  assert.equal(await actsIn(yan), 'Acme as user');
  assert.equal((await signsIn(zoe, 'zoe@other.example')).status, 401, 'who was a member of nothing else is gone');
});

test('a person does not leave while they are the last administrator of one of their organisations', async () => {
  await alsoIn('carol@acme.example', 'Third', 'admin');
  await stack.db.run(`UPDATE memberships SET role = 'user' WHERE user_id = $1`, [await idOf('dan@third.example')]);
  refused(await carol('DELETE', '/me', { password: PASSWORD }), 409, 'members.lastAdmin');
  await stack.db.run(`UPDATE memberships SET role = 'admin' WHERE user_id = $1`, [await idOf('dan@third.example')]);
  assert.equal((await carol('DELETE', '/me', { password: PASSWORD })).status, 200);
  assert.deepEqual(await said(`SELECT email AS said FROM users WHERE email = 'carol@acme.example'`), []);
  assert.deepEqual(await said(`SELECT o.name AS said FROM memberships m JOIN organizations o ON o.id = m.org_id WHERE m.role = 'admin' ORDER BY o.name`), ['Acme', 'Third']);
});
