// A session's token is the browser's cookie, and the table keeps only its hash: a read of the
// table signs nobody in, and the number of a session does not sign in either.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { after, before, test } from 'node:test';
import { createClient, signUp } from '../support/client.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

let stack: Stack;
before(async () => (stack = await startStack()));
after(() => stack.stop());

test('the token of a session is kept as its hash, and neither the table nor its numbers sign anybody in', async () => {
  const alice = createClient(() => stack.url);
  const answer = await signUp(alice, 'alice@acme.example');
  assert.equal(answer.status, 201);
  const token = /^sid=([^;]+)/.exec(answer.headers.getSetCookie().find((c) => c.startsWith('sid=')) ?? '')?.[1] ?? '';
  assert.ok(token.length >= 40);
  const rows = await stack.db.query<{ id: string; token_hash: string }>('SELECT id, token_hash FROM sessions');
  assert.equal(rows.length, 1);
  assert.equal(rows[0]!.token_hash, createHash('sha256').update(token).digest('hex'));
  assert.ok(!JSON.stringify(rows).includes(token), 'the token is in no column');
  const me = (cookie: string) => fetch(`${stack.url}/api/me`, { headers: { cookie: `sid=${cookie}` } }).then((r) => r.status);
  assert.equal(await me(rows[0]!.id), 401, 'the number of a session is not its token');
  assert.equal(await me(token), 200, 'its token is');
});
