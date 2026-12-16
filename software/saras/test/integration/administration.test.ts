// The administration page: its figures are for the operators of the installation, marked in the
// database, and for nobody else. Each organisation's administrators are told with their address;
// no other member's address is, nor anything of a mail.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient, join, signUp } from '../support/client.ts';
import type { ApiClient, ApiResponse } from '../support/client.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

let stack: Stack;
const client = () => createClient(() => stack.url);
const [alice, bruno, operator] = [client(), client(), client()];

before(async () => {
  stack = await startStack();
  assert.equal((await signUp(alice, 'alice@acme.example', 'Acme')).status, 201);
  await join(alice, bruno, 'bruno@acme.example');
  assert.equal((await signUp(operator, 'ops@platform.example', 'Platform')).status, 201);
});
after(() => stack.stop());

const refused = (answer: ApiResponse, status: number, code: string): void => assert.deepEqual([answer.status, answer.body.code], [status, code]);

test('a visitor is asked to sign in, and a member of an organisation is refused: the figures are the operators\' alone', async () => {
  refused(await client()('GET', '/administration'), 401, 'auth.signedOut');
  refused(await alice('GET', '/administration'), 403, 'auth.operatorOnly');
  refused(await bruno('GET', '/administration'), 403, 'auth.operatorOnly');
});

test('nobody becomes an operator through the interface: the database says who is one', async () => {
  assert.equal((await alice('GET', '/me')).body.operator, false);
  await stack.db.run(`UPDATE users SET operator = true WHERE email = 'ops@platform.example'`);
  assert.equal((await operator('GET', '/me')).body.operator, true);
  assert.equal((await alice('GET', '/me')).body.operator, false);
});

test('an administrator is told with their address, and no other member is', async () => {
  const raw = (await operator('GET', '/administration')).raw.toString('utf8');
  for (const address of ['alice@acme.example', 'ops@platform.example']) assert.equal(raw.includes(address), true, `${address} is an administrator's`);
  assert.equal(raw.includes('bruno@acme.example'), false, 'a member who is not an administrator is not told');
});

const seenAt = async (email: string): Promise<Date | null> =>
  (await stack.db.one<{ seen_at: Date | null }>(`SELECT m.seen_at FROM memberships m JOIN users u ON u.id = m.user_id WHERE u.email = $1`, [email]))!.seen_at;

test('an administrator is told when they were last seen: any request of their browser, written a few minutes apart at most', async () => {
  const told = async () => (await operator('GET', '/administration')).body.administrators.find((a: { email: string }) => a.email === 'alice@acme.example');
  assert.notEqual((await told()).lastSeenAt, null, 'alice signed up and asked: she is seen');
  await stack.db.run(`UPDATE memberships SET seen_at = now() - interval '2 minutes' FROM users u WHERE u.id = user_id AND u.email = 'alice@acme.example'`);
  const before = await seenAt('alice@acme.example');
  await alice('GET', '/me');
  assert.deepEqual(await seenAt('alice@acme.example'), before, 'seen two minutes ago: not written again');
  await stack.db.run(`UPDATE memberships SET seen_at = now() - interval '10 minutes' FROM users u WHERE u.id = user_id AND u.email = 'alice@acme.example'`);
  await alice('GET', '/me');
  const now = (await stack.db.one<{ now: Date }>('SELECT now()'))!.now;
  assert.ok(now.getTime() - (await seenAt('alice@acme.example'))!.getTime() < 60_000, 'seen ten minutes ago: written again');
  assert.equal(new Date((await told()).lastSeenAt).getTime(), (await seenAt('alice@acme.example'))!.getTime());
});

test('a request that is refused for want of a session sees nobody', async () => {
  await stack.db.run(`UPDATE memberships SET seen_at = NULL`);
  refused(await client()('GET', '/me'), 401, 'auth.signedOut');
  assert.equal((await stack.db.one<{ n: number }>(`SELECT count(*)::int AS n FROM memberships WHERE seen_at IS NOT NULL`))!.n, 0);
});
