// RemoveFileFromNewEmail — a member takes away a file that waited to be sent with the new email
// they write: nothing of it is kept (decision 0073). Not while the email is leaving.
import { dropFile } from '../emails/state/files-to-send.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import type { Actor } from '../world.ts';
import { filesOf } from './given.ts';
import { newEmailOf } from './state/new-emails.ts';

export const removeFileFromNewEmail = operation({
  name: 'RemoveFileFromNewEmail',
  call: async ({ db }, actor: Actor, fileId: unknown): Promise<void> => {
    if ((await newEmailOf(db, actor))?.mode === 'leaving') throw new Refusal('conflict', 'newEmail.leaving');
    if (!(await dropFile(db, filesOf(actor), fileId))) throw new Refusal('notFound', 'files.notFound');
  },
});
