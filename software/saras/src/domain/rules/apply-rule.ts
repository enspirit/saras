// ApplyRule — a member has a rule applied now: the threads it speaks of, in the mailboxes the member may use, are given what it
// gives, as they would have been had it been there when they started. What the rule speaks of is its definition's to say (decision 0077).
import { RULE_KINDS } from '../../../shared/rule.ts';
import type { RuleApplied } from '../../../shared/rule.ts';
import { operation } from '../operation.ts';
import { Refusal } from '../refusal.ts';
import { sortByRule, threadsStandingIn } from '../emails/state/standing.ts';
import type { Actor } from '../world.ts';
import { SENDERS, movedBy } from './computations/rules.ts';
import { byDomain } from './computations/senders.ts';
import { linesSeenBy } from './state/senders.ts';

export const applyRule = operation({
  name: 'ApplyRule',
  call: async ({ db }, actor: Actor, kind: unknown): Promise<RuleApplied> => {
    if (!RULE_KINDS.some((known) => known === kind)) throw new Refusal('notFound', 'rules.noSuchRule');
    const lines = byDomain(await linesSeenBy(db, actor));
    const standing = (await threadsStandingIn(db, actor, SENDERS.from, [...lines.keys()])).map((thread) => ({ ...thread, status: SENDERS.from }));
    const moved: number[] = [];
    for (const [status, ids] of movedBy(SENDERS, standing, lines)) moved.push(...(await sortByRule(db, ids, SENDERS.from, status, SENDERS.kind)));
    const emails = standing.filter((thread) => moved.includes(thread.id)).map((thread) => thread.emailId);
    return { changed: emails.length, emails };
  },
});
