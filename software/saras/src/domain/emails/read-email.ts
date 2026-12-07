// ReadEmail — observation: one email as its reader sees it: its content, why it was sorted so,
// who a reply would go to, the prompt that suits it, its latest proposal and its reply.
import type { ValueOfEmail } from '../../../shared/attribute.ts';
import type { EmailWithItsReply } from '../../../shared/email.ts';
import type { Proposal, Reply } from '../../../shared/reply.ts';
import type { Config } from '../../tooling/config.ts';
import type { Sql } from '../../tooling/db.ts';
import { readReason } from '../../tooling/messages.ts';
import { holdsHostedImages } from '../../tooling/received-html.ts';
import { isPastRetention, rowToEmail } from '../computations/emails.ts';
import { handsFilesOver } from '../computations/mailboxes.ts';
import { bestPrompt, valuesOf } from '../computations/prompt-affinity.ts';
import { replyRecipients } from '../computations/reply.ts';
import { proposalHtml } from '../computations/replying.ts';
import type { DraftRow } from '../model/reply.ts';
import { operation } from '../operation.ts';
import { emailFor } from '../state/emails.ts';
import type { OwnedEmailRow } from '../state/emails.ts';
import { promptsWithAffinity } from '../state/prompts.ts';
import type { Actor } from '../world.ts';

/** A reply as it is kept: its recipients as JSON, its date as a date. */
type ReplyKept = Omit<Reply, 'to' | 'cc' | 'sentAt'> & { toJson: string; ccJson: string; sentAt: Date };

/** The latest proposal, to resume where the member left off. */
async function latestProposal(db: Sql, emailId: number): Promise<Proposal | null> {
  const draft = await db.one<DraftRow>('SELECT * FROM drafts WHERE email_id = $1 ORDER BY id DESC LIMIT 1', [emailId]);
  return draft ? { id: draft.id, action: draft.action ?? 'prompt', promptId: draft.prompt_id, model: draft.model, html: proposalHtml(draft) } : null;
}

/** What was last handed to the mailbox for this email, and by whom. */
async function latestReply(db: Sql, emailId: number): Promise<Reply | null> {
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

/** Where an email arrived, and how it can be looked at beyond its text: as it was written, and with its files. */
const shownAs = (row: OwnedEmailRow, { retentionDays }: Pick<Config, 'retentionDays'>) => ({
  mailbox: row.account_email,
  shared: row.account_shared,
  hasHtml: row.body_html !== '',
  hostedImagesHeld: holdsHostedImages(row.body_html),
  attachmentsOpen: handsFilesOver(row.account_kind) && !isPastRetention(row.date, retentionDays),
});

export const readEmail = operation({
  name: 'ReadEmail',
  call: async ({ db, config }, actor: Actor, id: unknown): Promise<EmailWithItsReply> => {
    const row = await emailFor(db, actor, id);
    // The HTML is not part of the answer: it is a document of its own (ReadEmailAsWritten).
    const { bodyHtml: _html, ...email } = rowToEmail(row);
    const reason = readReason(email.triageReason);
    const attributes: Record<string, ValueOfEmail> = JSON.parse(row.attributes_json);
    const suited = bestPrompt(await promptsWithAffinity(db, actor.organization.id), valuesOf({ status: row.status, attributes }));
    return {
      ...email,
      ...shownAs(row, config),
      suggestedPromptId: suited?.id ?? null,
      triageReason: reason.text,
      triageReasonCode: reason.code,
      attributes,
      recipients: replyRecipients(email, row.account_email, false),
      recipientsAll: replyRecipients(email, row.account_email, true),
      proposal: await latestProposal(db, row.id),
      reply: await latestReply(db, row.id),
    };
  },
});
