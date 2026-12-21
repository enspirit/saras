// Someone writes in a conversation again (decision 0126): at a fetch, an email that joins a thread standing in a step a line on
// someone writing names gives it what the most precise of those lines says, wherever a member had put it. An email we sent from
// another mail client counts; what saras sent, and a copy the mailbox received of it, do not.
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
let org: number;

/** An organisation, a member and a mailbox. */
before(async () => {
  ({ db, drop } = await testDatabase());
  org = (await db.one<{ id: number }>(`INSERT INTO organizations (name) VALUES ('Acme') RETURNING id`))!.id;
  const user = await db.one<{ id: number }>(`INSERT INTO users (email, password_hash) VALUES ('ada@acme.example', 'x') RETURNING id`);
  mailbox = (await db.one<{ id: number }>(`INSERT INTO accounts (org_id, user_id, kind, email, config_enc) VALUES ($1, $2, 'imap', 'me@acme.example', '') RETURNING id`, [org, user!.id]))!.id;
});
after(() => drop());

/** A line on someone writing again, for every mailbox of the organisation: the steps it names, what it gives, and of whom it speaks. */
const writing = (steps: string, status: string, pattern: string | null = null): Promise<unknown> =>
  db.run(`INSERT INTO sorting_lines (org_id, pattern, gives_json, on_event, standing_in) VALUES ($1, $2, $3, 'write', $4)`, [org, pattern, JSON.stringify({ status }), steps]);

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
const fetched = (emails: IncomingEmail[], sent = false): Promise<unknown> => db.transaction((tx) => keepArrived(tx, mailbox, sent ? 'Sent' : 'INBOX', emails, sent, RULES));
const stands = async (thread: number): Promise<[string, string | null]> =>
  ((row) => [row!.status, row!.status_rule])(await db.one<{ status: string; status_rule: string | null }>('SELECT status, status_rule FROM threads WHERE id = $1', [thread]));

test('without a line on someone writing, a reply moves nothing', async () => {
  const { root, thread } = await standingIn('closed');
  await fetched([replyTo(root)]);
  assert.deepEqual(await stands(thread), ['closed', null]);
  await writing('{active,done}', 'sort');
});

for (const status of ['closed', 'ours', 'waiting']) {
  test(`a reply to a conversation in ${status} brings it back to sort, and says a rule did`, async () => {
    const { root, thread } = await standingIn(status);
    await fetched([replyTo(root)]);
    assert.deepEqual(await stands(thread), ['sort', 'sorting']);
  });
}

test('a reply to an archived conversation leaves it there: a sender dropped stays dropped', async () => {
  const { root, thread } = await standingIn('dropped');
  await fetched([replyTo(root)]);
  assert.deepEqual(await stands(thread), ['dropped', null]);
});

test('an email we sent from another mail client, read in the folder of what was sent, brings it back too', async () => {
  const { root, thread } = await standingIn('closed');
  await fetched([replyTo(root, { fromAddr: 'me@acme.example', providerId: 'Sent:1' })], true);
  assert.deepEqual(await stands(thread), ['sort', 'sorting']);
});

test('what saras sent, and the copy the mailbox received of it, bring nothing back', async () => {
  const { root, thread } = await standingIn('closed');
  const ours = replyTo(root, { fromAddr: 'me@acme.example' });
  await db.run(`INSERT INTO emails (account_id, folder, sent, provider_id, message_id, from_addr, subject, date, thread_ref) VALUES ($1, 'Sent', true, 'saras:1', $2, 'me@acme.example', 'Re: Your invoice', now(), $3)`, [mailbox, ours.messageId, thread]);
  await fetched([{ ...ours, providerId: 'Sent:2' }], true);
  await fetched([{ ...ours, providerId: 'INBOX:copy' }]);
  assert.deepEqual(await stands(thread), ['closed', null]);
});

test('the most precise line speaks: one of who wrote, which names Archived, before one of anyone', async () => {
  await writing('{sink}', 'ours', '@client.example');
  const { root, thread } = await standingIn('dropped');
  await fetched([replyTo(root)]);
  assert.deepEqual(await stands(thread), ['ours', 'sorting']);
});
