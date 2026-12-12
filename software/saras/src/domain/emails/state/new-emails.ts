// State: the new emails members write, which answer none (decision 0072). Each is its writer's alone: a draft, or leaving,
// between the draft it was and the email it becomes (decision 0060). They are kept where a reply is, in `replies`, as rows that
// answer no email (decision 0078): `new_emails` is the view of those being written, which is what is read here, and what is
// written goes to the table. While one is leaving it is handed over as a reply is (leaving-replies.ts). When it left, the email is
// kept in its thread (begun-threads.ts), and the row says which email it began and who wrote it, as the row of a reply sent does.
import type { ValueOfEmail } from '../../../../shared/attribute.ts';
import type { FileToSend } from '../../../../shared/file-to-send.ts';
import { FIRST_STEP } from '../../../../shared/workflow.ts';
import type { StepKey } from '../../../../shared/workflow.ts';
import type { Sql } from '../../../tooling/db.ts';
import type { NewEmailRow } from '../../model/new-email.ts';
import { mayUse } from '../../mailboxes/state/mailboxes.ts';
import type { Actor } from '../../world.ts';

/** What is written of a new email: from which mailbox, what it says and to whom. */
export interface Written {
  mailboxId: number;
  subject: string;
  html: string;
  to: string[];
  cc: string[];
  bcc: string[];
  /** The step its thread begins in. */
  step: StepKey;
  /** The values its thread begins with. */
  attributes: Record<string, ValueOfEmail>;
}

/** The rows of `replies` that are new emails: they answer no email. */
const ANSWERS_NONE = 'email_id IS NULL';

/** A new email this member writes in the organisation they act in, by its number, held for who changes it: none when they write none of that number. */
export const newEmailOf = (db: Sql, { member, organization }: Actor, id: unknown): Promise<NewEmailRow | undefined> =>
  db.one<NewEmailRow>('SELECT * FROM new_emails WHERE id = $1 AND org_id = $2 AND user_id = $3 FOR UPDATE', [Number(id) || 0, organization.id, member.id]);

/** The files that wait with a new email, as its writer is told them: never their content. */
const FILES = `COALESCE((SELECT json_agg(json_build_object('id', f.id, 'name', f.name, 'type', f.type, 'size', f.size) ORDER BY f.id) FROM files_to_send f WHERE f.reply_id = n.id), '[]'::json)`;

/** The new emails this member writes, in the order they were begun, each with the files that wait with it. */
export const newEmailsOf = (db: Sql, { member, organization }: Actor): Promise<(NewEmailRow & { files: FileToSend[] })[]> =>
  db.query<NewEmailRow & { files: FileToSend[] }>(`SELECT n.*, ${FILES} AS files FROM new_emails n WHERE n.org_id = $1 AND n.user_id = $2 ORDER BY n.id`, [organization.id, member.id]);

const said = (w: Written): unknown[] => [w.mailboxId, w.subject, w.html, JSON.stringify(w.to), JSON.stringify(w.cc), JSON.stringify(w.bcc), w.step, JSON.stringify(w.attributes)];

/** Begins a draft with what the member writes. Returns its number. */
export const beginDraft = async (tx: Sql, { member, organization }: Actor, w: Written): Promise<number> =>
  (await tx.one<{ id: number }>(
    `INSERT INTO replies (org_id, user_id, account_id, subject, final_text, final_html, to_json, cc_json, bcc_json, begins_in, attributes_json, mode)
     VALUES ($1, $2, $3, $4, '', $5, $6, $7, $8, $9, $10, 'draft') RETURNING id`,
    [organization.id, member.id, ...said(w)],
  ))!.id;

/** Keeps what the member writes in the draft they had: it says no more why it did not leave. */
export const keepAsDraft = async (tx: Sql, id: number, w: Written): Promise<void> =>
  void (await tx.run(
    `UPDATE replies SET (account_id, subject, final_html, to_json, cc_json, bcc_json, begins_in, attributes_json, sent_at, not_sent) = ($2, $3, $4, $5, $6, $7, $8, $9, now(), NULL)
     WHERE id = $1 AND mode = 'draft' AND ${ANSWERS_NONE}`,
    [id, ...said(w)],
  ));

/**
 * Begins a draft of which nothing is written yet, for a file to wait with: from the first mailbox the member may use, for a thread that
 * begins where the workflow does. Returns its number; none when the member may use no mailbox.
 */
export const beginBlank = async (tx: Sql, { member, organization }: Actor): Promise<number | undefined> =>
  (await tx.one<{ id: number }>(
    `INSERT INTO replies (org_id, user_id, account_id, final_text, begins_in, mode)
     SELECT $1, $2, a.id, '', $3, 'draft' FROM accounts a WHERE ${mayUse('$1', '$2')} ORDER BY a.id LIMIT 1 RETURNING id`,
    [organization.id, member.id, FIRST_STEP],
  ))?.id;

/** Drops the draft: nothing of it is kept, nor of the files that waited with it. */
export const dropDraft = async (tx: Sql, id: number): Promise<void> => void (await tx.run(`DELETE FROM replies WHERE id = $1 AND mode = 'draft' AND ${ANSWERS_NONE}`, [id]));

/** A new email by its number, whoever writes it, held for whoever decides of it: none when there is none. */
export const newEmailKept = (tx: Sql, id: unknown): Promise<NewEmailRow | undefined> => tx.one<NewEmailRow>('SELECT * FROM new_emails WHERE id = $1 FOR UPDATE', [Number(id) || 0]);

/** It left: the row says the email it began, and who wrote it, and keeps nothing of what it said, which the email does. */
export const recordBegun = async (tx: Sql, id: number, emailId: number): Promise<void> =>
  void (await tx.run(
    `UPDATE replies SET mode = 'sent', sent_at = now(), leaves_at = NULL, begun_email_id = $2, final_html = '', to_json = '[]', cc_json = '[]', bcc_json = '[]', subject = '', attributes_json = '{}'
     WHERE id = $1 AND mode = 'leaving' AND ${ANSWERS_NONE}`,
    [id, emailId],
  ));

/** The email a new email of this member began once it left, and its thread: none while it did not leave, or when it is not theirs. */
export const begunBy = (db: Sql, { member, organization }: Actor, id: unknown): Promise<{ emailId: number; threadId: number } | undefined> =>
  db.one<{ emailId: number; threadId: number }>(
    `SELECT e.id AS "emailId", e.thread_ref AS "threadId" FROM replies r JOIN emails e ON e.id = r.begun_email_id
     WHERE r.id = $1 AND r.org_id = $2 AND r.user_id = $3 AND r.mode = 'sent' AND r.${ANSWERS_NONE}`,
    [Number(id) || 0, organization.id, member.id],
  );

/**
 * Forgets the new emails kept as drafts that nobody wrote in for this many days: past retention, a draft goes as that of a reply does.
 * One that is leaving leaves as it was written. A new email goes with its writer when they are removed, leaving or not: that is the deletion of the member (members.ts).
 */
export const dropDraftsOlderThan = async (db: Sql, days: number): Promise<void> =>
  void (await db.run(`DELETE FROM replies WHERE ${ANSWERS_NONE} AND mode = 'draft' AND sent_at < now() - make_interval(days => $1)`, [days]));
