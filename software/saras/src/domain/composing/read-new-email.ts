// ReadNewEmail — observation: the new email a member is writing, as they left it, a draft or
// leaving, and the files that wait to be sent with it. It is theirs alone: nobody else is told of
// it, and none is told when they write none.
import type { NewEmail, NewEmailTold } from '../../../shared/new-email.ts';
import { filesToSend } from '../emails/state/files-to-send.ts';
import { filesOf } from './given.ts';
import { newEmailOf } from './state/new-emails.ts';
import type { NewEmailRow } from '../model/new-email.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';

const told = (row: NewEmailRow): NewEmail => ({
  mailboxId: row.account_id,
  subject: row.subject,
  html: row.html,
  to: JSON.parse(row.to_json),
  cc: JSON.parse(row.cc_json),
  bcc: JSON.parse(row.bcc_json),
  step: row.status,
  attributes: JSON.parse(row.attributes_json),
  mode: row.mode,
  savedAt: row.saved_at.toISOString(),
  leavesAt: row.leaves_at?.toISOString() ?? null,
  notSent: row.not_sent,
});

export const readNewEmail = operation({
  name: 'ReadNewEmail',
  call: async ({ db }, actor: Actor): Promise<NewEmailTold> => {
    const mine = await newEmailOf(db, actor);
    return { newEmail: mine ? told(mine) : null, files: await filesToSend(db, filesOf(actor)) };
  },
});
