// TakeBackSender — a member takes back what they just said of a sender: the line is put back as it was, or taken away when there was
// none and it still gives what it gave; and of the threads it moved, those that stand where the rule put them, which nobody moved
// since, are to sort again (decision 0077).
import type { RuleApplied, SenderTakenBack } from '../../../shared/rule.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { takenBackFromRule } from '../emails/state/standing.ts';
import type { Actor } from '../world.ts';
import { mayGive, mayManageLine } from './computations/senders.ts';
import { forgetLineGiving, keepLine, lineFor } from './state/senders.ts';

export const takeBackSender = operation({
  name: 'TakeBackSender',
  call: async ({ db }, actor: Actor, lineId: number, taken: SenderTakenBack): Promise<RuleApplied> => {
    const line = await lineFor(db, actor, lineId);
    accepted(mayManageLine(actor, line));
    const gives = accepted(mayGive(taken.gives));
    if (taken.was) await keepLine(db, actor, { pattern: line.pattern, mailbox: line.mailbox, gives: accepted(mayGive(taken.was)) });
    else await forgetLineGiving(db, line.id, gives);
    const emails = await takenBackFromRule(db, actor, taken.emails, 'senders');
    return { changed: emails.length, emails };
  },
});
