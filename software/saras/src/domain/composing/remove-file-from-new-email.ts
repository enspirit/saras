// RemoveFileFromNewEmail — a member takes away a file that waited to be sent with a new email
// they write: nothing of it is kept (decision 0073). Not while the email is leaving.
import { dropFile } from '../emails/state/files-to-send.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import type { Actor } from '../world.ts';
import { named } from './given.ts';

export const removeFileFromNewEmail = operation({
  name: 'RemoveFileFromNewEmail',
  call: async ({ db }, actor: Actor, id: unknown, fileId: unknown): Promise<void> => {
    const mine = await named(db, actor, Number(id) || 0);
    if (mine!.mode === 'leaving') throw new Refusal('conflict', 'newEmail.leaving');
    if (!(await dropFile(db, mine!.id, fileId))) throw new Refusal('notFound', 'files.notFound');
  },
});
