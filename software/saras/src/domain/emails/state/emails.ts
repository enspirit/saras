// State: the emails saras keeps, each in its thread, and where that thread stands.
import type { Sql } from '../../../tooling/db.ts';
import { htmlToKeep, textToKeep } from '../computations/emails.ts';
import { threadKeyOf } from '../computations/threads.ts';
import type { ThreadsKept } from '../computations/threads.ts';
import type { EmailRow, IncomingEmail, ThreadHeaders } from '../../model/email.ts';
import { Refusal } from '../../refusal.ts';
import type { Actor } from '../../world.ts';
import { mayUse } from '../../mailboxes/state/mailboxes.ts';

/** Where an email stands and the values of its attributes are its thread's: its queries join the thread as `t`, and select what it holds. */
export const THREAD_OF_EMAIL = 'JOIN threads t ON t.id = e.thread_ref';
export const HELD_BY_THREAD = 't.status, t.attributes_json';

/** An email row joined with the address of the mailbox it belongs to. */
export type OwnedEmailRow = EmailRow & { account_email: string; account_shared: boolean; account_kind: string };

/** The email with this number, if the member may use its mailbox. Refused as not found otherwise: what one may not see does not exist. */
export async function emailFor(db: Sql, { member, organization }: Actor, id: unknown): Promise<OwnedEmailRow> {
  const row = await db.one<OwnedEmailRow>(
    `SELECT e.*, ${HELD_BY_THREAD}, a.email AS account_email, a.shared AS account_shared, a.kind AS account_kind FROM emails e ${THREAD_OF_EMAIL} JOIN accounts a ON a.id = e.account_id WHERE e.id = $1 AND ${mayUse('$2', '$3')}`,
    [Number(id) || 0, organization.id, member.id],
  );
  if (!row) throw new Refusal('notFound', 'emails.notFound');
  return row;
}

/**
 * The emails a proposal is to be written for: the newest of each thread that stands in our camp, when it was received (a reply sent
 * after it leaves nothing to propose), has content, and has neither a proposal nor a reply yet. Most recent first.
 */
export const emailsAwaitingProposal = (db: Sql, mailboxId: number, limit: number): Promise<EmailRow[]> =>
  db.query<EmailRow>(
    `SELECT e.*, ${HELD_BY_THREAD} FROM emails e ${THREAD_OF_EMAIL}
     WHERE e.account_id = $1 AND t.status = 'todo' AND NOT e.sent AND e.body_text != ''
       AND NOT EXISTS (SELECT 1 FROM emails n WHERE n.thread_ref = e.thread_ref AND (n.date, n.id) > (e.date, e.id))
       AND NOT EXISTS (SELECT 1 FROM proposals d WHERE d.email_id = e.id)
       AND NOT EXISTS (SELECT 1 FROM replies r WHERE r.email_id = e.id)
     ORDER BY e.date DESC LIMIT $2`,
    [mailboxId, limit],
  );

/** What saras already keeps of a mailbox's folder, by the mailbox's own identifiers. */
export async function knownIn(db: Sql, mailboxId: number, folder: string): Promise<Set<string>> {
  const stored = await db.query<Pick<EmailRow, 'provider_id'>>('SELECT provider_id FROM emails WHERE account_id = $1 AND folder = $2', [mailboxId, folder]);
  return new Set(stored.map((row) => row.provider_id));
}

const whoAndWhat = (email: IncomingEmail): unknown[] => [
  email.providerId,
  email.messageId,
  email.threadId,
  email.refs || '',
  email.inReplyTo || '',
  email.fromName,
  email.fromAddr,
  email.replyTo || '',
  JSON.stringify(email.to),
  JSON.stringify(email.cc),
  email.subject,
  email.date,
  textToKeep(email.bodyText),
  JSON.stringify(email.attachments),
  htmlToKeep(email.bodyHtml ?? ''),
];

/** What saras keeps of what a mailbox sent, by the mailbox's own identifiers. */
export async function sentKnownIn(db: Sql, mailboxId: number): Promise<Set<string>> {
  const stored = await db.query<Pick<EmailRow, 'provider_id'>>('SELECT provider_id FROM emails WHERE account_id = $1 AND sent', [mailboxId]);
  return new Set(stored.map((row) => row.provider_id));
}

/** What saras keeps of a mailbox's threads, to tell which sent messages join one: their keys, and the Message-IDs of their emails. */
export async function threadsKeptIn(db: Sql, mailboxId: number): Promise<ThreadsKept> {
  const keys = await db.query<{ key: string }>('SELECT key FROM threads WHERE account_id = $1', [mailboxId]);
  const ids = await db.query<{ message_id: string }>(`SELECT message_id FROM emails WHERE account_id = $1 AND message_id <> ''`, [mailboxId]);
  return { keys: new Set(keys.map((row) => row.key)), messageIds: new Set(ids.map((row) => row.message_id)) };
}

