// A fetch reads what arrived, then what the mailbox sent. A folder of sent messages that cannot be
// read is told as the problem of the fetch, and hides nothing of what arrived: it is kept, counted,
// and listed as any email.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createSync } from '../../src/domain/mailboxes/fetch-mailbox.ts';
import { mailboxKept } from '../../src/domain/mailboxes/state/mailboxes.ts';
import { loadConfig } from '../../src/tooling/config.ts';
import { createOpenRouter } from '../../src/tooling/llm/openrouter.ts';
import { createMailService } from '../../src/tooling/mail/mail-service.ts';
import type { MailService } from '../../src/tooling/mail/mail-service.ts';
import { createClient, signUp } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

let stack: Stack;
let mailbox: number;
const me = createClient(() => stack.url);

before(async () => {
  stack = await startStack();
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  mailbox = await connectInbox(me, stack.imapAccount);
});
after(() => stack.stop());

const NEW = [
  'From: "Paul Durand" <paul@autre.example>', 'To: me@corp.example', 'Subject: Une question', 'Message-ID: <question-1@autre.example>',
  `Date: ${new Date().toUTCString()}`, 'Content-Type: text/plain; charset=utf-8', '', 'Bonjour, une question.',
];

/** The fetching of a server whose mailboxes cannot say what they sent. */
function fetchingWithoutSent() {
  const config = loadConfig({ APP_SECRET: 'test-secret-test-secret-test-secret-0123', OPENROUTER_API_KEY: 'sk-or-test', OPENROUTER_BASE_URL: 'http://127.0.0.1:9', OPENROUTER_MODEL: 'test/model' });
  const mail = createMailService({ db: stack.db, vault: stack.vault, config });
  const refusing: MailService = { ...mail, providerFor: (account) => ({ ...mail.providerFor(account), listSent: () => Promise.reject(new Error('the folder of sent messages cannot be read')) }) };
  return createSync({ db: stack.db, mail: refusing, config, llm: createOpenRouter({ baseUrl: config.openrouter.baseUrl }), vault: stack.vault });
}

test('what arrived is kept and counted, and the problem is told, when what the mailbox sent cannot be read', async () => {
  const before = (await me('GET', '/threads?box=sort')).body.threads.length;
  await stack.arrives('INBOX', NEW);
  const result = await fetchingWithoutSent().syncAccount(await stack.db.transaction((tx) => mailboxKept(tx, mailbox)));
  assert.deepEqual([result.fetched, result.error?.code], [1, 'sync.fetchFailed']);
  const threads: { subject: string }[] = (await me('GET', '/threads?box=sort')).body.threads;
  assert.equal(threads.length, before + 1);
  assert.ok(threads.some((thread) => thread.subject === 'Une question'));
});
