// State: the proposals the AI wrote, and the replies of members: sent from a mailbox, or kept as a draft.
// One that is leaving, in between, is in leaving-replies.ts.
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
  mode: ReplyMode;
  to: string[];
  cc: string[];
  bcc: string[];
}

const RECORDED = 'user_id, prompt_id, ai_text, final_text, was_edited, mode, to_json, cc_json, final_html, proposal_id, bcc_json';

/**
 * Records the reply, in the transaction it is given. An email has one draft at most: the draft it
 * has becomes what is recorded, a draft again or the reply sent, and its date is that of the record.
 * Where its thread stands is not touched.
 */
export async function recordReply(tx: Sql, r: ReplyRecord): Promise<void> {
  const values = [r.emailId, r.memberId, r.promptId, r.proposedText, r.text, r.edited, r.mode, JSON.stringify(r.to), JSON.stringify(r.cc), r.html, r.proposalId, JSON.stringify(r.bcc)];
  const drafts = await tx.run(`UPDATE replies SET (${RECORDED}, sent_at) = ($2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, now()), not_sent = NULL WHERE email_id = $1 AND mode = 'draft'`, values);
  if (!drafts) await tx.run(`INSERT INTO replies (email_id, ${RECORDED}) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`, values);
  // What the AI proposed for the email was answered: the reply area opens empty for whatever is written next.
  if (r.mode === 'sent') await setAside(tx, r.emailId);
}

/** Sets the proposals of an email aside: none is put forward any more, and none is written again in their place. */
const setAside = (db: Sql, emailId: number): Promise<unknown> => db.run('UPDATE proposals SET set_aside_at = now() WHERE email_id = $1 AND set_aside_at IS NULL', [emailId]);

/** Drops what waits to be sent for an email: its draft goes, and its proposals are set aside, put forward no more. A reply sent is not touched. */
export async function dropWhatWaits(db: Sql, emailId: number): Promise<void> {
  await db.run(`DELETE FROM replies WHERE email_id = $1 AND mode = 'draft'`, [emailId]);
  await setAside(db, emailId);
}

/** What waits to be sent for an email, by its number: its draft, or its reply that is leaving. None when nothing waits. */
export const whatWaits = async (db: Sql, emailId: number): Promise<number | undefined> =>
  (await db.one<{ id: number }>(`SELECT id FROM replies WHERE email_id = $1 AND mode <> 'sent'`, [emailId]))?.id;

/** Puts a proposal forward again: a draft that names it takes it up. */
export const putForward = async (db: Sql, proposalId: number): Promise<void> => void (await db.run('UPDATE proposals SET set_aside_at = NULL WHERE id = $1 AND set_aside_at IS NOT NULL', [proposalId]));

/** A reply as it is kept: its recipients as JSON, its date as a date. */
type ReplyKept = Omit<Reply, 'to' | 'cc' | 'bcc' | 'sentAt' | 'leavesAt'> & { toJson: string; ccJson: string; bccJson: string; sentAt: Date; leavesAt: Date | null };

const asTold = (row: ProposalRow): Proposal => ({ id: row.id, action: row.action ?? 'prompt', promptId: row.prompt_id, model: row.model, html: proposalHtml(row) });

/**
 * The proposal the reply area opens on, to resume where the member left off: the one the draft of
 * the email started from, none when it started from none; the latest put forward for an email that has no draft.
 */
export async function proposalToResume(db: Sql, emailId: number): Promise<Proposal | null> {
  const row = await db.one<ProposalRow>(
    `SELECT p.* FROM proposals p LEFT JOIN replies d ON d.email_id = p.email_id AND d.mode = 'draft'
     WHERE p.email_id = $1 AND (CASE WHEN d.id IS NULL THEN p.set_aside_at IS NULL ELSE d.proposal_id = p.id END) ORDER BY p.id DESC LIMIT 1`,
    [emailId],
  );
  return row ? asTold(row) : null;
}

/** The latest reply to this email, sent, leaving or kept as a draft, and by whom. */
export async function latestReply(db: Sql, emailId: number): Promise<Reply | null> {
  const reply = await db.one<ReplyKept>(
    `SELECT r.final_text AS "finalText", r.final_html AS "finalHtml", r.was_edited AS "wasEdited", r.mode, r.to_json AS "toJson", r.cc_json AS "ccJson", r.bcc_json AS "bccJson",
            r.sent_at AS "sentAt", r.leaves_at AS "leavesAt", r.not_sent AS "notSent", u.email AS by, u.name AS "byName"
     FROM replies r LEFT JOIN users u ON u.id = r.user_id WHERE r.email_id = $1 ORDER BY r.id DESC LIMIT 1`,
    [emailId],
  );
  if (!reply) return null;
  const { toJson, ccJson, bccJson, sentAt, leavesAt, ...rest } = reply;
  return { ...rest, to: JSON.parse(toJson), cc: JSON.parse(ccJson), bcc: JSON.parse(bccJson), sentAt: sentAt.toISOString(), leavesAt: leavesAt?.toISOString() ?? null };
}
