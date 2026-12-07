// SortAgainByRule — an administrator has the rule of an attribute applied to the emails
// already kept, after writing or changing it.
//
//   DomPre   an attribute decided by a rule, and the emails the administrator may use
//   DomPost  each of those emails has, for that attribute, what the rule says of it now
//   ReqPre   the member is an administrator
//            the attribute is decided by a rule, which Elo can read
//   ReqPost  a value a member set by hand is left as it is
//            a value the rule had given goes where the rule no longer speaks
//            "Stands in": emails replied, placed by a member, or fetched before their headers
//            were kept are left where they stand; one the rule no longer places is to handle
//            an email in another member's own mailbox is neither read nor changed
//            the writes are batched: one statement for the statuses, one for the values
//            what a member decides of an email meanwhile is kept: it waits for the rule, and is written after it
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

/** The status of each email once the rule is applied again, written in one statement. */
async function standAgain(world: Transacted, decisions: Decision[]): Promise<number> {
  const stands = decisions.flatMap(({ email, decided }) => {
    const again = standsAgain(sortingOf(email), decided);
    return again ? [{ id: email.id, ...again }] : [];
  });
  await keepStandings(world.db, stands);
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
