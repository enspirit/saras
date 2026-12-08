// SortAgainByRule — an administrator has the rule of an attribute applied to the emails
// already kept, after writing or changing it.
import { EMAIL_FOR_RULES } from '../../../shared/attribute.ts';
import { STATUS } from '../../../shared/attribute.ts';
import type { Attribute, SortedAgain } from '../../../shared/attribute.ts';
import { EloError, compileRule } from '../../tooling/elo.ts';
import type { Rule } from '../../tooling/elo.ts';
import { isAdministrator } from '../access/computations/access.ts';
import { decidedByRule, decidedFrom, keptEmailForRules } from '../attributes/computations/attributes.ts';
import type { Decided } from '../attributes/computations/attributes.ts';
import { standsAgain, valueAgain } from './computations/sorting-again.ts';
import { ruleReads } from '../attributes/attribute-rules.ts';
import { operation } from '../operation.ts';
import { Refusal, accepted } from '../refusal.ts';
import { attributeOf } from '../attributes/state/attributes.ts';
import { emailsMayUse, keepStandings, keepValues } from '../emails/state/emails.ts';
import type { KeptEmail } from '../emails/state/emails.ts';
import type { Actor, Transacted } from '../world.ts';

/** What the rule says of a kept email; nothing when it fails on it. */
function said(rule: Rule, attribute: Attribute, email: KeptEmail): Decided | null {
  try {
    return decidedFrom(rule.run(keptEmailForRules(email, email.mailbox)), attribute.values);
  } catch (e) {
    if (!(e instanceof EloError)) throw e;
    return null;
  }
}

/** An email with what the rule says of it, or null. */
type Decision = { email: KeptEmail; decided: Decided | null };

const sortingOf = (email: KeptEmail) => ({ status: email.status, source: email.triage_source, hasHeaders: email.headers_json !== '{}', attributes: JSON.parse(email.attributes_json) });

/**
 * The standing of each thread once the rule is applied again, written in one statement. The
 * standing is the thread's: where several of its emails say otherwise, the last of them (in
 * order of their numbers) decides.
 */
async function standAgain(world: Transacted, decisions: Decision[]): Promise<number> {
  const stands = decisions.flatMap(({ email, decided }) => {
    const again = standsAgain(sortingOf(email), decided);
    return again ? [{ thread: email.thread_ref, ...again }] : [];
  });
  await keepStandings(world.db, [...new Map(stands.map((stand) => [stand.thread, stand])).values()]);
  return stands.length;
}

/** The values of each email once the rule is applied again, written in one statement. */
async function valuesAgain(world: Transacted, key: string, decisions: Decision[]): Promise<number> {
  const values = decisions.flatMap(({ email, decided }) => {
    const again = valueAgain(key, sortingOf(email), decided);
    return again ? [{ id: email.id, ...again }] : [];
  });
  await keepValues(world.db, values);
  return values.length;
}

export const sortAgainByRule = operation({
  name: 'SortAgainByRule',
  call: async (world, actor: Actor, key: unknown): Promise<SortedAgain> => {
    accepted(isAdministrator(actor));
    const attribute = await attributeOf(world.db, actor.organization, key);
    if (!decidedByRule(attribute.decidedBy) || !attribute.elo) throw new Refusal('invalid', 'attributes.ruleRequired');
    ruleReads(attribute.elo);
    const rule = compileRule(attribute.elo, EMAIL_FOR_RULES);
    const emails = await emailsMayUse(world.db, actor.organization.id, actor.member.id);
    const decisions = emails.map((email) => ({ email, decided: said(rule, attribute, email) }));
    const changed = attribute.key === STATUS ? await standAgain(world, decisions) : await valuesAgain(world, attribute.key, decisions);
    return { examined: emails.length, changed };
  },
});
