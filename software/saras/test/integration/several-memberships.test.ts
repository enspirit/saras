// A person becomes a member of several organisations through the front door: invited where
// they have an account, they join with it; they start another organisation, choose the one
// their browser acts in, and leave one (decision 0035).
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient, join, signUp } from '../support/client.ts';
import type { ApiClient, ApiResponse } from '../support/client.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

let stack: Stack;
const client = () => createClient(() => stack.url);
const [alice, bruno, zoe, elsewhere] = [client(), client(), client(), client()];
const PASSWORD = 'un-bon-mot-de-passe';

before(async () => {
  stack = await startStack();
  assert.equal((await signUp(alice, 'alice@acme.example', 'Acme')).status, 201);
  await join(alice, bruno, 'bruno@acme.example');
  assert.equal((await signUp(zoe, 'zoe@other.example', 'Other')).status, 201);
});
after(() => stack.stop());

const refused = (answer: ApiResponse, status: number, code: string): void => assert.deepEqual([answer.status, answer.body.code], [status, code]);
const invited = async (by: ApiClient, email: string, role = 'user'): Promise<string> => String((await by('POST', '/invitations', { email, role })).body.link).split('#/invitation/')[1]!;
const actsIn = async (as: ApiClient): Promise<string> => { const me = (await as('GET', '/me')).body; return `${me.organization.name} as ${me.role}`; };
const isOf = async (as: ApiClient): Promise<string[]> => (await as('GET', '/me')).body.organizations.map((o: { name: string; role: string }) => `${o.name} as ${o.role}`);
const idOf = async (as: ApiClient, name: string): Promise<number> => (await as('GET', '/me')).body.organizations.find((o: { name: string }) => o.name === name).id;

test('invited where they have an account, a person is told so, chooses no password, and joins with the one they have', async () => {
  const token = await invited(zoe, ' Bruno@Acme.example ', 'admin');
  assert.deepEqual((await client()('POST', '/invitations/check', { token })).body, { email: 'bruno@acme.example', organization: 'Other', known: true });
  refused(await client()('POST', '/invitations/accept', { token, password: 'another-long-password' }), 409, 'auth.emailTaken');
  refused(await alice('POST', '/invitations/join', { token }), 403, 'invitation.forAnother');
  refused(await client()('POST', '/invitations/join', { token }), 401, 'auth.signedOut');
  assert.equal((await bruno('POST', '/invitations/join', { token })).status, 201);
  assert.equal(await actsIn(bruno), 'Other as admin');
  assert.deepEqual(await isOf(bruno), ['Acme as user', 'Other as admin']);
  refused(await bruno('POST', '/invitations/join', { token }), 404, 'invitation.invalid');
  assert.equal((await client()('POST', '/auth/login', { email: 'bruno@acme.example', password: 'another-long-password' })).status, 401, 'their password is the one they had');
});

test('somebody who is a member already is not invited again, and an address nobody has is told as unknown', async () => {
  refused(await zoe('POST', '/invitations', { email: 'bruno@acme.example' }), 409, 'members.alreadyMember');
  const token = await invited(zoe, 'new@other.example');
  assert.equal((await client()('POST', '/invitations/check', { token })).body.known, false);
});

test('a browser acts in one organisation at a time: what it is told and what it may do are those of the one chosen', async () => {
  assert.equal((await bruno('GET', '/members')).body.length, 2, 'an administrator of Other is told its members');
  refused(await bruno('PUT', '/me/organization', { id: 424242 }), 404, 'organization.notFound');
  refused(await alice('PUT', '/me/organization', { id: await idOf(bruno, 'Other') }), 404, 'organization.notFound');
  refused(await bruno('PUT', '/me/organization', { id: 'Acme' }), 400, 'request.invalid');
  assert.equal((await bruno('PUT', '/me/organization', { id: await idOf(bruno, 'Acme') })).status, 200);
  assert.equal(await actsIn(bruno), 'Acme as user');
  refused(await bruno('GET', '/members'), 403, 'auth.adminOnly');
  assert.deepEqual((await bruno('GET', '/prompts')).body.length, (await alice('GET', '/prompts')).body.length);
});

