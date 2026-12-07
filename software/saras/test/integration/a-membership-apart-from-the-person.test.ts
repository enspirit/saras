// The membership of a person is kept apart from the person, and a session says which
// organisation it acts in.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createClient, join, signUp } from '../support/client.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

let stack: Stack;
after(() => stack?.stop());
const client = () => createClient(() => stack.url);
const alice = client(); // administrator of Acme
const bruno = client(); // member of Acme
const zoe = client(); // administrator of another organisation

interface Told {
  email: string;
  role: string;
  organization: { name: string };
}

/** What a browser holding this session is told of itself. */
async function toldTo(session: string): Promise<{ status: number; body: Told }> {
  const answer = await fetch(`${stack.url}/api/me`, { headers: { cookie: `sid=${session}` } });
  return { status: answer.status, body: (await answer.json()) as Told };
}

test('a session acts in the organisation the person is a member of, and in no other', async () => {
  stack = await startStack();
  assert.equal((await signUp(alice, 'alice@acme.example', 'Acme')).status, 201);
  assert.equal((await signUp(zoe, 'zoe@other.example', 'Other')).status, 201);
  await join(alice, bruno, 'bruno@acme.example');
  const opened = await stack.db.query<{ said: string }>(`SELECT u.email || ' in ' || o.name AS said FROM sessions s JOIN users u ON u.id = s.user_id JOIN organizations o ON o.id = s.org_id ORDER BY u.id`);
  assert.deepEqual(opened.map((s) => s.said), ['alice@acme.example in Acme', 'zoe@other.example in Other', 'bruno@acme.example in Acme']);
  await stack.db.run(`INSERT INTO sessions (id, token_hash, user_id, org_id, expires_at) SELECT 'row-opened-before', encode(sha256('opened-before'::bytea), 'hex'), u.id, m.org_id, now() + interval '1 day' FROM users u JOIN memberships m ON m.user_id = u.id WHERE u.email = 'bruno@acme.example'`);
  const before = await toldTo('opened-before');
  assert.deepEqual([before.status, before.body.email, before.body.role, before.body.organization.name], [200, 'bruno@acme.example', 'user', 'Acme']);
  // One that names an organisation the person is not a member of is nobody's.
  await stack.db.run(`UPDATE sessions SET org_id = (SELECT id FROM organizations WHERE name = 'Other') WHERE id = 'row-opened-before'`);
  assert.equal((await toldTo('opened-before')).status, 401);
});

test('a role is read from the membership: one given by another server is the member\'s at the next request', async () => {
  assert.equal((await bruno('GET', '/members')).status, 403);
  await stack.db.run(`UPDATE memberships SET role = 'admin' WHERE user_id = (SELECT id FROM users WHERE email = 'bruno@acme.example')`);
  const members = await bruno('GET', '/members');
  assert.equal(members.status, 200);
  assert.deepEqual(members.body.map((m: { email: string; role: string }) => `${m.email} as ${m.role}`), ['alice@acme.example as admin', 'bruno@acme.example as admin']);
  assert.equal((await bruno('GET', '/me')).body.role, 'admin');
  assert.equal((await zoe('GET', '/members')).body.length, 1, 'and nobody is a member of another organisation for it');
});
