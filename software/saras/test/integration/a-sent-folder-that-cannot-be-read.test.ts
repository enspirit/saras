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

type Reader = Parameters<Parameters<ReturnType<MailService['providerFor']>['reading']>[0]>[0];

/** The fetching of a server whose mailboxes are read otherwise than they are. */
function fetchingWith(otherwise: Partial<Reader>) {
  const config = loadConfig({ APP_SECRET: 'test-secret-test-secret-test-secret-0123', OPENROUTER_API_KEY: 'sk-or-test', OPENROUTER_BASE_URL: 'http://127.0.0.1:9', OPENROUTER_MODEL: 'test/model' });
  const mail = createMailService({ db: stack.db, vault: stack.vault, config });
  const refusing: MailService = { ...mail, providerFor: (account) => ({ ...mail.providerFor(account), reading: (fn) => mail.providerFor(account).reading((reader) => fn({ ...reader, ...otherwise })) }) };
  return createSync({ db: stack.db, mail: refusing, config, llm: createOpenRouter({ baseUrl: config.openrouter.baseUrl }), vault: stack.vault });
}

test('what arrived is kept and counted, and the problem is told, when what the mailbox sent cannot be read', async () => {
  const before = (await me('GET', '/threads?box=sort')).body.threads.length;
  await stack.arrives('INBOX', NEW);
  const result = await fetchingWith({ sentFolder: () => Promise.reject(new Error('the folder of sent messages cannot be read')) }).syncAccount(await stack.db.transaction((tx) => mailboxKept(tx, mailbox)));
  assert.deepEqual([result.fetched, result.error?.code], [1, 'sync.fetchFailed']);
  const threads: { subject: string }[] = (await me('GET', '/threads?box=sort')).body.threads;
  assert.equal(threads.length, before + 1);
  assert.ok(threads.some((thread) => thread.subject === 'Une question'));
});

test('a server that cannot say which messages are answered: what the mailbox sent is read from its top instead, and nothing is told wrong', async () => {
  const ours = ['From: me@corp.example', 'To: lea@ailleurs.example', 'Subject: Une proposition', 'Message-ID: <ours-1@corp.example>', `Date: ${new Date(Date.now() - 3_600_000).toUTCString()}`, '', 'Bonjour, une proposition.'];
  await stack.arrives('Sent', ours);
  // A fetch passes it: it joins no thread kept.
  assert.equal((await me('POST', `/mailboxes/${mailbox}/fetch`)).body.error, null);
  await stack.arrives('INBOX', ['From: lea@ailleurs.example', 'To: me@corp.example', 'Subject: Re: Une proposition', 'Message-ID: <answer-1@ailleurs.example>', 'In-Reply-To: <ours-1@corp.example>', `Date: ${new Date().toUTCString()}`, '', 'Volontiers.']);
  const unable = fetchingWith({ listAnswered: () => Promise.reject(new Error('BAD Unknown search key')) });
  const result = await unable.syncAccount(await stack.db.transaction((tx) => mailboxKept(tx, mailbox)));
  assert.deepEqual([result.fetched, result.toCome, result.error], [1, 0, null]);
  const sent = await stack.db.query<{ subject: string }>('SELECT subject FROM emails WHERE sent');
  assert.deepEqual(sent.map((row) => row.subject), ['Une proposition']);
});
