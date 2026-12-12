// ReadNewEmail — observation: a new email a member is writing, by its number, as they left it, a draft or
// leaving, and the files that wait to be sent with it; once it left, the email it is and the thread it began. It is theirs
// alone: nobody else is told of it. ReadNewEmails tells all those they write.
import type { NewEmailTold } from '../../../shared/new-email.ts';
import { filesToSend } from '../emails/state/files-to-send.ts';
import { begunBy, newEmailOf } from '../emails/state/new-emails.ts';
import { operation } from '../operation.ts';
import type { Actor } from '../world.ts';
import { told } from './computations/composing.ts';

export const readNewEmail = operation({
  name: 'ReadNewEmail',
  call: async ({ db }, actor: Actor, id: unknown): Promise<NewEmailTold> => {
    const mine = await newEmailOf(db, actor, id);
    return { newEmail: mine ? told(mine) : null, files: await filesToSend(db, mine?.id), left: mine ? null : ((await begunBy(db, actor, id)) ?? null) };
  },
});
