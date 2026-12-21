// A sender dropped stays dropped (decision 0126): a line on a conversation that starts archives what promo begins, one whose first
// email answers an email saras does not hold included; what they write again there leaves it archived, since Archived is no step a
// conversation comes back to sort from; and the database keeps no new line on a reply or on any email.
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

/** An organisation as it starts, a member, a mailbox, and a line: what promo begins is archived. */
before(async () => {
  ({ db, drop } = await testDatabase());
  const org = (await db.one<{ id: number }>(`INSERT INTO organizations (name) VALUES ('Acme') RETURNING id`))!.id;
  const user = (await db.one<{ id: number }>(`INSERT INTO users (email, password_hash) VALUES ('ada@acme.example', 'x') RETURNING id`))!.id;
  mailbox = (await db.one<{ id: number }>(`INSERT INTO accounts (org_id, user_id, kind, email, config_enc) VALUES ($1, $2, 'imap', 'me@acme.example', '') RETURNING id`, [org, user]))!.id;
  await db.run(`INSERT INTO sorting_lines (org_id, user_id, pattern, on_event, gives_json) VALUES ($1, $2, 'promo@shop.example', 'start', '{"status":"dropped"}')`, [org, user]);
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
  assert.deepEqual(await stands(await threadOf(first.messageId!)), ['dropped', 'sorting']);
});

test('and one whose first email answers an email saras does not hold', async () => {
  const first = email({ inReplyTo: '<gone@shop.example>', refs: '<gone@shop.example>', subject: 'Re: Sale' });
  await fetched([first]);
  assert.deepEqual(await stands(await threadOf(first.messageId!)), ['dropped', 'sorting']);
});

test('the sender writing again there leaves it archived', async () => {
  const first = email({});
  await fetched([first]);
  const thread = await threadOf(first.messageId!);
  await fetched([email({ inReplyTo: first.messageId!, refs: first.messageId!, subject: 'Re: Sale' })]);
  assert.deepEqual(await stands(thread), ['dropped', 'sorting']);
});
