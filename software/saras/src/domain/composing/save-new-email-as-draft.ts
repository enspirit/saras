// SaveNewEmailAsDraft — the new email a member is writing is kept in saras as it stands, to finish
// and send it later: the interface asks for it by itself as the member writes. It is theirs alone,
// and they have one: saving again replaces it. Nothing reaches the mailbox (decision 0072).
import { mayKeepAsDraft } from './computations/composing.ts';
import { filesToSend } from '../emails/state/files-to-send.ts';
import { filesOf, writtenBy } from './given.ts';
import { keepAsDraft, newEmailOf } from './state/new-emails.ts';
import type { NewEmailGiven } from '../model/new-email.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import type { Actor } from '../world.ts';

export const saveNewEmailAsDraft = operation({
  name: 'SaveNewEmailAsDraft',
  call: async ({ db }, actor: Actor, given: NewEmailGiven): Promise<void> => {
    const written = await writtenBy(db, actor, given);
    const mine = await newEmailOf(db, actor);
    const files = (await filesToSend(db, filesOf(actor))).length > 0;
    accepted(mayKeepAsDraft(written, mine?.mode === 'leaving', files));
    await keepAsDraft(db, actor, written);
  },
});
