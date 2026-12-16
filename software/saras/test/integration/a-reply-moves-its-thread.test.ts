// A sorting line may answer a reply (decision 0092): at a fetch, an email of theirs that joins a thread standing in a step the line
// names moves it where the line says, wherever a member had put it; one in another step, and a copy of what the mailbox sent, do not.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { keepArrived } from '../../src/domain/emails/state/fetched.ts';
import type { IncomingEmail } from '../../src/domain/model/email.ts';
import { repliedTo, startingOf } from '../../src/domain/rules/state/rules.ts';
import type { Db } from '../../src/tooling/db.ts';
import { testDatabase } from '../support/database.ts';

const RULES = { starting: startingOf, replied: repliedTo };
let db: Db;
let drop: () => Promise<void>;
let mailbox: number;

/** An organisation, a member, a mailbox, and a line: a reply to a solved or archived conversation goes back to sort. */
before(async () => {
  ({ db, drop } = await testDatabase());
  const org = await db.one<{ id: number }>(`INSERT INTO organizations (name) VALUES ('Acme') RETURNING id`);
  const user = await db.one<{ id: number }>(`INSERT INTO users (email, password_hash) VALUES ('ada@acme.example', 'x') RETURNING id`);
  mailbox = (await db.one<{ id: number }>(`INSERT INTO accounts (org_id, user_id, kind, email, config_enc) VALUES ($1, $2, 'imap', 'me@acme.example', '') RETURNING id`, [org!.id, user!.id]))!.id;
  await db.run(`INSERT INTO sorting_lines (org_id, user_id, on_event, standing_in, gives_json) VALUES ($1, $2, 'reply', '{none,sink}', '{"status":"sort"}')`, [org!.id, user!.id]);
});
after(() => drop());

let n = 0;
const email = (said: Partial<IncomingEmail>): IncomingEmail => ({
  providerId: `INBOX:${++n}`, messageId: `<m${n}@client.example>`, threadId: null, refs: '', inReplyTo: '', fromName: 'Ann', fromAddr: 'ann@client.example', replyTo: '',
  to: [], cc: [], bcc: [], subject: 'Your invoice', date: new Date(Date.UTC(2026, 0, 1, 0, n)).toISOString(), bodyText: 'Hello', bodyHtml: '', attachments: [], headers: {}, ...said,
});

/** A conversation begun by Ann, which a member put in a step: its first email's Message-ID, and its thread. */
async function standingIn(status: string): Promise<{ root: string; thread: number }> {
  const first = email({});
  await db.transaction((tx) => keepArrived(tx, mailbox, 'INBOX', [first], false, RULES));
  const thread = (await db.one<{ id: number }>('SELECT thread_ref AS id FROM emails WHERE message_id = $1', [first.messageId]))!.id;
  await db.run('UPDATE threads SET status = $1 WHERE id = $2', [status, thread]);
  return { root: first.messageId!, thread };
}

const replyTo = (root: string, said: Partial<IncomingEmail> = {}): IncomingEmail => email({ inReplyTo: root, refs: root, subject: 'Re: Your invoice', ...said });
const stands = async (thread: number): Promise<[string, string | null]> =>
  ((row) => [row!.status, row!.status_rule])(await db.one<{ status: string; status_rule: string | null }>('SELECT status, status_rule FROM threads WHERE id = $1', [thread]));

test('a reply to a solved conversation puts it back to sort, and says a rule did', async () => {
  const { root, thread } = await standingIn('none');
  await db.transaction((tx) => keepArrived(tx, mailbox, 'INBOX', [replyTo(root)], false, RULES));
  assert.deepEqual(await stands(thread), ['sort', 'sorting']);
});

test('and to an archived one, which the line names by its kind', async () => {
  const { root, thread } = await standingIn('ignored');
  await db.transaction((tx) => keepArrived(tx, mailbox, 'INBOX', [replyTo(root)], false, RULES));
  assert.deepEqual(await stands(thread), ['sort', 'sorting']);
});

test('a reply to a conversation in our camp leaves it there: the line does not name that step', async () => {
  const { root, thread } = await standingIn('todo');
  await db.transaction((tx) => keepArrived(tx, mailbox, 'INBOX', [replyTo(root)], false, RULES));
  assert.deepEqual(await stands(thread), ['todo', null]);
});

test('a copy the mailbox received of what it sent is no reply of theirs', async () => {
  const { root, thread } = await standingIn('none');
  const ours = replyTo(root, { fromAddr: 'me@acme.example' });
  await db.transaction((tx) => keepArrived(tx, mailbox, 'Sent', [ours], true, RULES));
  await db.transaction((tx) => keepArrived(tx, mailbox, 'INBOX', [{ ...ours, providerId: 'INBOX:copy' }], false, RULES));
  assert.deepEqual(await stands(thread), ['none', null]);
});
