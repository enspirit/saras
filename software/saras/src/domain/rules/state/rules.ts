// State: the rules as the software runs them (decisions 0071, 0077). Each kind says how what the organisation keeps for it is read:
// as a member sees it, when it is applied now; as a mailbox's fetch needs it, when threads start; and which threads it may speak of,
// so that applying it does not read every thread to sort. The rules are asked in their order; what they give is written in one place.
import type { RuleApplied, RuleKind } from '../../../../shared/rule.ts';
import { domainOf } from '../../../../shared/rule.ts';
import type { Sql } from '../../../tooling/db.ts';
import type { Joining, Placed, Starting } from '../../emails/computations/threads.ts';
import { bringBack, giveByRule, heldOf, takeBackFromRule, threadsBegunBy, threadsStandingIn } from '../../emails/state/standing.ts';
import { givenByLine, heldOnceTakenBack } from '../computations/given.ts';
import type { Actor } from '../../world.ts';
import { RULES, givenNow, saidBy } from '../computations/rules.ts';
import type { Asked, Rule } from '../computations/rules.ts';
import { forwardedBy } from '../computations/forwarding.ts';
import { ANYONE, byDomain, lineSpeaking } from '../computations/sorting-lines.ts';
import type { Line, LinesByDomain } from '../computations/sorting-lines.ts';
import { givenOnWrite } from '../computations/written-again.ts';
import { startingBy } from '../computations/started.ts';
import type { AskedAtStart, StartingEmail } from '../computations/started.ts';
import { mailboxesUsable } from '../../mailboxes/state/mailboxes.ts';
import { beginForwards } from '../../composing/forwarding.ts';
import type { RulesAtFetch } from '../../emails/state/fetched.ts';
import { linesHoldingFor, linesOfOrganization, linesSeenBy } from './sorting-lines.ts';

/** How the software runs a rule: what it keeps, read two ways, and the domains of who began the threads it may speak of (none named: any, as when a line speaks of anyone). */
interface Running<Kept> {
  rule: Rule<Kept>;
  seenBy: (db: Sql, actor: Actor, everywhere?: boolean) => Promise<Kept>;
  holdingFor: (db: Sql, mailbox: number, senders: string[]) => Promise<Kept>;
  startedAt: (kept: Kept) => string[] | null;
  /** The line that speaks of a thread, of a rule that keeps lines: the thread says which one it was (decision 0156), and it forwards the first email of one that starts (decision 0154). */
  speaking?: (thread: Asked, kept: Kept) => Line | undefined;
}

const SORTING: Running<LinesByDomain> = {
  rule: RULES.sorting,
  seenBy: async (db, actor, everywhere) => byDomain(everywhere ? await linesOfOrganization(db, actor.organization.id) : await linesSeenBy(db, actor)),
  holdingFor: async (db, mailbox, senders) => byDomain(await linesHoldingFor(db, mailbox, [...new Set(senders.flatMap((sender) => domainOf(sender) ?? []))])),
  startedAt: (lines) => (lines.has(ANYONE) ? null : [...lines.keys()]),
  speaking: (thread, lines) => lineSpeaking(lines, thread.mailbox, thread),
};

/** The welcome keeps nothing, and speaks of the threads anyone began. */
const WELCOME: Running<null> = { rule: RULES.welcome, seenBy: async () => null, holdingFor: async () => null, startedAt: () => null };

/**
 * Applies a rule now, as a member asked: what it gives, given to the threads it speaks of that it changes. Those, by their first email.
 * `everywhere`, the threads of every mailbox of the organisation are given it, by the lines of each; the member is still told those
 * of the mailboxes they may use, and nothing of the others.
 */
