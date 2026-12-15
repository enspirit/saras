// State: the rules as the software runs them (decisions 0071, 0077). Each kind says how what the organisation keeps for it is read:
// as a member sees it, when it is applied now; as a mailbox's fetch needs it, when threads start; and which threads it may speak of,
// so that applying it does not read every thread to sort. The rules are asked in their order; what they give is written in one place.
import type { RuleApplied, RuleKind } from '../../../../shared/rule.ts';
import { domainOf } from '../../../../shared/rule.ts';
import type { ListHeaders } from '../../../../shared/rule.ts';
import type { Sql } from '../../../tooling/db.ts';
import type { Placed, Starting } from '../../emails/computations/threads.ts';
import { giveByRule, takeBackFromRule, threadsBegunBy, threadsStandingIn } from '../../emails/state/standing.ts';
import { heldOnceTakenBack } from '../computations/given.ts';
import type { Actor } from '../../world.ts';
import { RULES, givenNow, saidBy } from '../computations/rules.ts';
import type { Rule } from '../computations/rules.ts';
import { ANYONE, byDomain } from '../computations/sorting-lines.ts';
import type { LinesByDomain } from '../computations/sorting-lines.ts';
import { startingBy } from '../computations/started.ts';
import type { AskedAtStart } from '../computations/started.ts';
import { linesHoldingFor, linesSeenBy } from './sorting-lines.ts';

/** How the software runs a rule: what it keeps, read two ways, and the domains of who began the threads it may speak of (none named: any, as when a line speaks of anyone). */
interface Running<Kept> {
  rule: Rule<Kept>;
  seenBy: (db: Sql, actor: Actor) => Promise<Kept>;
  holdingFor: (db: Sql, mailbox: number, senders: string[]) => Promise<Kept>;
  startedAt: (kept: Kept) => string[] | null;
}

const SORTING: Running<LinesByDomain> = {
  rule: RULES.sorting,
  seenBy: async (db, actor) => byDomain(await linesSeenBy(db, actor)),
  holdingFor: async (db, mailbox, senders) => byDomain(await linesHoldingFor(db, mailbox, [...new Set(senders.flatMap((sender) => domainOf(sender) ?? []))])),
  startedAt: (lines) => (lines.has(ANYONE) ? null : [...lines.keys()]),
};

/** Applies a rule now, as a member asked: what it gives, given to the threads it speaks of that it changes. Those, by their first email. */
const applying = <Kept>({ rule, seenBy, startedAt }: Running<Kept>) => async (db: Sql, actor: Actor): Promise<RuleApplied> => {
  const kept = await seenBy(db, actor);
  const given = givenNow(rule, await threadsStandingIn(db, actor, rule.from, startedAt(kept)), kept);
  const changed = new Set(await giveByRule(db, given.map(({ thread, held }) => ({ id: thread.id, was: thread, next: held }))));
  const emails = given.filter(({ thread }) => changed.has(thread.id)).map(({ thread }) => thread.emailId);
  return { changed: emails.length, emails };
};

/** What one rule says of a thread that starts in this mailbox, from what it keeps for who began the threads of a batch. */
const askedAtStart = <Kept>({ rule, holdingFor }: Running<Kept>) => async (db: Sql, mailbox: number, senders: string[]): Promise<AskedAtStart> => {
  const kept = await holdingFor(db, mailbox, senders);
  return (thread) => ((gives) => gives && { gives, rule: rule.kind })(saidBy(rule, 'started', thread, kept));
};

const APPLYING: Record<RuleKind, (db: Sql, actor: Actor) => Promise<RuleApplied>> = { sorting: applying(SORTING) };
const AT_START = [askedAtStart(SORTING)];

export const applyNow = (db: Sql, actor: Actor, kind: RuleKind): Promise<RuleApplied> => APPLYING[kind](db, actor);

/**
 * Takes back what a rule gave the threads of these emails, in the mailboxes a member may use, where they still hold it: whichever of
 * what it keeps gave it, read before `restore` puts that back as it was. Those it put in a step go back to sort, and each value it gave
 * is what the rule gives once restored, or none (decision 0077).
 */
const takingBack = <Kept>({ rule, seenBy }: Running<Kept>) => async (db: Sql, actor: Actor, emails: number[], restore: () => Promise<void>): Promise<RuleApplied> => {
  const [threads, now] = [await threadsBegunBy(db, actor, emails), await seenBy(db, actor)];
  await restore();
  const before = await seenBy(db, actor);
  const back = threads.flatMap((thread) => {
    const gave = rule.gives(thread, now);
    const next = gave && heldOnceTakenBack(thread, gave, rule.gives(thread, before) ?? null, rule.kind);
    return next ? [{ id: thread.id, emailId: thread.emailId, was: thread, next }] : [];
  });
  const changed = new Set(await takeBackFromRule(db, back));
  const moved = back.filter(({ id }) => changed.has(id)).map(({ emailId }) => emailId);
  return { changed: moved.length, emails: moved };
};

const TAKING_BACK: Record<RuleKind, ReturnType<typeof takingBack>> = { sorting: takingBack(SORTING) };

export const takeBack = (db: Sql, actor: Actor, kind: RuleKind, emails: number[], restore: () => Promise<void>): Promise<RuleApplied> => TAKING_BACK[kind](db, actor, emails, restore);

/** What the rules give the threads a batch of a mailbox starts, in their order. One statement per rule, for who began the threads of the batch. */
export async function startingOf(db: Sql, mailbox: number, emails: { fromAddr: string; subject: string; inReplyTo: string; headers?: ListHeaders }[], placed: Placed[]): Promise<Starting[]> {
  const rules = await Promise.all(AT_START.map((asked) => asked(db, mailbox, emails.map((email) => email.fromAddr))));
  return startingBy(emails, placed, mailbox, rules);
}
