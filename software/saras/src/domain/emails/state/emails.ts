// State: the emails saras keeps, and where each stands.
import type { Sql } from '../../../tooling/db.ts';
import { htmlToKeep, textToKeep } from '../computations/emails.ts';
import type { Standing } from '../computations/emails.ts';
import { threadKeyOf } from '../computations/threads.ts';
import { NEW_THREAD } from '../../model/email.ts';
import type { ThreadSeen } from '../../model/email.ts';
import type { StatusAgain, ValueAgain } from '../../sorting/computations/sorting-again.ts';
import type { EmailRow, IncomingEmail } from '../../model/email.ts';
import { Refusal } from '../../refusal.ts';
import type { Actor } from '../../world.ts';
import { mayUse } from '../../mailboxes/state/mailboxes.ts';

/** Where an email stands is its thread's: its queries join the thread as `t`, and select what it stands with. */
export const THREAD_OF_EMAIL = 'JOIN threads t ON t.id = e.thread_ref';
export const STANDING_OF_THREAD = `t.status, t.triage_source, t.triage_reason,
  (SELECT count(*)::int FROM emails x WHERE x.thread_ref = e.thread_ref) AS thread_messages,
  EXISTS (SELECT 1 FROM replies r JOIN emails x ON x.id = r.email_id WHERE x.thread_ref = e.thread_ref
          AND r.sent_at > (SELECT max(y.created_at) FROM emails y WHERE y.thread_ref = e.thread_ref
                           AND NOT EXISTS (SELECT 1 FROM replies k WHERE k.message_email_id = y.id))) AS thread_replied`;

/** An email row joined with the address of the mailbox it belongs to. */
export type OwnedEmailRow = EmailRow & { account_email: string; account_shared: boolean; account_kind: string };

/** The email with this number, if the member may use its mailbox. Refused as not found otherwise: what one may not see does not exist. */
export async function emailFor(db: Sql, { member, organization }: Actor, id: unknown): Promise<OwnedEmailRow> {
  const row = await db.one<OwnedEmailRow>(
    `SELECT e.*, ${STANDING_OF_THREAD}, a.email AS account_email, a.shared AS account_shared, a.kind AS account_kind FROM emails e ${THREAD_OF_EMAIL} JOIN accounts a ON a.id = e.account_id WHERE e.id = $1 AND ${mayUse('$2', '$3')}`,
    [Number(id) || 0, organization.id, member.id],
  );
  if (!row) throw new Refusal('notFound', 'emails.notFound');
  return row;
}

