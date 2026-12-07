// ReadEmailsOfBoard — observation: a board, with the 200 most recent emails it shows this member,
// as searched: only those of mailboxes they may use.
import type { EmailsOfBoard } from '../../../shared/board.ts';
import { emailsOfView } from '../emails/email-summaries.ts';
import { operation } from '../operation.ts';
import { boardFor } from '../state/boards.ts';
import type { Actor } from '../world.ts';
import { boardSeenBy } from './board-seen-by.ts';

export const readEmailsOfBoard = operation({
  name: 'ReadEmailsOfBoard',
  call: async ({ db }, actor: Actor, boardId: number, search: string = ''): Promise<EmailsOfBoard> => {
    const board = await boardSeenBy(db, actor, await boardFor(db, actor, boardId));
    return { board, emails: await emailsOfView(db, actor, { board: board.id, search }) };
  },
});
