// SortByRules — when an email is fetched, the rules of the organisation's attributes say what
// they can of it, at no cost: where it stands, and the attributes of the organisation's own.
// A rule that says nothing, fails or takes too long leaves its attribute undecided; with
// "Stands in" undecided, the email is to handle, and nobody decided so. A step of FetchMailbox,
// whose specification says it.
import { EMAIL_FOR_RULES } from '../../../shared/attribute.ts';
import { STATUS } from '../../../shared/attribute.ts';
import type { Attribute, ValueOfEmail } from '../../../shared/attribute.ts';
import type { EmailStatus } from '../../../shared/email.ts';
import { EloError, compileRule } from '../../tooling/elo.ts';
import type { Rule } from '../../tooling/elo.ts';
import { decidedByRule, decidedFrom, emailForRules, ruleValue } from '../attributes/computations/attributes.ts';
import type { Decided } from '../attributes/computations/attributes.ts';
import type { Standing } from '../emails/computations/emails.ts';
import type { IncomingEmail, ThreadSeen } from '../model/email.ts';
import { FIRST_STEP } from '../../../shared/workflow.ts';

/** An attribute with its rule, ready to run. */
export interface Ruled {
  attribute: Attribute;
  rule: Rule;
}

/** The attributes a rule decides, each rule compiled once for the whole fetch. One that does not compile is left out. */
export const ruled = (attributes: Attribute[]): Ruled[] =>
  attributes.filter((attribute) => decidedByRule(attribute.decidedBy) && attribute.elo).flatMap((attribute) => {
    try {
      return [{ attribute, rule: compileRule(attribute.elo, EMAIL_FOR_RULES) }];
    } catch {
      return [];
    }
  });

/** What one rule says of an email; nothing when it fails. */
function said({ attribute, rule }: Ruled, input: unknown): Decided | null {
  try {
    return decidedFrom(rule.run(input), attribute.values);
  } catch (e) {
    if (!(e instanceof EloError)) throw e;
    return null;
  }
}

/** Where a rule may put an email: any step but replied, which a reply says. */
const STATUS_OF: Record<string, EmailStatus> = { sort: 'sort', todo: 'todo', none: 'none', ignored: 'ignored' };

/** Where a fetched email first stands, and its other attributes, as the rules say. */
export function sortByRules(rules: Ruled[], email: IncomingEmail, mailboxAddress: string, thread: ThreadSeen): Standing {
  const input = emailForRules(email, mailboxAddress, thread);
  const decided = new Map(rules.map((r) => [r.attribute.key, said(r, input)] as const).filter(([, d]) => d !== null)) as Map<string, Decided>;
  const stands = STATUS_OF[decided.get(STATUS)?.value ?? ''];
  const attributes: Record<string, ValueOfEmail> = {};
  for (const [key, said] of decided) if (key !== STATUS) attributes[key] = ruleValue(said);
  return {
    status: stands ?? FIRST_STEP,
    source: stands ? 'rule' : 'none',
    reason: stands ? decided.get(STATUS)!.reason : '',
    attributes,
  };
}
