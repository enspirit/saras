// ReadNewEmails — observation: the new emails a member is writing, drafts and leaving, in the order they were begun, each with
// the files that wait with it: what a board shows of them beside its threads. They are theirs alone.
import type { NewEmailWaiting } from '../../../shared/new-email.ts';
import { newEmailsOf } from '../emails/state/new-emails.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { told } from './computations/composing.ts';

export const readNewEmails = operation({
  name: 'ReadNewEmails',
  call: async ({ db }, actor: Actor): Promise<{ newEmails: NewEmailWaiting[] }> => ({ newEmails: (await newEmailsOf(db, actor)).map((row) => ({ ...told(row), files: row.files })) }),
});
