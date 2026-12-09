// The emails kept before threads were given their thread (migration 0017): each is given the
// thread its conversation is, as a fetched email is, and the two ways of finding it agree. The
// values they had for the attributes are their thread's since (migration 0018).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { threadKeyOf } from '../../src/domain/emails/computations/threads.ts';
import { keepFetched } from '../../src/domain/emails/state/emails.ts';
import type { Db } from '../../src/tooling/db.ts';
import { migrate } from '../../src/tooling/db/migrate.ts';
import { MIGRATIONS } from '../../src/tooling/db/migrations.ts';
import { testDatabase } from '../support/database.ts';

interface Headed {
  providerId: string;
  messageId: string | null;
  threadId: string | null;
  refs: string;
  inReplyTo: string;
}

interface Kept extends Headed {
  key: string;
  thread: number | null;
}

const BEFORE_THREADS = MIGRATIONS.findIndex((migration) => migration.id === '0017-emails-belong-to-a-thread');

const EMAILS: Omit<Headed, 'inReplyTo'>[] = [
  { providerId: 'INBOX:1', messageId: '<a@x>', threadId: 'gm-1', refs: '' },
  { providerId: 'INBOX:2', messageId: '<b@x>', threadId: 'gm-1', refs: '' },
  { providerId: 'INBOX:3', messageId: '<root@x>', threadId: null, refs: '' },
  { providerId: 'INBOX:4', messageId: '<c@x>', threadId: null, refs: '<root@x>' },
  { providerId: 'INBOX:5', messageId: '<d@x>', threadId: null, refs: '<root@x> <c@x>' },
  { providerId: 'INBOX:6', messageId: null, threadId: null, refs: '' },
];

/** The values two emails of one conversation had for attributes 7 and 8, when an email kept its own. */
const VALUES: Record<string, string> = { 'INBOX:3': '{"7":{"value":"1"}}', 'INBOX:4': '{"7":{"value":"2"},"8":{"value":"1"}}' };

/** An organisation, its member and a mailbox, with the emails kept before threads. */
async function keptBefore(db: Db): Promise<void> {
  await migrate(db, MIGRATIONS.slice(0, BEFORE_THREADS));
  const org = await db.one<{ id: number }>(`INSERT INTO organizations (name) VALUES ('Acme') RETURNING id`);
  const user = await db.one<{ id: number }>(`INSERT INTO users (email, password_hash) VALUES ('a@acme.example', 'x') RETURNING id`);
  const account = await db.one<{ id: number }>(
    `INSERT INTO accounts (org_id, user_id, kind, email, config_enc) VALUES ($1, $2, 'imap', 'me@acme.example', '') RETURNING id`,
    [org!.id, user!.id],
  );
  for (const email of EMAILS) {
    await db.run(
      `INSERT INTO emails (account_id, provider_id, message_id, thread_id, refs, status, date, attributes_json) VALUES ($1, $2, $3, $4, $5, 'needs_reply', now(), $6)`,
      [account!.id, email.providerId, email.messageId, email.threadId, email.refs, VALUES[email.providerId] ?? '{}'],
    );
  }
}

async function keptNow(db: Db): Promise<Kept[]> {
  const rows = await db.query<{ provider_id: string; message_id: string | null; thread_id: string | null; refs: string; key: string; thread: number | null }>(
    `SELECT e.provider_id, e.message_id, e.thread_id, e.refs, t.key, e.thread_ref AS thread FROM emails e JOIN threads t ON t.id = e.thread_ref ORDER BY e.provider_id`,
  );
  return rows.map((row) => ({ providerId: row.provider_id, messageId: row.message_id, threadId: row.thread_id, refs: row.refs, inReplyTo: '', key: row.key, thread: row.thread }));
}

