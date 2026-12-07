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

test('an operator is given the figures of the installation, by organisation and by membership', async () => {
  const answer = await operator('GET', '/administration');
  assert.equal(answer.status, 200);
  const figures = answer.body;
  assert.equal(figures.kpis.organizations, 2);
  assert.equal(figures.kpis.accounts, 3);
  assert.equal(figures.kpis.accountsNew, 3);
  const acme = figures.organizations.find((o: { name: string }) => o.name === 'Acme');
  assert.deepEqual([acme.members, acme.administrators, acme.writing, acme.hasKey], [2, 1, 'none', false]);
  const administrators = figures.administrators.filter((a: { organization: string }) => a.organization === 'Acme');
  assert.deepEqual(administrators.map((a: { email: string }) => a.email), ['alice@acme.example']);
});

test('an administrator is told with their address, and no other member is', async () => {
  const raw = (await operator('GET', '/administration')).raw.toString('utf8');
  for (const address of ['alice@acme.example', 'ops@platform.example']) assert.equal(raw.includes(address), true, `${address} is an administrator's`);
  assert.equal(raw.includes('bruno@acme.example'), false, 'a member who is not an administrator is not told');
});
