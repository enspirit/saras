// SortSender — a member says what the threads a sender starts are given from now on: a line of the senders is added, or the one of
// this pattern and mailbox says something else. Nothing that is kept moves.
import type { SenderGiven, SenderLine } from '../../../shared/rule.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { mailboxFor } from '../mailboxes/state/mailboxes.ts';
import type { Actor } from '../world.ts';
import { managesLine, mayBePattern, mayGive, mayManageLine } from './computations/senders.ts';
import { keepLine } from './state/senders.ts';

export const sortSender = operation({
  name: 'SortSender',
  call: async ({ db }, actor: Actor, given: SenderGiven): Promise<SenderLine> => {
    const [pattern, gives] = [accepted(mayBePattern(given.pattern)), accepted(mayGive(given.gives))];
    const mailbox = given.mailbox === undefined ? null : (await mailboxFor(db, actor, given.mailbox)).id;
    accepted(mayManageLine(actor, { mailbox }));
    const line = await keepLine(db, actor, { pattern, mailbox, gives });
    return { ...line, canManage: managesLine(actor, line) };
  },
});
