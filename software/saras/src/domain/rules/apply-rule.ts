// ApplyRule — a member has a rule applied now: the threads it speaks of, in the mailboxes the member may use, are given what it
// gives, as they would have been had it been there when they started. What the rule speaks of is its definition's to say, and how it
// is run its kind's (decision 0077).
import { RULE_KINDS } from '../../../shared/rule.ts';
import type { RuleApplied, RuleKind } from '../../../shared/rule.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import type { Actor } from '../world.ts';
import { applyNow } from './state/rules.ts';

const isKind = (kind: unknown): kind is RuleKind => RULE_KINDS.some((known) => known === kind);

export const applyRule = operation({
  name: 'ApplyRule',
  call: async ({ db }, actor: Actor, kind: unknown): Promise<RuleApplied> => {
    if (!isKind(kind)) throw new Refusal('invalid', 'rules.noSuchRule');
    return applyNow(db, actor, kind);
  },
});
