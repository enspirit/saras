// DiscardNewEmail — a member drops a new email they were writing: nothing of it is kept, nor of the files attached to it.
// While it is leaving it is not a draft: it is refused, until the email left or was taken back (decision 0072).
import { named } from './given.ts';
import { dropDraft } from '../emails/state/new-emails.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import type { Actor } from '../world.ts';

export const discardNewEmail = operation({
  name: 'DiscardNewEmail',
  call: async ({ db }, actor: Actor, id: unknown): Promise<void> => {
    const mine = await named(db, actor, Number(id) || 0);
    if (mine!.mode === 'leaving') throw new Refusal('conflict', 'newEmail.leaving');
    // The files attached to it go with it: they are held by it.
    await dropDraft(db, mine!.id);
  },
});
