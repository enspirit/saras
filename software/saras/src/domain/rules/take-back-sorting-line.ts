// TakeBackSortingLine — a member takes back the sorting line they just wrote: the line is put back as it was, or taken away when there was
// none and it still gives what it gave; and of the threads it changed, those that stand where the rule put them, which nobody moved
// since, are to sort again, and the values it gave that nobody changed since are what the line gave before, or none (decision 0077).
import type { RuleApplied, SortingLineTakenBack } from '../../../shared/rule.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { attributesOf } from '../attributes/state/attributes.ts';
import type { Actor } from '../world.ts';
import { mayGive, mayManageLine } from './computations/sorting-lines.ts';
import { takeBack } from './state/rules.ts';
import { forgetLineGiving, keepLine, lineFor } from './state/sorting-lines.ts';

export const takeBackSortingLine = operation({
  name: 'TakeBackSortingLine',
  call: async ({ db }, actor: Actor, lineId: number, taken: SortingLineTakenBack): Promise<RuleApplied> => {
    const line = await lineFor(db, actor, lineId);
    accepted(mayManageLine(actor, line));
    const attributes = await attributesOf(db, actor.organization);
    const [gives, was] = [accepted(mayGive(taken.gives, attributes, line.on)), taken.was ? accepted(mayGive(taken.was, attributes, line.on)) : null];
    const restore = async (): Promise<void> => void (was ? await keepLine(db, actor, { pattern: line.pattern, subject: line.subject, newsletter: line.newsletter, on: line.on, standingIn: line.standingIn, mailbox: line.mailbox, gives: was }) : await forgetLineGiving(db, line.id, gives));
    return takeBack(db, actor, 'sorting', taken.emails, restore);
  },
});
