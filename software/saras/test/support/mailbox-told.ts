// What the tests of what becomes of the emails in their mailbox share (decision 0100): a stack with a member whose IMAP mailbox is
// connected, the software's clock, time dated back rather than waited for, and what is looked at in the mailbox and in saras.
import assert from 'node:assert/strict';
import { createClient, signUp } from './client.ts';
import type { ApiClient } from './client.ts';
import { connectInbox } from './connected-mailbox.ts';
import { startStack } from './stack.ts';
import type { Stack } from './stack.ts';

const TOKEN = 'the-software-token-of-the-test-0123456789';
export const QUOTE = 'Demande de devis pour 20 licences';

export interface Begun { stack: Stack; me: ApiClient; mailbox: number; emailId: number; software: () => Promise<unknown>; due: () => Promise<unknown>; days: (n: number) => Promise<unknown> }

async function begun(): Promise<Begun> {
  const stack = await startStack({ env: { SOFTWARE_TOKEN: TOKEN } });
  const me = createClient(() => stack.url);
  const anonymous = createClient(() => stack.url);
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  const mailbox = await connectInbox(me, stack.imapAccount, true);
  const threads = (await me('GET', '/threads?box=all')).body.threads as { emailId: number; subject: string }[];
  const emailId = threads.find((t) => t.subject === QUOTE)!.emailId;
  const software = async () => assert.equal((await anonymous('POST', '/software/apply-mailbox-rules', {}, { 'content-type': 'application/json', authorization: `Bearer ${TOKEN}` })).status, 200);
  // The time to take a move back is the time a reply waits, an hour under the tests: since when a thread is to tell is dated back,
  // rather than waited for, and so is what the mailbox held then.
  const due = async () => {
    await stack.db.run(`UPDATE threads SET tell_since = tell_since - interval '2 hours', told_at = told_at - interval '2 hours'`);
    await stack.db.run(`UPDATE emails SET created_at = created_at - interval '2 hours'`);
  };
  // Days are not waited for either: since when the threads stand where they do is dated back, and when their mailbox was told.
  const days = (n: number) => stack.db.run(`UPDATE threads SET stood_since = stood_since - make_interval(days => $1), told_at = told_at - make_interval(days => $1)`, [n]);
  return { stack, me, mailbox, emailId, software, due, days };
}

/** A test on a stack of its own, stopped after it. */
export const onAStack = (fn: (begun: Begun) => Promise<void>) => async (): Promise<void> => {
  const it = await begun();
  try {
    await fn(it);
  } finally {
    await it.stack.stop();
  }
};

/** Where the request for a quote is in the mailbox, and its flags. */
export const whereIsTheQuote = (stack: Stack): { folder: string; flags: string[] }[] =>
  ['INBOX', 'Archive', 'Trash'].flatMap((folder) => stack.folderHolds(folder).filter((m) => m.raw.includes(QUOTE)).map((m) => ({ folder, flags: m.flags })));

/** The cases of the organisation: where a thread stands, and what becomes of its emails. */
export const READ = { standingIn: ['active', 'done', 'sink'], effect: 'read' };
export const ARCHIVE = { standingIn: ['done', 'sink'], effect: 'archive' };

/** The folder the mailbox archives in, and the cases written. */
export async function saying(me: ApiClient, mailbox: number, ...cases: object[]): Promise<number[]> {
  assert.deepEqual((await me('PUT', `/mailboxes/${mailbox}/archive-folder`, { folder: 'Archive' })).body, { archiveFolder: 'Archive' });
  const written = [];
  for (const one of cases) written.push(await me('POST', '/sorting-lines', { on: 'in', ...one, gives: {} }));
  assert.deepEqual(written.map((w) => w.status), cases.map(() => 200));
  return written.map((w) => w.body.line.id);
}

export const move = async (me: ApiClient, emailId: number, status: string) => assert.equal((await me('POST', `/emails/${emailId}/status`, { status })).status, 200);

/** The folders saras knows the request for a quote in, and whether it knows it by the number IMAP gives it there. */
export const quoteKnownIn = async (stack: Stack): Promise<string[]> =>
  (await stack.db.query<{ folder: string; numbered: boolean }>(`SELECT folder, provider_id LIKE '%:%' AS numbered FROM emails WHERE subject = $1`, [QUOTE])).map((e) => `${e.folder}${e.numbered ? '' : '?'}`);

/** How many threads have something to tell their mailbox, and what the mailbox of the quote was told. */
export const toTell = async (stack: Stack): Promise<number> => (await stack.db.query<{ n: number }>('SELECT count(*)::int AS n FROM threads WHERE tell_since IS NOT NULL'))[0]!.n;
export const toldOfTheQuote = async (stack: Stack) =>
  (await stack.db.query('SELECT t.told_read AS read, t.told_place AS place FROM threads t JOIN emails e ON e.thread_ref = t.id WHERE e.subject = $1', [QUOTE]))[0];
