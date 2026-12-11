// DiscardNewEmail — a member drops the new email they were writing: nothing of it is kept, nor of the files attached to it. With
// none, nothing changes. While it is leaving it is not a draft: it is refused, until the email
// left or was taken back (decision 0072).
import { dropFiles } from '../emails/state/files-to-send.ts';
import { filesOf } from './given.ts';
import { dropDraft, newEmailOf } from './state/new-emails.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import type { Actor } from '../world.ts';

export const discardNewEmail = operation({
  name: 'DiscardNewEmail',
  call: async ({ db }, actor: Actor): Promise<void> => {
    const mine = await newEmailOf(db, actor);
    if (mine?.mode === 'leaving') throw new Refusal('conflict', 'newEmail.leaving');
    if (mine) await dropDraft(db, mine.id);
    await dropFiles(db, filesOf(actor));
  },
});
