// WriteSortingLine — a member says what the threads a line speaks of, by who began them, words of their subject or both, are given
// from now on, where they stand and values of the other attributes, or some of these: a sorting line is added, or the one of
// these conditions and mailbox says something else, or it replaces another line the member manages; then the rule is applied now, as
// the member asked (decision 0077). A mailbox rule gives nothing: it asks the mailbox, of what moves next (decision 0098); a line on a stay is read by the clock (decision 0099). One transaction: the line is never written without its effect, nor two lines left for one.
import type { SortingLineGiven, SortingLineWritten } from '../../../shared/rule.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { attributesOf } from '../attributes/state/attributes.ts';
import { mailboxFor } from '../mailboxes/state/mailboxes.ts';
import type { Actor } from '../world.ts';
import { mayHave, onlyOfAMove } from './computations/mailbox-lines.ts';
import { managesLine, mayBeConditions, mayGive, mayManageLine } from './computations/sorting-lines.ts';
import { applyNow } from './state/rules.ts';
import { forgetLine, givenAt, keepLine, lineFor } from './state/sorting-lines.ts';

export const writeSortingLine = operation({
  name: 'WriteSortingLine',
  call: async ({ db }, actor: Actor, given: SortingLineGiven): Promise<SortingLineWritten> => {
    const said = accepted(mayBeConditions(given));
    const attributes = await attributesOf(db, actor.organization);
    const gives = said.asks ? {} : accepted(mayGive(given.gives, attributes, said.on));
    const having = accepted(said.on === 'move' || said.on === 'stay' ? mayHave(given.having, attributes) : onlyOfAMove(given.having));
    const mailbox = given.mailbox === undefined ? null : (await mailboxFor(db, actor, given.mailbox)).id;
    accepted(mayManageLine(actor, { mailbox }));
    const replaced = given.replacing === undefined ? null : await lineFor(db, actor, given.replacing);
    if (replaced) accepted(mayManageLine(actor, replaced));
    const was = await givenAt(db, actor, { ...said, having, mailbox });
    const line = await keepLine(db, actor, { ...said, having, mailbox, gives });
    if (replaced && replaced.id !== line.id) await forgetLine(db, replaced.id);
    return { line: { ...line, canManage: managesLine(actor, line) }, was, ...(await applyNow(db, actor, 'sorting')) };
  },
});
