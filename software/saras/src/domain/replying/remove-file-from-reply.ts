// RemoveFileFromReply — a member takes away a file that waited to be sent with the reply to an
// email: nothing of it is kept (decision 0073). Not while the reply is leaving: it is taken back first.
import { emailFor } from '../emails/state/emails.ts';
import { dropFile } from '../emails/state/files-to-send.ts';
import { isLeaving } from '../emails/state/leaving-replies.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import type { Actor } from '../world.ts';

export const removeFileFromReply = operation({
  name: 'RemoveFileFromReply',
  call: async ({ db }, actor: Actor, emailId: unknown, fileId: unknown): Promise<void> => {
    const row = await emailFor(db, actor, emailId);
    if (await isLeaving(db, row.id)) throw new Refusal('conflict', 'reply.leaving');
    if (!(await dropFile(db, { email: row.id }, fileId))) throw new Refusal('notFound', 'files.notFound');
  },
});
