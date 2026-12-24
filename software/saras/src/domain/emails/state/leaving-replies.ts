// State: a reply that is leaving, between the draft it was and the reply sent it becomes (decision
// 0060). One at most per email. It keeps when it leaves, the Message-ID it will carry, and when it
// was handed to the mailbox, which is what has it handed once. A new email, which answers none, is a
// row of the same table and leaves the same way (decision 0078): what is done to a row by its number
// (backToDraft, markHanded) is done to either, and what is due is asked for one kind or the other.
import type { Sql } from '../../../tooling/db.ts';
import type { EmailRow } from '../../model/email.ts';
import type { AccountRow } from '../../model/mailbox.ts';
import { HELD_BY_THREAD, THREAD_OF_EMAIL } from './emails.ts';

/** A reply that is leaving, as it is kept: what it says and to whom, who sent it and in which language they write. */
export interface LeavingRow {
  id: number;
  email_id: number;
  user_id: number | null;
  final_html: string;
  to_json: string;
  cc_json: string;
  bcc_json: string;
  was_edited: boolean;
  message_id: string;
  handed_at: Date | null;
  language: string | null;
}

/**
 * Has a draft leave, after the delay, with the Message-ID it will carry: the draft of an email (`answers`), which is then the reply
 * that is leaving, or a new email, by its own number. Returns when it leaves; nothing when it is no draft, another request having sent it first.
 */
export async function leaveLater(tx: Sql, draft: { answers: number } | { newEmail: number }, messageId: string, delaySeconds: number): Promise<Date | undefined> {
  const [by, named] = 'answers' in draft ? ['email_id', draft.answers] : ['email_id IS NULL AND id', draft.newEmail];
  const left = await tx.one<{ leaves_at: Date }>(
    `UPDATE replies SET mode = 'leaving', sent_at = now(), leaves_at = now() + make_interval(secs => $2), message_id = $3, handed_at = NULL, not_sent = NULL
     WHERE ${by} = $1 AND mode = 'draft' RETURNING leaves_at`,
    [named, delaySeconds, messageId],
  );
  return left?.leaves_at;
}

/** The reply of this email that is leaving, held for whoever decides of it: none when none is. */
export const leavingOf = (tx: Sql, emailId: number): Promise<LeavingRow | undefined> =>
  tx.one<LeavingRow>(
    `SELECT r.id, r.email_id, r.user_id, r.final_html, r.to_json, r.cc_json, r.bcc_json, r.was_edited, r.message_id, r.handed_at, u.language
     FROM replies r LEFT JOIN users u ON u.id = r.user_id WHERE r.email_id = $1 AND r.mode = 'leaving' FOR UPDATE OF r`,
    [emailId],
  );

/**
 * What waits for this email, a draft or a reply that is leaving, held for whoever changes what leaves with it: none when nothing
 * waits. Sending and handing over take the same row, so a file is attached before the reply leaves or refused, never lost between.
 */
export const waitingHeld = (tx: Sql, emailId: number): Promise<{ id: number; mode: 'draft' | 'leaving' } | undefined> =>
  tx.one<{ id: number; mode: 'draft' | 'leaving' }>(`SELECT id, mode FROM replies WHERE email_id = $1 AND mode <> 'sent' FOR UPDATE`, [emailId]);

/** Whether a reply to this email is leaving. */
export const isLeaving = async (db: Sql, emailId: number): Promise<boolean> => Boolean(await db.one(`SELECT 1 AS yes FROM replies WHERE email_id = $1 AND mode = 'leaving'`, [emailId]));

/** Whether a reply to an email of one of these threads is leaving. */
export const isLeavingIn = async (db: Sql, threads: number[]): Promise<boolean> =>
  Boolean(await db.one(`SELECT 1 AS yes FROM replies r JOIN emails e ON e.id = r.email_id WHERE e.thread_ref = ANY($1::int[]) AND r.mode = 'leaving'`, [threads]));

/** The reply, or the new email, is a draft again, as it was written: taken back by who sent it, or because it did not leave, and then why. */
export const backToDraft = async (tx: Sql, replyId: number, notSent: string | null): Promise<void> =>
  void (await tx.run(`UPDATE replies SET mode = 'draft', leaves_at = NULL, message_id = NULL, handed_at = NULL, not_sent = $2, sent_at = now() WHERE id = $1 AND mode = 'leaving'`, [replyId, notSent]));

/** Marks the reply, or the new email, as handed to the mailbox, before the mailbox is asked: found so marked and not sent, it is never handed again. */
export const markHanded = async (tx: Sql, replyId: number): Promise<void> => void (await tx.run(`UPDATE replies SET handed_at = now() WHERE id = $1 AND mode = 'leaving'`, [replyId]));

/** The reply left: it is the reply sent, at this moment, and what the AI proposed for its email is put forward no more. */
export async function recordLeft(tx: Sql, { id, email_id }: Pick<LeavingRow, 'id' | 'email_id'>): Promise<void> {
  await tx.run(`UPDATE replies SET mode = 'sent', sent_at = now(), leaves_at = NULL WHERE id = $1 AND mode = 'leaving'`, [id]);
  await tx.run('UPDATE proposals SET set_aside_at = now() WHERE email_id = $1 AND set_aside_at IS NULL', [email_id]);
}

/** What is due to leave, the longest due first: the emails whose reply is, each by its number; or the new emails, each by its own. */
export const dueToLeave = async (db: Sql, what: 'replies' | 'newEmails', limit: number): Promise<number[]> =>
  (await db.query<{ named: number }>(
    `SELECT ${what === 'replies' ? 'email_id' : 'id'} AS named FROM replies
     WHERE mode = 'leaving' AND leaves_at <= now() AND email_id IS ${what === 'replies' ? 'NOT NULL' : 'NULL'} ORDER BY leaves_at LIMIT $1`,
    [limit],
  )).map((row) => row.named);

/** An email whatever its mailbox, with where its thread stands, and that mailbox: what the software hands a reply over with. None when no email has this number. */
export async function emailToAnswer(tx: Sql, id: unknown): Promise<{ row: EmailRow; mailbox: AccountRow } | undefined> {
  const row = await tx.one<EmailRow>(`SELECT e.*, ${HELD_BY_THREAD} FROM emails e ${THREAD_OF_EMAIL} WHERE e.id = $1`, [Number(id) || 0]);
  if (!row) return undefined;
  const mailbox = await tx.one<AccountRow>('SELECT * FROM accounts WHERE id = $1', [row.account_id]);
  return { row, mailbox: mailbox! };
}