const applying = <Kept>({ rule, seenBy, startedAt, speaking }: Running<Kept>) => async (db: Sql, actor: Actor, everywhere: boolean): Promise<RuleApplied> => {
  const kept = await seenBy(db, actor, everywhere);
  const given = givenNow(rule, await threadsStandingIn(db, actor, rule.from, startedAt(kept), everywhere), kept);
  const changed = new Set(await giveByRule(db, given.map(({ thread, held }) => ({ id: thread.id, was: thread, next: held, lines: givenByLine(thread, held, speaking?.(thread, kept)?.id) }))));
  const usable = new Set(everywhere ? await mailboxesUsable(db, actor) : given.map(({ thread }) => thread.mailbox));
  const emails = given.filter(({ thread }) => changed.has(thread.id) && usable.has(thread.mailbox)).map(({ thread }) => thread.emailId);
  return { changed: emails.length, emails };
};

/** What one rule says of a thread that starts in this mailbox, from what it keeps for who began the threads of a batch. */
const askedAtStart = <Kept>({ rule, holdingFor, speaking }: Running<Kept>) => async (db: Sql, mailbox: number, senders: string[]): Promise<AskedAtStart> => {
  const kept = await holdingFor(db, mailbox, senders);
  return (thread) => {
    const [gives, line] = [saidBy(rule, 'started', thread, kept), speaking?.(thread, kept)];
    return gives && { gives, rule: rule.kind, line: line?.id, forward: forwardedBy(line, thread.arrived) };
  };
};

const APPLYING: Record<RuleKind, (db: Sql, actor: Actor, everywhere: boolean) => Promise<RuleApplied>> = { sorting: applying(SORTING), welcome: applying(WELCOME) };
const AT_START = [askedAtStart(SORTING)];

export const applyNow = (db: Sql, actor: Actor, kind: RuleKind, everywhere = false): Promise<RuleApplied> => APPLYING[kind](db, actor, everywhere);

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
    const gave = rule.gives(thread, now, 'requested');
    const next = gave && heldOnceTakenBack(thread, gave, rule.gives(thread, before, 'requested') ?? null, rule.kind);
    return next ? [{ id: thread.id, emailId: thread.emailId, was: thread, next }] : [];
  });
  const changed = new Set(await takeBackFromRule(db, back));
  const moved = back.filter(({ id }) => changed.has(id)).map(({ emailId }) => emailId);
  return { changed: moved.length, emails: moved };
};

const TAKING_BACK: Record<RuleKind, ReturnType<typeof takingBack>> = { sorting: takingBack(SORTING), welcome: takingBack(WELCOME) };

export const takeBack = (db: Sql, actor: Actor, kind: RuleKind, emails: number[], restore: () => Promise<void>): Promise<RuleApplied> => TAKING_BACK[kind](db, actor, emails, restore);

/** What the rules give the threads a batch of a mailbox starts, in their order. One statement per rule, for who began the threads of the batch. */
export async function startingOf(db: Sql, mailbox: number, emails: StartingEmail[], placed: Placed[]): Promise<Starting[]> {
  const rules = await Promise.all(AT_START.map((asked) => asked(db, mailbox, emails.map((email) => email.fromAddr))));
  return startingBy(emails, placed, mailbox, rules);
}

/**
 * What the lines on someone writing again give the threads emails joined at a fetch of a mailbox, saras having sent none of them
 * (decision 0126), given where those threads still stand as they were read: those changed. One statement reads the lines, for who
 * wrote; when none is on someone writing, nothing more is asked; else one reads the threads, and one moves those that change.
 */
export async function repliedTo(db: Sql, mailbox: number, emails: Joining[]): Promise<number[]> {
  if (!emails.length) return [];
  const lines = await SORTING.holdingFor(db, mailbox, emails.map((email) => email.fromAddr));
  if (![...lines.values()].flat().some((line) => line.on === 'write')) return [];
  const moved = givenOnWrite(mailbox, emails, await heldOf(db, mailbox, [...new Set(emails.map((email) => email.thread))]), lines);
  return moved.length ? bringBack(db, moved) : [];
}

/** What a fetch asks of the rules: what the threads a batch starts are given, what brings back those it joins, and what begins the forwards they ask. */
export const atFetch: RulesAtFetch = { starting: startingOf, replied: repliedTo, forwarded: beginForwards };
