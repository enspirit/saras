// A sorting line may answer any email of theirs (decision 0103): at a fetch, what the sender writes is put where the line says, a
// conversation it starts as one it answers in, whatever a line on a reply says; and the line is kept by the database as written.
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
let user: number;

/** An organisation, a member, a mailbox, and two lines: a reply to a solved or archived conversation goes back to sort; what promo writes is archived. */
before(async () => {
  ({ db, drop } = await testDatabase());
  org = (await db.one<{ id: number }>(`INSERT INTO organizations (name) VALUES ('Acme') RETURNING id`))!.id;
  user = (await db.one<{ id: number }>(`INSERT INTO users (email, password_hash) VALUES ('ada@acme.example', 'x') RETURNING id`))!.id;
  mailbox = (await db.one<{ id: number }>(`INSERT INTO accounts (org_id, user_id, kind, email, config_enc) VALUES ($1, $2, 'imap', 'me@acme.example', '') RETURNING id`, [org, user]))!.id;
  await db.run(`INSERT INTO sorting_lines (org_id, user_id, on_event, standing_in, gives_json) VALUES ($1, $2, 'reply', '{done,sink}', '{"status":"sort"}')`, [org, user]);
  await db.run(`INSERT INTO sorting_lines (org_id, user_id, pattern, on_event, gives_json) VALUES ($1, $2, 'promo@shop.example', 'email', '{"status":"ignored"}')`, [org, user]);
});
after(() => drop());

let n = 0;
const email = (said: Partial<IncomingEmail>): IncomingEmail => ({
  providerId: `INBOX:${++n}`, messageId: `<m${n}@shop.example>`, threadId: null, refs: '', inReplyTo: '', fromName: 'Promo', fromAddr: 'promo@shop.example', replyTo: '',
  to: [], cc: [], bcc: [], subject: 'Sale', date: new Date(Date.UTC(2026, 0, 1, 0, n)).toISOString(), bodyText: 'Hello', bodyHtml: '', attachments: [], headers: {}, ...said,
});

const fetched = (emails: IncomingEmail[]): Promise<unknown> => db.transaction((tx) => keepArrived(tx, mailbox, 'INBOX', emails, false, RULES));
const threadOf = async (messageId: string): Promise<number> => (await db.one<{ id: number }>('SELECT thread_ref AS id FROM emails WHERE message_id = $1', [messageId]))!.id;
const stands = async (thread: number): Promise<[string, string | null]> =>
  ((row) => [row!.status, row!.status_rule])(await db.one<{ status: string; status_rule: string | null }>('SELECT status, status_rule FROM threads WHERE id = $1', [thread]));

test('a conversation the sender starts is archived, and says a rule did', async () => {
  const first = email({});
  await fetched([first]);
  assert.deepEqual(await stands(await threadOf(first.messageId!)), ['ignored', 'sorting']);
});

test('and one whose first email answers an email saras does not hold', async () => {
  const first = email({ inReplyTo: '<gone@shop.example>', refs: '<gone@shop.example>', subject: 'Re: Sale' });
  await fetched([first]);
  assert.deepEqual(await stands(await threadOf(first.messageId!)), ['ignored', 'sorting']);
});

test('the sender writing again in a solved conversation archives it, and does not put it back to sort', async () => {
  const first = email({});
  await fetched([first]);
  const thread = await threadOf(first.messageId!);
  await db.run(`UPDATE threads SET status = 'none', status_rule = NULL WHERE id = $1`, [thread]);
  await fetched([email({ inReplyTo: first.messageId!, refs: first.messageId!, subject: 'Re: Sale' })]);
  assert.deepEqual(await stands(thread), ['ignored', 'sorting']);
});

test('somebody else answering there puts it back to sort, as the line on a reply says', async () => {
  const first = email({});
  await fetched([first]);
  const thread = await threadOf(first.messageId!);
  await fetched([email({ fromAddr: 'ann@client.example', inReplyTo: first.messageId!, refs: first.messageId!, subject: 'Re: Sale' })]);
  assert.deepEqual(await stands(thread), ['sort', 'sorting']);
});

test('a line on any email names no step, and speaks of something', async () => {
  const refused = (sql: string): Promise<void> => assert.rejects(db.run(sql, [org, user]));
  await refused(`INSERT INTO sorting_lines (org_id, user_id, pattern, on_event, standing_in, gives_json) VALUES ($1, $2, 'a@shop.example', 'email', '{none}', '{"status":"ignored"}')`);
  await refused(`INSERT INTO sorting_lines (org_id, user_id, on_event, gives_json) VALUES ($1, $2, 'email', '{"status":"ignored"}')`);
});
