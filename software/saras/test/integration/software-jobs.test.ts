// The software's own calls: the server's jobs, asked for by the software with its token alone
// (decision 0022). Unset, no such route is answered; set, only the token opens them, and the job runs.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { loadConfig } from '../../src/tooling/config.ts';
import { createClient, signUp } from '../support/client.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

const TOKEN = 'the-software-token-of-the-test-0123456789';

let stack: Stack;
let anonymous: ReturnType<typeof createClient>;
before(async () => {
  stack = await startStack({ env: { SOFTWARE_TOKEN: TOKEN } });
  anonymous = createClient(() => stack.url);
});
after(() => stack.stop());

const withToken = (token: string) => (path: string) => anonymous('POST', path, {}, { 'content-type': 'application/json', authorization: `Bearer ${token}` });

test('the token is as long as a secret: a shorter one is refused by the configuration, and an empty one answers no software call', () => {
  assert.throws(() => loadConfig({ APP_SECRET: 'a-secret-of-thirty-two-characters-or-more', SOFTWARE_TOKEN: 'short' }), /SOFTWARE_TOKEN is too short/);
  assert.equal(loadConfig({ APP_SECRET: 'a-secret-of-thirty-two-characters-or-more' }).softwareToken, '');
});

test('without a token the software calls are unknown routes, whoever calls them', async () => {
  const unset = await startStack();
  try {
    const client = createClient(() => unset.url);
    for (const path of ['/software/expire-sessions', '/software/erase-past-retention', '/software/fetch-mailboxes']) {
      const answer = await client('POST', path, {}, { 'content-type': 'application/json', authorization: `Bearer ${TOKEN}` });
      assert.deepEqual([answer.status, answer.body.code], [404, 'request.unknownRoute'], path);
    }
  } finally {
    await unset.stop();
  }
});

test('the software is refused without its token, with another one, and with a member\'s session', async () => {
  const as = createClient(() => stack.url);
  assert.equal((await signUp(as, 'ada@software.example')).status, 201);
  for (const answer of [await anonymous('POST', '/software/expire-sessions', {}), await withToken('not-the-token')('/software/expire-sessions'), await as('POST', '/software/expire-sessions', {})]) {
    assert.deepEqual([answer.status, answer.body.code], [401, 'auth.softwareOnly']);
  }
});

test('with its token the software runs the job it asks for: the sessions past their date are gone, and the others stay', async () => {
  const as = createClient(() => stack.url);
  assert.equal((await signUp(as, 'bea@software.example')).status, 201);
  const member = await stack.db.one<{ id: number; in: number }>('SELECT user_id AS id, org_id AS in FROM memberships ORDER BY user_id DESC LIMIT 1');
  await stack.db.run(`INSERT INTO sessions (id, user_id, org_id, expires_at) VALUES ('expired-one', $1, $2, now() - interval '1 hour'), ('live-one', $1, $2, now() + interval '1 day')`, [member?.id, member?.in]);
  const answer = await withToken(TOKEN)('/software/expire-sessions');
  assert.deepEqual([answer.status, answer.body], [200, { ok: true }]);
  const left = await stack.db.query<{ id: string }>('SELECT id FROM sessions WHERE id IN (\'expired-one\', \'live-one\') ORDER BY id');
  assert.deepEqual(left.map((row) => row.id), ['live-one']);
});

test('each job the software may ask for is answered by the token', async () => {
  for (const path of ['/software/erase-past-retention', '/software/fetch-mailboxes']) {
    const answer = await withToken(TOKEN)(path);
    assert.deepEqual([answer.status, answer.body], [200, { ok: true }], path);
  }
});
