// At the same moment: what two do at once, each on a server of their own over one database, leaves
// the state as if one had come after the other. On the embedded database one does come after the
// other; on a PostgreSQL server (TEST_DATABASE_URL) they truly meet, and a row held or an index is
// what decides.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient, join, signUp } from '../support/client.ts';
import type { ApiClient, ApiResponse } from '../support/client.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

let stack: Stack;
let elsewhere: string;
before(async () => {
  stack = await startStack();
  elsewhere = await stack.another();
});
after(() => stack.stop());

/** Two administrators of a new organisation, each on a server of their own. */
async function twoAdministrators(name: string): Promise<{ alice: ApiClient; bruno: ApiClient; aliceId: number; brunoId: number; organization: number }> {
  const alice = createClient(() => stack.url);
  const bruno = createClient(() => elsewhere);
  await signUp(alice, `alice@${name}.example`, name);
  await join(alice, bruno, `bruno@${name}.example`, 'admin');
  const members: { id: number; email: string }[] = (await alice('GET', '/members')).body;
  const idOf = (address: string): number => members.find((member) => member.email === address)!.id;
  const organization = (await stack.db.one<{ id: number }>('SELECT id FROM organizations WHERE name = $1', [name]))!.id;
  return { alice, bruno, aliceId: idOf(`alice@${name}.example`), brunoId: idOf(`bruno@${name}.example`), organization };
}

const administratorsOf = async (organization: number): Promise<number> =>
  (await stack.db.one<{ n: number }>(`SELECT count(*)::int AS n FROM memberships WHERE org_id = $1 AND role = 'admin'`, [organization]))!.n;

const done = (answers: ApiResponse[]): number => answers.filter((answer) => answer.status < 300).length;

test('two administrators who each take the role from the other: one does, the other is refused, and one remains', async () => {
  const { alice, bruno, aliceId, brunoId, organization } = await twoAdministrators('roles');
  const answers = await Promise.all([alice('PUT', `/members/${brunoId}`, { role: 'user' }), bruno('PUT', `/members/${aliceId}`, { role: 'user' })]);
  assert.equal(done(answers), 1, JSON.stringify(answers.map((answer) => answer.body)));
  assert.ok(answers.some((answer) => [403, 409].includes(answer.status)));
  assert.equal(await administratorsOf(organization), 1);
});

test('an administrator removed by one they take the role from at that moment: the organisation keeps an administrator', async () => {
  const { alice, bruno, aliceId, brunoId, organization } = await twoAdministrators('removal');
  const answers = await Promise.all([alice('DELETE', `/members/${brunoId}`), bruno('PUT', `/members/${aliceId}`, { role: 'user' })]);
  assert.equal(done(answers), 1, JSON.stringify(answers.map((answer) => answer.body)));
  assert.equal(await administratorsOf(organization), 1);
});

test('two visitors who sign up with one address: one account, and the other is told the address is taken, or that someone did the same', async () => {
  const visitors = [createClient(() => stack.url), createClient(() => elsewhere)];
  const answers = await Promise.all(visitors.map((visitor) => signUp(visitor, 'twice@once.example')));
  assert.equal(done(answers), 1);
  const refused = answers.find((answer) => answer.status >= 300)!;
  assert.equal(refused.status, 409);
  assert.ok(['auth.emailTaken', 'request.sameMoment'].includes(refused.body.code), refused.body.code);
  assert.equal((await stack.db.one<{ n: number }>(`SELECT count(*)::int AS n FROM users WHERE email = 'twice@once.example'`))!.n, 1);
});

test('two administrators who give the steps a thread stands in their colours: both are heard, and they are kept once', async () => {
  const { alice, bruno, organization } = await twoAdministrators('standing');
  const answers = await Promise.all([alice('PUT', '/attributes/status', { values: [{ color: 'red' }] }), bruno('PUT', '/attributes/status', { values: [{ color: 'teal' }] })]);
  assert.equal(done(answers), 2, JSON.stringify(answers.map((answer) => answer.body)));
  assert.equal((await stack.db.one<{ n: number }>(`SELECT count(*)::int AS n FROM attributes WHERE org_id = $1 AND key = 'status'`, [organization]))!.n, 1);
});