test('the emails kept before are given their threads, as a fetched email is', async () => {
  const { db, drop } = await testDatabase('new');
  try {
    await keptBefore(db);
    await migrate(db);
    const kept = await keptNow(db);
    assert.equal(kept.length, EMAILS.length, 'every email is given a thread');
    for (const row of kept) assert.equal(row.key, threadKeyOf(row), `${row.providerId} is in the thread a fetched email would be in`);
    const threadOf = (providerId: string) => kept.find((row) => row.providerId === providerId)!.thread;
    assert.equal(threadOf('INBOX:1'), threadOf('INBOX:2'), 'the provider thread is one thread');
    assert.equal(threadOf('INBOX:3'), threadOf('INBOX:4'), 'a reply is in the thread of its root');
    assert.equal(threadOf('INBOX:4'), threadOf('INBOX:5'), 'a reply to a reply is in the same thread');
    assert.notEqual(threadOf('INBOX:1'), threadOf('INBOX:3'));
    assert.notEqual(threadOf('INBOX:6'), threadOf('INBOX:3'), 'an email with no headers is its own thread');
    const values = await db.query<{ id: number; attributes_json: string }>(`SELECT id, attributes_json FROM threads WHERE attributes_json <> '{}'`);
    assert.deepEqual(values.map((t) => [t.id, JSON.parse(t.attributes_json)]), [[threadOf('INBOX:5'), { 7: { value: '2' }, 8: { value: '1' } }]], 'a thread has the values of its emails, the newer over the older');
  } finally {
    await drop();
  }
});

/** An email as a provider hands it over, with only the headers the thread is found by. */
const fetched = (providerId: string, messageId: string, inReplyTo: string) => ({
  providerId,
  messageId,
  threadId: null,
  refs: '',
  inReplyTo,
  fromName: 'Sam',
  fromAddr: 'sam@whitfield.example',
  replyTo: '',
  to: [],
  cc: [],
  bcc: [],
  subject: 'Question',
  date: '2026-12-08T10:00:00.000Z',
  bodyText: 'Hi',
  bodyHtml: '',
  attachments: [],
  headers: {},
});

/** A mailbox of an organisation, as the migrations leave a database: its id. */
async function aMailbox(db: Db): Promise<number> {
  const org = await db.one<{ id: number }>(`INSERT INTO organizations (name) VALUES ('Acme') RETURNING id`);
  const user = await db.one<{ id: number }>(`INSERT INTO users (email, password_hash) VALUES ('a@acme.example', 'x') RETURNING id`);
  const account = await db.one<{ id: number }>(
    `INSERT INTO accounts (org_id, user_id, kind, email, config_enc) VALUES ($1, $2, 'imap', 'me@acme.example', '') RETURNING id`,
    [org!.id, user!.id],
  );
  return account!.id;
}

test('a reply that names only the email it answers, by In-Reply-To, is in its thread', async () => {
  const { db, drop } = await testDatabase('new');
  try {
    await migrate(db);
    const mailbox = await aMailbox(db);
    const root = fetched('INBOX:1', '<r@x>', '');
    const reply = fetched('INBOX:2', '<c@x>', '<r@x>');
    const replyToReply = fetched('INBOX:3', '<d@x>', '<c@x>');
    for (const email of [root, reply, replyToReply]) await keepFetched(db, mailbox, 'INBOX', email);
    const threads = await db.query<{ thread_ref: number }>(`SELECT thread_ref FROM emails ORDER BY provider_id`);
    assert.equal(threads.length, 3);
    assert.equal(new Set(threads.map((row) => row.thread_ref)).size, 1, 'the root, its reply and the reply to the reply are one thread');
    assert.equal((await db.one<{ in_reply_to: string }>(`SELECT in_reply_to FROM emails WHERE provider_id = 'INBOX:2'`))?.in_reply_to, '<r@x>');
    assert.deepEqual(await db.query(`SELECT status FROM threads`), [{ status: 'sort' }], 'which started to sort, and stands there still');
  } finally {
    await drop();
  }
});
