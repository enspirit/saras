// WriteSortingLine — a member says what the threads a line speaks of, by who began them, words of their subject or both, are given
// from now on, where they stand and values of the other attributes, or some of these: a sorting line is added, or the one of
// these conditions and mailbox says something else, or it replaces another line the member manages; then the rule is applied now, as
// the member asked (decision 0077). A line on a stay is read by the clock (decision 0099). A case of an effect in the mailbox gives
// nothing: once it is written, every thread of the organisation is to tell its mailbox what the cases now want (decision 0100).
// A line on a conversation that starts may forward its first email: it does so at the fetches to come, never now (decision 0154).
// One transaction: the line is never written without its effect, nor two lines left for one.
import type { SortingLineGiven, SortingLineWritten } from '../../../shared/rule.ts';
import { operation } from '../operation.ts';
import { accepted } from '../refusal.ts';
import { attributesOf } from '../attributes/state/attributes.ts';
import { mailboxFor } from '../mailboxes/state/mailboxes.ts';
import type { Actor } from '../world.ts';
import { tellAll } from '../emails/state/told.ts';
import { mayForward } from './computations/forwarding.ts';
import { mayHave, noValuesAsked } from './computations/mailbox-lines.ts';
import { managesLine, mayBeConditions, mayGive, mayManageLine } from './computations/sorting-lines.ts';
import { applyNow } from './state/rules.ts';
import { forgetLine, givenAt, keepLine, lineFor } from './state/sorting-lines.ts';

export const writeSortingLine = operation({
  name: 'WriteSortingLine',
  call: async ({ db }, actor: Actor, given: SortingLineGiven): Promise<SortingLineWritten> => {
    const said = accepted(mayBeConditions(given));
    const { forwardTo } = accepted(mayForward(given, said.on));
    const attributes = await attributesOf(db, actor.organization);
    const gives = said.on === 'in' ? {} : accepted(mayGive(given.gives, attributes, said.on));
    const having = accepted(said.on === 'in' || said.on === 'stay' ? mayHave(given.having, attributes) : noValuesAsked(given.having));
    const mailbox = given.mailbox === undefined ? null : (await mailboxFor(db, actor, given.mailbox)).id;
    accepted(mayManageLine(actor, { mailbox }));
    const replaced = given.replacing === undefined ? null : await lineFor(db, actor, given.replacing);
    if (replaced) accepted(mayManageLine(actor, replaced));
    const was = await givenAt(db, actor, { ...said, having, mailbox });
    const line = await keepLine(db, actor, { ...said, forwardTo, having, mailbox, gives });
    if (replaced && replaced.id !== line.id) await forgetLine(db, replaced.id);
    if (said.on === 'in' || replaced?.on === 'in') await tellAll(db, actor.organization.id);
    return { line: { ...line, canManage: managesLine(actor, line) }, was, ...(await applyNow(db, actor, 'sorting')) };
  },
});
