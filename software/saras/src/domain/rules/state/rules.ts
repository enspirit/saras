// State: the rules as the software runs them (decisions 0071, 0077). Each kind says how what the organisation keeps for it is read:
// as a member sees it, when it is applied now; as a mailbox's fetch needs it, when threads start; and which threads it may speak of,
// so that applying it does not read every thread to sort. The rules are asked in their order; what they give is written in one place.
import type { RuleApplied, RuleKind } from '../../../../shared/rule.ts';
import { domainOf } from '../../../../shared/rule.ts';
import type { Sql } from '../../../tooling/db.ts';
import type { Placed, Starting } from '../../emails/computations/threads.ts';
import { giveByRule, threadsStandingIn } from '../../emails/state/standing.ts';
import type { Actor } from '../../world.ts';
import { RULES, givenNow, saidBy } from '../computations/rules.ts';
import type { Rule } from '../computations/rules.ts';
import { byDomain } from '../computations/senders.ts';
import type { LinesByDomain } from '../computations/senders.ts';
import { startingBy } from '../computations/started.ts';
import type { AskedAtStart } from '../computations/started.ts';
import { linesHoldingFor, linesSeenBy } from './senders.ts';

/** How the software runs a rule: what it keeps, read two ways, and the domains of who began the threads it may speak of (none named: any). */
interface Running<Kept> {
  rule: Rule<Kept>;
  seenBy: (db: Sql, actor: Actor) => Promise<Kept>;
  holdingFor: (db: Sql, mailbox: number, senders: string[]) => Promise<Kept>;
  startedAt: (kept: Kept) => string[] | null;
}

const SENDERS: Running<LinesByDomain> = {
  rule: RULES.senders,
  seenBy: async (db, actor) => byDomain(await linesSeenBy(db, actor)),
  holdingFor: async (db, mailbox, senders) => byDomain(await linesHoldingFor(db, mailbox, [...new Set(senders.flatMap((sender) => domainOf(sender) ?? []))])),
  startedAt: (lines) => [...lines.keys()],
};

/** Applies a rule now, as a member asked: what it gives, given to the threads it speaks of that it changes. Those, by their first email. */
const applying = <Kept>({ rule, seenBy, startedAt }: Running<Kept>) => async (db: Sql, actor: Actor): Promise<RuleApplied> => {
  const kept = await seenBy(db, actor);
  const standing = (await threadsStandingIn(db, actor, rule.from, startedAt(kept))).map((thread) => ({ ...thread, status: rule.from }));
  const given = givenNow(rule, standing, kept);
  const changed = new Set(await giveByRule(db, rule.kind, rule.from, given.map(({ thread, gives }) => ({ id: thread.id, gives }))));
  const emails = given.filter(({ thread }) => changed.has(thread.id)).map(({ thread }) => thread.emailId);
  return { changed: emails.length, emails };
};

/** What one rule says of a thread that starts in this mailbox, from what it keeps for the senders of a batch. */
const askedAtStart = <Kept>({ rule, holdingFor }: Running<Kept>) => async (db: Sql, mailbox: number, senders: string[]): Promise<AskedAtStart> => {
  const kept = await holdingFor(db, mailbox, senders);
  return (thread) => ((gives) => gives && { status: gives.status, rule: rule.kind })(saidBy(rule, 'started', thread, kept));
};

const APPLYING: Record<RuleKind, (db: Sql, actor: Actor) => Promise<RuleApplied>> = { senders: applying(SENDERS) };
const AT_START = [askedAtStart(SENDERS)];

export const applyNow = (db: Sql, actor: Actor, kind: RuleKind): Promise<RuleApplied> => APPLYING[kind](db, actor);

/** What the rules give the threads a batch of a mailbox starts, in their order. One statement per rule, for the senders of the batch. */
export async function startingOf(db: Sql, mailbox: number, emails: { fromAddr: string; inReplyTo: string }[], placed: Placed[]): Promise<Starting[]> {
  const rules = await Promise.all(AT_START.map((asked) => asked(db, mailbox, emails.map((email) => email.fromAddr))));
  return startingBy(emails, placed, mailbox, rules);
}
