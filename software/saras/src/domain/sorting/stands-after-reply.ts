// StandsAfterReply — a reply was recorded (sent, or filed as a draft): the rule of "Stands in" is applied again to the thread it
// answers, which now holds a reply, and the thread stands where the rule says (decision 0041). A rule that says nothing, or that
// fails, leaves the thread where it stood. Not a rule of the organisation's own: whatever the rule says, the reply is recorded.
import { EMAIL_FOR_RULES, STATUS } from '../../../shared/attribute.ts';
import { EloError, compileRule } from '../../tooling/elo.ts';
import type { Sql } from '../../tooling/db.ts';
import { decidedByRule, decidedFrom, keptEmailForRules } from '../attributes/computations/attributes.ts';
import type { Decided } from '../attributes/computations/attributes.ts';
import { attributeOf } from '../attributes/state/attributes.ts';
import { keepThreadStanding, keptEmail } from '../emails/state/emails.ts';
import type { KeptEmail } from '../emails/state/emails.ts';
import type { OrganizationRow } from '../model/organization.ts';

/** The standing the rule gives the thread of the email, once the reply is recorded: nothing when the rule says nothing, or fails. */
async function standingOf(tx: Sql, organization: OrganizationRow, emailId: number): Promise<{ row: KeptEmail; decided: Decided } | null> {
  const attribute = await attributeOf(tx, organization, STATUS);
  const row = decidedByRule(attribute.decidedBy) && attribute.elo ? await keptEmail(tx, emailId) : undefined;
  if (!row) return null;
  try {
    const rule = compileRule(attribute.elo, EMAIL_FOR_RULES);
    const decided = decidedFrom(rule.run(keptEmailForRules(row, row.mailbox)), attribute.values);
    return decided ? { row, decided } : null;
  } catch (e) {
    if (e instanceof EloError) return null;
    throw e;
  }
}

export async function standsAfterReply(tx: Sql, organization: OrganizationRow, emailId: number): Promise<void> {
  const standing = await standingOf(tx, organization, emailId);
  if (standing) await keepThreadStanding(tx, standing.row.thread_ref, { status: standing.decided.value, source: 'rule', reason: standing.decided.reason });
}
