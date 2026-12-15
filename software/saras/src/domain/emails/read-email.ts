// ReadEmail — observation: one email as its reader sees it: its content, where its thread stands,
// who a reply would go to, the prompt that suits it, its reply (sent, or the draft kept) and the
// proposal the reply area opens on.
import type { ValueOfEmail } from '../../../shared/attribute.ts';
import type { EmailWithItsReply } from '../../../shared/email.ts';
import type { RuleKind } from '../../../shared/rule.ts';
import { isNewsletter } from '../../../shared/rule.ts';
import type { Config } from '../../tooling/config.ts';
import { holdsHostedImages } from '../../tooling/received-html.ts';
import { isPastRetention, rowToEmail } from './computations/emails.ts';
import { handsFilesOver } from '../mailboxes/computations/mailboxes.ts';
import { bestPrompt, valuesOf } from '../prompts/computations/prompt-affinity.ts';
import { replyRecipients } from '../replying/computations/reply.ts';
import { operation } from '../operation.ts';
import { emailFor } from './state/emails.ts';
import type { OwnedEmailRow } from './state/emails.ts';
import { promptsWithAffinity } from '../prompts/state/prompts.ts';
import { filesToSend } from './state/files-to-send.ts';
import { latestReply, proposalToResume, whatWaits } from './state/proposals.ts';
import type { Actor } from '../world.ts';

/** Where an email arrived, how it can be looked at beyond its text (as it was written, with its files), and whether it is a newsletter. */
const shownAs = (row: OwnedEmailRow, { retentionDays }: Pick<Config, 'retentionDays'>) => ({
  mailbox: row.account_email,
  shared: row.account_shared,
  hasHtml: row.body_html !== '',
  hostedImagesHeld: holdsHostedImages(row.body_html),
  attachmentsOpen: handsFilesOver(row.account_kind) && !isPastRetention(row.date, retentionDays),
  newsletter: isNewsletter(JSON.parse(row.headers_json || '{}')),
});

export const readEmail = operation({
  name: 'ReadEmail',
  call: async ({ db, config }, actor: Actor, id: unknown): Promise<EmailWithItsReply> => {
    const row = await emailFor(db, actor, id);
    // The HTML is not part of the answer: it is a document of its own (ReadEmailAsWritten).
    const { bodyHtml: _html, ...email } = rowToEmail(row);
    const attributes: Record<string, ValueOfEmail> = JSON.parse(row.attributes_json);
    const suited = bestPrompt(await promptsWithAffinity(db, actor.organization.id), valuesOf({ status: row.status, attributes }));
    return {
      ...email,
      ...shownAs(row, config),
      sortedBy: row.status_rule as RuleKind | null,
      suggestedPromptId: suited?.id ?? null,
      attributes,
      side: row.side,
      recipients: replyRecipients({ ...email, side: row.side }, row.account_email, false),
      recipientsAll: replyRecipients({ ...email, side: row.side }, row.account_email, true),
      proposal: await proposalToResume(db, row.id),
      reply: await latestReply(db, row.id),
      filesToSend: await filesToSend(db, await whatWaits(db, row.id)),
    };
  },
});
