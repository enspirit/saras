// ApplyRule — a member has a rule applied now: the threads it speaks of, in the mailboxes the member may use, are given what it
// gives, as they would have been had it been there when they started. What the rule speaks of is its definition's to say (decision 0077).
import { RULE_KINDS } from '../../../shared/rule.ts';
import type { RuleApplied } from '../../../shared/rule.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import { sortByRule, threadsStandingIn } from '../emails/state/standing.ts';
import type { Actor } from '../world.ts';
import { SENDERS, movedBy } from './computations/rules.ts';
import { linesSeenBy } from './state/senders.ts';

export const applyRule = operation({
  name: 'ApplyRule',
  call: async ({ db }, actor: Actor, kind: unknown): Promise<RuleApplied> => {
    if (!RULE_KINDS.some((known) => known === kind)) throw new Refusal('notFound', 'rules.noSuchRule');
    const standing = (await threadsStandingIn(db, actor, SENDERS.from)).map((thread) => ({ ...thread, status: SENDERS.from }));
    let changed = 0;
    for (const [status, ids] of movedBy(SENDERS, standing, await linesSeenBy(db, actor))) changed += await sortByRule(db, ids, SENDERS.from, status, SENDERS.kind);
    return { changed };
  },
});
