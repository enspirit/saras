// State: the new email a member writes, which answers none (decision 0072). One at most per member
// of an organisation: a draft, theirs alone, or leaving, between the draft it was and the email it
// becomes (decision 0060). It is kept where a reply is, in `replies`, as a row that answers no email
// (decision 0078): `new_emails` is the view of those rows, which is what is read here, and what is
// written goes to the table. While it is leaving it is handed over as a reply is
// (emails/state/leaving-replies.ts). When it left, the email is kept in its thread
// (emails/state/begun-threads.ts) and nothing of it stays here.
import type { ValueOfEmail } from '../../../../shared/attribute.ts';
import type { StepKey } from '../../../../shared/workflow.ts';
import type { Sql } from '../../../tooling/db.ts';
import type { NewEmailRow } from '../../model/new-email.ts';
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

/** The new email this member writes in the organisation they act in: none when they write none. */
export const newEmailOf = (db: Sql, { member, organization }: Actor): Promise<NewEmailRow | undefined> =>
  db.one<NewEmailRow>('SELECT * FROM new_emails WHERE org_id = $1 AND user_id = $2 FOR UPDATE', [organization.id, member.id]);

/** Keeps what the member writes as their draft: the draft they had becomes it, and says no more why it did not leave. */
export const keepAsDraft = async (tx: Sql, { member, organization }: Actor, w: Written): Promise<void> =>
  void (await tx.run(
    `INSERT INTO replies (org_id, user_id, account_id, subject, final_text, final_html, to_json, cc_json, bcc_json, begins_in, attributes_json, mode)
     VALUES ($1, $2, $3, $4, '', $5, $6, $7, $8, $9, $10, 'draft')
     ON CONFLICT (org_id, user_id) WHERE ${ANSWERS_NONE} DO UPDATE SET (account_id, subject, final_html, to_json, cc_json, bcc_json, begins_in, attributes_json, sent_at, not_sent)
       = (EXCLUDED.account_id, EXCLUDED.subject, EXCLUDED.final_html, EXCLUDED.to_json, EXCLUDED.cc_json, EXCLUDED.bcc_json, EXCLUDED.begins_in, EXCLUDED.attributes_json, now(), NULL)
     WHERE replies.mode = 'draft'`,
    [organization.id, member.id, w.mailboxId, w.subject, w.html, JSON.stringify(w.to), JSON.stringify(w.cc), JSON.stringify(w.bcc), w.step, JSON.stringify(w.attributes)],
  ));

/** Drops the draft: nothing of it is kept. */
export const dropDraft = async (tx: Sql, id: number): Promise<void> => void (await tx.run(`DELETE FROM replies WHERE id = $1 AND mode = 'draft' AND ${ANSWERS_NONE}`, [id]));

/** Has the draft of the member leave, after the delay, with the Message-ID it will carry. Returns when it leaves. */
export async function leaveLater(tx: Sql, { member, organization }: Actor, messageId: string, delaySeconds: number): Promise<Date> {
  const left = await tx.one<{ leaves_at: Date }>(
    `UPDATE replies SET mode = 'leaving', sent_at = now(), leaves_at = now() + make_interval(secs => $3), message_id = $4, handed_at = NULL, not_sent = NULL
     WHERE org_id = $1 AND user_id = $2 AND mode = 'draft' AND ${ANSWERS_NONE} RETURNING leaves_at`,
    [organization.id, member.id, delaySeconds, messageId],
  );
  return left!.leaves_at;
}

/** A new email by its number, held for whoever decides of it: none when there is none. */
export const newEmailKept = (tx: Sql, id: unknown): Promise<NewEmailRow | undefined> => tx.one<NewEmailRow>('SELECT * FROM new_emails WHERE id = $1 FOR UPDATE', [Number(id) || 0]);

/** It left: the email is kept in its thread, and nothing is kept of it here. */
export const forgetLeft = async (tx: Sql, id: number): Promise<void> => void (await tx.run(`DELETE FROM replies WHERE id = $1 AND mode = 'leaving' AND ${ANSWERS_NONE}`, [id]));

/**
 * Forgets the new emails kept as drafts that nobody wrote in for this many days: past retention, a draft goes as that of a reply does.
 * One that is leaving leaves as it was written. One whose writer is a person no more goes at once.
 */
export const dropDraftsOlderThan = async (db: Sql, days: number): Promise<void> =>
  void (await db.run(`DELETE FROM replies WHERE ${ANSWERS_NONE} AND (user_id IS NULL OR mode = 'draft' AND sent_at < now() - make_interval(days => $1))`, [days]));