test('a person signs in where they last chose to act, and a sign-in under way at a mail host does not follow them', async () => {
  assert.equal((await elsewhere('POST', '/auth/login', { email: 'bruno@acme.example', password: PASSWORD })).status, 200);
  assert.equal(await actsIn(elsewhere), 'Acme as user');
  await stack.db.run(`UPDATE sessions SET oauth_state = 'a-sign-in-under-way' WHERE user_id = (SELECT id FROM users WHERE email = 'bruno@acme.example')`);
  assert.equal((await elsewhere('PUT', '/me/organization', { id: await idOf(bruno, 'Other') })).status, 200);
  assert.equal(await actsIn(bruno), 'Acme as user', 'each browser acts where it chose');
  const kept = await stack.db.query<{ said: string }>(`SELECT o.name || ': ' || coalesce(s.oauth_state, 'none') AS said FROM sessions s JOIN organizations o ON o.id = s.org_id JOIN users u ON u.id = s.user_id WHERE u.email = 'bruno@acme.example' ORDER BY 1`);
  assert.deepEqual(kept.map((s) => s.said), ['Acme: a-sign-in-under-way', 'Other: none']);
  const next = client();
  assert.equal((await next('POST', '/auth/login', { email: 'bruno@acme.example', password: PASSWORD })).status, 200);
  assert.equal(await actsIn(next), 'Other as admin');
});

test('a person who has an account starts another organisation, which starts as any does, and administers it', async () => {
  assert.equal((await bruno('POST', '/organizations', { name: '  Chez Bruno ' })).status, 201);
  assert.equal(await actsIn(bruno), 'Chez Bruno as admin');
  assert.deepEqual(await isOf(bruno), ['Acme as user', 'Other as admin', 'Chez Bruno as admin']);
  assert.deepEqual([(await bruno('GET', '/prompts')).body.length, (await bruno('GET', '/attributes')).body.length, (await bruno('GET', '/boards')).body.length], [1, 2, 0]);
  assert.deepEqual((await bruno('GET', '/members')).body.map((m: { email: string }) => m.email), ['bruno@acme.example']);
  assert.equal((await alice('GET', '/members')).body.length, 2, 'nobody of another organisation is told');
  assert.equal((await bruno('POST', '/organizations', {})).status, 201);
  assert.equal(await actsIn(bruno), 'acme.example as admin');
  refused(await bruno('POST', '/organizations', { name: 12 }), 400, 'request.invalid');
});

test('a person leaves an organisation, with what was theirs alone there, and stays who they are in the others', async () => {
  refused(await bruno('DELETE', '/me/membership', { password: PASSWORD }), 409, 'members.lastAdmin');
  refused(await alice('DELETE', '/me/membership', { password: PASSWORD }), 409, 'members.lastAdmin');
  refused(await zoe('DELETE', '/me/membership', { password: 'not-the-password' }), 401, 'auth.wrongPassword');
  assert.equal((await bruno('PUT', '/me/organization', { id: await idOf(bruno, 'Other') })).status, 200);
  const [shared, mine] = [await bruno('POST', '/boards', { name: 'Shared by Bruno', shared: true, filter: {} }), await bruno('POST', '/boards', { name: 'Bruno alone', shared: false, filter: {} })];
  assert.deepEqual([shared.status, mine.status], [201, 201]);
  assert.equal((await bruno('DELETE', '/me/membership', { password: PASSWORD })).status, 200);
  assert.equal(await actsIn(bruno), 'Acme as user', 'the browser acts in the oldest of the others');
  assert.deepEqual(await isOf(bruno), ['Acme as user', 'Chez Bruno as admin', 'acme.example as admin']);
  assert.equal((await elsewhere('GET', '/me')).status, 401, 'the other browser, which acted there, is signed out');
  assert.deepEqual((await zoe('GET', '/boards')).body.map((b: { name: string }) => b.name), ['Shared by Bruno'], 'what they shared is the organisation\'s');
  assert.deepEqual((await zoe('GET', '/members')).body.map((m: { email: string }) => m.email), ['zoe@other.example']);
});

test('who has one organisation does not leave it: they delete their account', async () => {
  const dan = client();
  await join(alice, dan, 'dan@acme.example');
  refused(await dan('DELETE', '/me/membership', { password: PASSWORD }), 409, 'members.onlyOrganization');
  assert.equal((await dan('DELETE', '/me', { password: PASSWORD })).status, 200);
});
