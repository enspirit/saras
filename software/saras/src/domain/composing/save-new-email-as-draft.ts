// SaveNewEmailAsDraft — a new email a member is writing is kept in saras as it stands, to finish
// and send it later: the interface asks for it by itself as the member writes. The first time it is
// begun, and the member is told its number; saving it again, by that number, replaces what it said.
// It is theirs alone. Nothing reaches the mailbox (decision 0072).
import { mayKeepAsDraft } from './computations/composing.ts';
import { named, writtenBy } from './given.ts';
import { filesToSend } from '../emails/state/files-to-send.ts';
import { beginDraft, keepAsDraft } from '../emails/state/new-emails.ts';
import type { NewEmailGiven } from '../model/new-email.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import type { Actor } from '../world.ts';

export const saveNewEmailAsDraft = operation({
  name: 'SaveNewEmailAsDraft',
  call: async ({ db }, actor: Actor, given: NewEmailGiven): Promise<{ id: number }> => {
    const written = await writtenBy(db, actor, given);
    const mine = await named(db, actor, given.id);
    const files = (await filesToSend(db, mine?.id)).length > 0;
    accepted(mayKeepAsDraft(written, mine?.mode === 'leaving', files));
    if (!mine) return { id: await beginDraft(db, actor, written) };
    await keepAsDraft(db, mine.id, written);
    return { id: mine.id };
  },
});
