// ApplyRule — a member has a rule applied now: the threads it speaks of, in the mailboxes the member may use, are given what it
// gives, as they would have been had it been there when they started. What the rule speaks of is its definition's to say, and how it
// is run its kind's (decision 0077). Asked by an administrator of an organisation just furnished, the rule is applied in every
// mailbox of the organisation: a reset put every conversation back to sort, those of the mailboxes they do not see too, and what
// they have applied next sorts them all again (decision 0141). They are told nothing of what they may not see.
import { RULE_KINDS } from '../../../shared/rule.ts';
import type { RuleApplied, RuleKind } from '../../../shared/rule.ts';
import { justFurnished } from '../access/state/settings.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import type { Actor } from '../world.ts';
import { applyNow } from './state/rules.ts';

const isKind = (kind: unknown): kind is RuleKind => RULE_KINDS.some((known) => known === kind);

export const applyRule = operation({
  name: 'ApplyRule',
  call: async ({ db }, actor: Actor, kind: unknown): Promise<RuleApplied> => {
    if (!isKind(kind)) throw new Refusal('invalid', 'rules.noSuchRule');
    return applyNow(db, actor, kind, actor.membership.role === 'admin' && (await justFurnished(db, actor.organization.id)));
  },
});
