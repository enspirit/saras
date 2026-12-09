// State: the proposals the AI wrote, and the replies of members: sent from a mailbox, or kept as a draft.
import type { Proposal, Reply } from '../../../../shared/reply.ts';
import type { Sql } from '../../../tooling/db.ts';
import { proposalHtml } from '../../replying/computations/replying.ts';
import type { AssistAction, ProposalRow, ReplyMode } from '../../model/reply.ts';

/** The proposal with this number, when it is one of this email's. */
export const proposalOf = (db: Sql, emailId: number, id: number): Promise<ProposalRow | undefined> =>
  db.one<ProposalRow>('SELECT * FROM proposals WHERE id = $1 AND email_id = $2', [id, emailId]);

/** Keeps a proposal; returns its number. */
export async function keepProposal(db: Sql, proposal: { emailId: number; action: AssistAction; promptId: number | null; model: string; html: string }): Promise<number> {
  const created = await db.one<{ id: number }>('INSERT INTO proposals (email_id, action, prompt_id, model, ai_text) VALUES ($1, $2, $3, $4, $5) RETURNING id', [
    proposal.emailId,
    proposal.action,
    proposal.promptId,
    proposal.model,
    proposal.html,
  ]);
  return created!.id;
}

/** A reply to an email as it is recorded, and what became of the proposal on the way. */
export interface ReplyRecord {
  emailId: number;
  memberId: number;
  promptId: number | null;
  /** The proposal it started from, when there was one, and that proposal as text. */
  proposalId: number | null;
  proposedText: string | null;
  text: string;
  html: string;
  edited: boolean;
  reason: string;
  mode: ReplyMode;
  to: string[];
  cc: string[];
}

const RECORDED = 'user_id, prompt_id, ai_text, final_text, was_edited, change_reason, mode, to_json, cc_json, final_html, proposal_id';

/**
 * Records the reply, in the transaction it is given. An email has one draft at most: the draft it
 * has becomes what is recorded, a draft again or the reply sent, and its date is that of the record.
 * Where its thread stands is not touched.
 */
export async function recordReply(tx: Sql, r: ReplyRecord): Promise<void> {
  const values = [r.emailId, r.memberId, r.promptId, r.proposedText, r.text, r.edited, r.reason, r.mode, JSON.stringify(r.to), JSON.stringify(r.cc), r.html, r.proposalId];
  const drafts = await tx.run(`UPDATE replies SET (${RECORDED}, sent_at) = ($2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, now()) WHERE email_id = $1 AND mode = 'draft'`, values);
  if (!drafts) await tx.run(`INSERT INTO replies (email_id, ${RECORDED}) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`, values);
}

/** A reply as it is kept: its recipients as JSON, its date as a date. */
type ReplyKept = Omit<Reply, 'to' | 'cc' | 'sentAt'> & { toJson: string; ccJson: string; sentAt: Date };

const asTold = (row: ProposalRow): Proposal => ({ id: row.id, action: row.action ?? 'prompt', promptId: row.prompt_id, model: row.model, html: proposalHtml(row) });

/**
 * The proposal the reply area opens on, to resume where the member left off: the one the draft of
 * the email started from, none when it started from none; the latest of an email that has no draft.
 */
export async function proposalToResume(db: Sql, emailId: number): Promise<Proposal | null> {
  const row = await db.one<ProposalRow>(
    `SELECT p.* FROM proposals p LEFT JOIN replies d ON d.email_id = p.email_id AND d.mode = 'draft'
     WHERE p.email_id = $1 AND (d.id IS NULL OR d.proposal_id = p.id) ORDER BY p.id DESC LIMIT 1`,
    [emailId],
  );
  return row ? asTold(row) : null;
}

/** The latest reply to this email, sent or kept as a draft, and by whom. */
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