/** The thread an email arrives in, if it is kept already: the one its answer names (when it has no References), else the one its key names. */
async function existingThreadOf(db: Sql, mailboxId: number, email: ThreadHeaders): Promise<number | undefined> {
  if (!email.refs.trim()) {
    const answered = await db.one<{ thread_ref: number }>(`SELECT thread_ref FROM emails WHERE account_id = $1 AND message_id = $2 LIMIT 1`, [mailboxId, (email.inReplyTo || '').trim().split(/\s+/)[0] || null]);
    if (answered) return answered.thread_ref;
  }
  return (await db.one<{ id: number }>(`SELECT id FROM threads WHERE account_id = $1 AND key = $2`, [mailboxId, threadKeyOf(email)]))?.id;
}

/** The thread an email arrives in: the one it joins, which stands where it stood; else a new one, which stands in the first step (the default of the table). */
async function threadOfFetched(db: Sql, mailboxId: number, email: ThreadHeaders): Promise<number> {
  const found = await existingThreadOf(db, mailboxId, email);
  if (found) return found;
  return (await db.one<{ id: number }>(
    `INSERT INTO threads (account_id, key) VALUES ($1, $2) ON CONFLICT (account_id, key) DO UPDATE SET key = EXCLUDED.key RETURNING id`,
    [mailboxId, threadKeyOf(email)],
  ))!.id;
}


/**
 * Keeps a fetched email in its thread: `sent` when the mailbox sent it. One already kept (same mailbox, folder and identifier) is
 * left as it is, and so is one saras kept when it sent it (same mailbox and Message-ID). Where the thread stands is not touched.
 */
export const keepFetched = async (db: Sql, mailboxId: number, folder: string, email: IncomingEmail, sent = false): Promise<void> => {
  if (sent && email.messageId && (await db.one(`SELECT 1 FROM emails WHERE account_id = $1 AND message_id = $2 AND sent`, [mailboxId, email.messageId]))) return;
  const threadId = sent ? await existingThreadOf(db, mailboxId, email) : await threadOfFetched(db, mailboxId, email);
  if (!threadId) return;
  void (await db.run(
    `INSERT INTO emails
       (account_id, folder, provider_id, message_id, thread_id, refs, in_reply_to, from_name, from_addr, reply_to, to_json, cc_json,
        subject, date, body_text, attachments_json, body_html, headers_json, thread_ref, sent, bcc_json)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)
     ON CONFLICT (account_id, folder, provider_id) DO NOTHING`,
    [mailboxId, folder, ...whoAndWhat(email), JSON.stringify(email.headers ?? {}), threadId, sent, JSON.stringify(email.bcc ?? [])],
  ));
};

/** Where a member puts the thread of an email. */
export const sortByMember = async (db: Sql, emailId: number, status: string): Promise<void> =>
  void (await db.run(`UPDATE threads t SET status = $1 FROM emails e WHERE e.id = $2 AND t.id = e.thread_ref`, [status, emailId]));

/** The value a member gives the thread of an email for an attribute, kept with its others. */
export const keepValue = async (db: Sql, emailId: number, key: string, value: string): Promise<void> =>
  void (await db.run(`UPDATE threads t SET attributes_json = (t.attributes_json::jsonb || $1::jsonb)::text FROM emails e WHERE e.id = $2 AND t.id = e.thread_ref`, [JSON.stringify({ [key]: { value } }), emailId]));

/** Takes away the value the thread of an email has for an attribute. */
export const forgetValue = async (db: Sql, emailId: number, key: string): Promise<void> =>
  void (await db.run(`UPDATE threads t SET attributes_json = (t.attributes_json::jsonb - $1)::text FROM emails e WHERE e.id = $2 AND t.id = e.thread_ref`, [key, emailId]));

/**
 * Erases the content of the emails older than this many days: their proposals, the text of the
 * replies sent to them, then their own text and HTML. What waits to be sent for one is not theirs
 * to lose: a draft goes when it is itself that old, and a reply that is leaving leaves as it was
 * written. Returns how many emails lost their text.
 */
export async function eraseContentOlderThan(db: Sql, days: number): Promise<number> {
  const old = `(SELECT id FROM emails WHERE date < now() - make_interval(days => $1))`;
  await db.run(`DELETE FROM proposals WHERE email_id IN ${old}`, [days]);
  await db.run(`UPDATE replies SET ai_text = NULL, final_text = '', final_html = '' WHERE mode = 'sent' AND email_id IN ${old}`, [days]);
  await db.run(`DELETE FROM replies WHERE mode = 'draft' AND sent_at < now() - make_interval(days => $1) AND email_id IN ${old}`, [days]);
  return db.run(`UPDATE emails SET body_text = '', body_html = '' WHERE (body_text != '' OR body_html != '') AND date < now() - make_interval(days => $1)`, [days]);
}
