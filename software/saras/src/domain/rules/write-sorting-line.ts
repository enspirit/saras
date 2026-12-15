// WriteSortingLine — a member says what the threads a sender starts are given from now on, where they stand and values of the other
// attributes, or some of these: a sorting line is added, or the one of
// this pattern and mailbox says something else, or it replaces another line the member manages; then the rule is applied now, as
// the member asked (decision 0077). One transaction: the line is never written without its effect, nor two lines left for one.
import type { SortingLineGiven, SortingLineWritten } from '../../../shared/rule.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { attributesOf } from '../attributes/state/attributes.ts';
import { mailboxFor } from '../mailboxes/state/mailboxes.ts';
import type { Actor } from '../world.ts';
import { managesLine, mayBePattern, mayGive, mayManageLine } from './computations/sorting-lines.ts';
import { applyNow } from './state/rules.ts';
import { forgetLine, givenAt, keepLine, lineFor } from './state/sorting-lines.ts';

export const writeSortingLine = operation({
  name: 'WriteSortingLine',
  call: async ({ db }, actor: Actor, given: SortingLineGiven): Promise<SortingLineWritten> => {
    const [pattern, gives] = [accepted(mayBePattern(given.pattern)), accepted(mayGive(given.gives, await attributesOf(db, actor.organization)))];
    const mailbox = given.mailbox === undefined ? null : (await mailboxFor(db, actor, given.mailbox)).id;
    accepted(mayManageLine(actor, { mailbox }));
    const replaced = given.replacing === undefined ? null : await lineFor(db, actor, given.replacing);
    if (replaced) accepted(mayManageLine(actor, replaced));
    const was = await givenAt(db, actor, pattern, mailbox);
    const line = await keepLine(db, actor, { pattern, mailbox, gives });
    if (replaced && replaced.id !== line.id) await forgetLine(db, replaced.id);
    return { line: { ...line, canManage: managesLine(actor, line) }, was, ...(await applyNow(db, actor, 'sorting')) };
  },
});
