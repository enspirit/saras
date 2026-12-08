// State: the proposals the AI wrote, and the replies handed to mailboxes.
import type { Proposal, Reply } from '../../../../shared/reply.ts';
import type { Sql } from '../../../tooling/db.ts';
import { proposalHtml } from '../../replying/computations/replying.ts';
import type { AssistAction, DraftRow, ReplyMode } from '../../model/reply.ts';

/** The proposal with this number, when it is one of this email's. */
export const proposalOf = (db: Sql, emailId: number, id: number): Promise<DraftRow | undefined> =>
  db.one<DraftRow>('SELECT * FROM drafts WHERE id = $1 AND email_id = $2', [id, emailId]);

/** Keeps a proposal; returns its number. */
export async function keepProposal(db: Sql, proposal: { emailId: number; action: AssistAction; promptId: number | null; model: string; html: string }): Promise<number> {
  const created = await db.one<{ id: number }>('INSERT INTO drafts (email_id, action, prompt_id, model, ai_text) VALUES ($1, $2, $3, $4, $5) RETURNING id', [
    proposal.emailId,
    proposal.action,
    proposal.promptId,
    proposal.model,
    proposal.html,
  ]);
  return created!.id;
}

/** What was handed to the mailbox for an email, and what became of the proposal on the way. */
export interface ReplyRecord {
  emailId: number;
  memberId: number;
  promptId: number | null;
  /** The proposal as text, when there was one. */
  proposedText: string | null;
  text: string;
  html: string;
  edited: boolean;
  reason: string;
  mode: ReplyMode;
  to: string[];
  cc: string[];
}

/** Records the reply and marks the email as replied: together, in the transaction it is given. `onlyFrom` restricts it to an email still in that status. */
export async function recordReply(tx: Sql, r: ReplyRecord, onlyFrom?: string): Promise<void> {
  await tx.run(
    `INSERT INTO replies (email_id, user_id, prompt_id, ai_text, final_text, was_edited, change_reason, mode, to_json, cc_json, final_html)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [r.emailId, r.memberId, r.promptId, r.proposedText, r.text, r.edited, r.reason, r.mode, JSON.stringify(r.to), JSON.stringify(r.cc), r.html],
  );
  if (onlyFrom) await tx.run(`UPDATE threads SET status = 'sent' WHERE id = (SELECT thread_ref FROM emails WHERE id = $1) AND status = $2`, [r.emailId, onlyFrom]);
  else await tx.run(`UPDATE threads SET status = 'sent' WHERE id = (SELECT thread_ref FROM emails WHERE id = $1)`, [r.emailId]);
}

/** A reply as it is kept: its recipients as JSON, its date as a date. */
type ReplyKept = Omit<Reply, 'to' | 'cc' | 'sentAt'> & { toJson: string; ccJson: string; sentAt: Date };

/** The latest proposal, to resume where the member left off. */
export async function latestProposal(db: Sql, emailId: number): Promise<Proposal | null> {
  const draft = await db.one<DraftRow>('SELECT * FROM drafts WHERE email_id = $1 ORDER BY id DESC LIMIT 1', [emailId]);
  return draft ? { id: draft.id, action: draft.action ?? 'prompt', promptId: draft.prompt_id, model: draft.model, html: proposalHtml(draft) } : null;
}

/** What was last handed to the mailbox for this email, and by whom. */
export async function latestReply(db: Sql, emailId: number): Promise<Reply | null> {
  const reply = await db.one<ReplyKept>(
    `SELECT r.final_text AS "finalText", r.final_html AS "finalHtml", r.was_edited AS "wasEdited", r.change_reason AS "changeReason", r.mode, r.to_json AS "toJson", r.cc_json AS "ccJson",
            r.sent_at AS "sentAt", u.email AS by, u.name AS "byName"
     FROM replies r LEFT JOIN users u ON u.id = r.user_id WHERE r.email_id = $1 ORDER BY r.id DESC LIMIT 1`,
    [emailId],
  );
  if (!reply) return null;
  const { toJson, ccJson, sentAt, ...rest } = reply;
  return { ...rest, to: JSON.parse(toJson), cc: JSON.parse(ccJson), sentAt: sentAt.toISOString() };
}