/** Emails to handle that have content and no proposal yet, most recent first. */
export const emailsAwaitingProposal = (db: Sql, mailboxId: number, limit: number): Promise<EmailRow[]> =>
  db.query<EmailRow>(
    `SELECT e.*, ${STANDING_OF_THREAD} FROM emails e ${THREAD_OF_EMAIL}
     WHERE e.account_id = $1 AND t.status IN ('sort', 'todo') AND e.body_text != ''
       AND NOT EXISTS (SELECT 1 FROM drafts d WHERE d.email_id = e.id)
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

/** Keeps a fetched email where it first stands. One already kept (same mailbox, folder and identifier) is left as it is. */
/** The thread an email arrives in, if it is kept already: the one its answer names (when it has no References), else the one its key names. */
async function existingThreadOf(db: Sql, mailboxId: number, email: IncomingEmail): Promise<number | undefined> {
  if (!email.refs.trim()) {
    const answered = await db.one<{ thread_ref: number }>(`SELECT thread_ref FROM emails WHERE account_id = $1 AND message_id = $2 LIMIT 1`, [mailboxId, (email.inReplyTo || '').trim().split(/\s+/)[0] || null]);
    if (answered) return answered.thread_ref;
  }
  return (await db.one<{ id: number }>(`SELECT id FROM threads WHERE account_id = $1 AND key = $2`, [mailboxId, threadKeyOf(email)]))?.id;
}

/**
 * The thread an email arrives in, found or made in its mailbox. Without References, the email it answers (In-Reply-To) says which
 * thread it is in, when that email is kept: its own thread may be a reply, which its key does not name.
 */
async function threadOfFetched(db: Sql, mailboxId: number, email: IncomingEmail): Promise<number> {
  const found = await existingThreadOf(db, mailboxId, email);
  if (found) return found;
  return (await db.one<{ id: number }>(
    `INSERT INTO threads (account_id, key) VALUES ($1, $2) ON CONFLICT (account_id, key) DO UPDATE SET key = EXCLUDED.key RETURNING id`,
    [mailboxId, threadKeyOf(email)],
  ))!.id;
}

/**
 * The thread an email that arrives is in, as its rule sees it before it is kept. It is a new arrival, so no member replied since
 * the newest email of the thread: the rule sees the thread as it stands, with the email counted among its messages.
 */
export async function threadSeenFetched(db: Sql, mailboxId: number, email: IncomingEmail): Promise<ThreadSeen> {
  const found = await existingThreadOf(db, mailboxId, email);
  if (!found) return NEW_THREAD;
  const thread = await db.one<{ status: string; messages: number }>(
    `SELECT t.status, (SELECT count(*)::int FROM emails x WHERE x.thread_ref = t.id) AS messages FROM threads t WHERE t.id = $1`,
    [found],
  );
  return { status: thread!.status, replied: false, messages: thread!.messages + 1 };
}

export const keepFetched = async (db: Sql, mailboxId: number, folder: string, email: IncomingEmail, standing: Standing): Promise<void> => {
  const threadId = await threadOfFetched(db, mailboxId, email);
  const kept = await db.one<{ id: number }>(
    `INSERT INTO emails
       (account_id, folder, provider_id, message_id, thread_id, refs, in_reply_to, from_name, from_addr, reply_to, to_json, cc_json,
        subject, date, body_text, attachments_json, body_html, attributes_json, headers_json, thread_ref)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
     ON CONFLICT (account_id, folder, provider_id) DO NOTHING RETURNING id`,
    [mailboxId, folder, ...whoAndWhat(email), JSON.stringify(standing.attributes), JSON.stringify(email.headers ?? {}), threadId],
  );
  // The newest email says where the thread stands: an email older than one of its thread, or one already kept, says nothing new.
  if (kept) void (await db.run(
    `UPDATE threads SET status = $2, triage_source = $3, triage_reason = $4 WHERE id = $1 AND NOT EXISTS (SELECT 1 FROM emails e WHERE e.thread_ref = $1 AND e.date > $5::timestamptz)`,
    [threadId, standing.status, standing.source, standing.reason, email.date],
  ));
};

/** An email the member may use, with the address of the mailbox it arrived in: one query, whatever the number of emails. */
export type KeptEmail = EmailRow & { mailbox: string };

/**
 * The emails a member may use, to sort them again: those of the mailboxes they may use, the organisation's shared ones and their own, oldest first.
 * They are held until the transaction ends: a member who sorts one meanwhile waits, and what they decide is written after, not under, what the rule says.
 */
export const emailsMayUse = (db: Sql, organizationId: number, memberId: number): Promise<KeptEmail[]> =>
  db.query<KeptEmail>(`SELECT e.*, ${STANDING_OF_THREAD}, a.email AS mailbox FROM emails e ${THREAD_OF_EMAIL} JOIN accounts a ON a.id = e.account_id WHERE ${mayUse('$1', '$2')} ORDER BY e.id FOR UPDATE OF e, t`, [organizationId, memberId]);

/** Where emails stand from now on, who decided it and why: one statement for all of them. */
export const keepStandings = async (db: Sql, changes: (StatusAgain & { thread: number })[]): Promise<void> => {
  if (changes.length === 0) return;
  void (await db.run(
    `UPDATE threads t SET status = v.status, triage_source = v.source, triage_reason = v.reason
     FROM unnest($1::int[], $2::text[], $3::text[], $4::text[]) AS v(id, status, source, reason) WHERE t.id = v.id`,
    [changes.map((c) => c.thread), changes.map((c) => c.status), changes.map((c) => c.source), changes.map((c) => c.reason)],
  ));
};

/** The values emails have from now on for the organisation's own attributes: one statement for all of them. */
export const keepValues = async (db: Sql, changes: (ValueAgain & { id: number })[]): Promise<void> => {
  if (changes.length === 0) return;
  void (await db.run(
    `UPDATE emails e SET attributes_json = v.attributes FROM unnest($1::int[], $2::text[]) AS v(id, attributes) WHERE e.id = v.id`,
    [changes.map((c) => c.id), changes.map((c) => JSON.stringify(c.attributes))],
  ));
};

/** The email with this number, as a rule sees it kept: its thread's standing, and its mailbox. */
export const keptEmail = (db: Sql, emailId: number): Promise<KeptEmail | undefined> =>
  db.one<KeptEmail>(`SELECT e.*, ${STANDING_OF_THREAD}, a.email AS mailbox FROM emails e ${THREAD_OF_EMAIL} JOIN accounts a ON a.id = e.account_id WHERE e.id = $1`, [emailId]);

/** Where a rule puts a thread: the standing, with the rule as its source and the reason it gave. */
export const keepThreadStanding = async (db: Sql, threadId: number, standing: { status: string; source: string; reason: string }): Promise<void> =>
  void (await db.run(`UPDATE threads SET status = $2, triage_source = $3, triage_reason = $4 WHERE id = $1`, [threadId, standing.status, standing.source, standing.reason]));

/** Where a member puts an email: it stands there by their doing, not a rule's. */
export const sortByMember = async (db: Sql, emailId: number, status: string): Promise<void> =>
  void (await db.run(`UPDATE threads t SET status = $1, triage_source = 'user' FROM emails e WHERE e.id = $2 AND t.id = e.thread_ref`, [status, emailId]));

/** The value a member gives an email for an attribute, kept with its others. */
export const keepValue = async (db: Sql, emailId: number, key: string, value: string): Promise<void> =>
  void (await db.run(`UPDATE emails SET attributes_json = (attributes_json::jsonb || $1::jsonb)::text WHERE id = $2`, [JSON.stringify({ [key]: { value, source: 'user' } }), emailId]));

/** Takes away the value an email has for an attribute. */
export const forgetValue = async (db: Sql, emailId: number, key: string): Promise<void> =>
  void (await db.run(`UPDATE emails SET attributes_json = (attributes_json::jsonb - $1)::text WHERE id = $2`, [key, emailId]));

/** An email with the address of the mailbox it arrived in: what a rule is given. */
export type EmailForRules = EmailRow & { mailbox: string };

/** The member's twenty most recent emails, as rules see them. */
export const recentEmails = (db: Sql, { member, organization }: Actor): Promise<EmailForRules[]> =>
  db.query<EmailForRules>(`SELECT e.*, ${STANDING_OF_THREAD}, a.email AS mailbox FROM emails e ${THREAD_OF_EMAIL} JOIN accounts a ON a.id = e.account_id WHERE ${mayUse('$1', '$2')} ORDER BY e.date DESC LIMIT 20`, [organization.id, member.id]);

/**
 * Erases the content of the emails older than this many days: their proposals, the text of their
 * replies, then their own text and HTML. Returns how many emails lost their text.
 */
export async function eraseContentOlderThan(db: Sql, days: number): Promise<number> {
  const old = `(SELECT id FROM emails WHERE date < now() - make_interval(days => $1))`;
  await db.run(`DELETE FROM drafts WHERE email_id IN ${old}`, [days]);
  await db.run(`UPDATE replies SET ai_text = NULL, final_text = '', final_html = '' WHERE email_id IN ${old}`, [days]);
  return db.run(`UPDATE emails SET body_text = '', body_html = '' WHERE (body_text != '' OR body_html != '') AND date < now() - make_interval(days => $1)`, [days]);
}
