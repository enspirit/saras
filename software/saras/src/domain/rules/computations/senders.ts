// Pure: the senders, a rule of the organisation (decision 0071). Whether a pattern is one, whether an address meets it, which of
// the lines that an address meets speaks, and who may write a line.
import { kindOfPattern } from '../../../../shared/rule.ts';
import type { Gives, PatternKind } from '../../../../shared/rule.ts';
import { isStep } from '../../../../shared/workflow.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';
import type { Actor } from '../../world.ts';

/** A line as the decision reads it: its pattern, the mailbox it holds for (none: every mailbox), and what it gives. */
export interface Line {
  id: number;
  pattern: string;
  mailbox: number | null;
  gives: Gives;
}

/** A pattern as it is kept: without regard to case, nor to the spaces around it. */
export const patternKept = (pattern: string): string => pattern.trim().toLowerCase();

/** A pattern says who: something before or after an `@`, and no space. */
export const mayBePattern = (pattern: string): Verdict<string> => {
  const kept = patternKept(pattern);
  return /^[^\s@]*@[^\s@]+$/.test(kept) && kept.length <= 200 ? accept(kept) : refuse('invalid', 'rules.invalidPattern');
};

/** What a line gives is a step of the workflow, and not the one a thread starts in. */
export const mayGive = ({ status }: { status?: unknown }): Verdict<Gives> => (isStep(status) && status !== 'sort' ? accept({ status }) : refuse('invalid', 'rules.invalidGives'));

const escaped = (text: string): string => text.replace(/[.+?^${}()|[\]\\]/g, '\\$&');

/** Whether an address meets a pattern: the address itself, any address at the domain, or what the glob says, `*` being anything. */
export function meets(pattern: string, address: string): boolean {
  const who = address.trim().toLowerCase();
  const kind = kindOfPattern(pattern);
  if (kind === 'address') return who === pattern;
  if (kind === 'domain') return who.length > pattern.length && who.endsWith(pattern);
  return new RegExp(`^${pattern.split('*').map(escaped).join('.*')}$`).test(who);
}

const PRECISION: Record<PatternKind, number> = { address: 2, domain: 1, glob: 0 };

/** How a line ranks among those an address meets: by what its pattern is, then for the mailbox before for all, then the longer glob, then the older line. */
const rank = (line: Line): number[] => [PRECISION[kindOfPattern(line.pattern)], line.mailbox === null ? 0 : 1, line.pattern.length, -line.id];

/** Which of two ranks comes first: the higher at the first place they differ. */
const before = (a: number[], b: number[]): number => {
  const place = a.findIndex((n, i) => n !== b[i]);
  return place === -1 ? 0 : b[place]! - a[place]!;
};

/** Of the lines that hold for a mailbox, the one that speaks of a sender: the most precise of those its address meets. None, when none does. */
export function lineSpeaking(lines: Line[], mailbox: number, address: string): Line | undefined {
  const met = lines.filter((line) => (line.mailbox === null || line.mailbox === mailbox) && meets(line.pattern, address));
  return met.sort((a, b) => before(rank(a), rank(b)))[0];
}

/** Derived notion "manages a line": an administrator, any they see; a member, those of a mailbox, which they see when they may use it. */
export const managesLine = ({ membership }: Actor, line: { mailbox: number | null }): boolean => membership.role === 'admin' || line.mailbox !== null;

/** ReqPre of SortSender and ForgetSender: a line for every mailbox is an administrator's. */
export const mayManageLine = (actor: Actor, line: { mailbox: number | null }): Verdict<true> => (managesLine(actor, line) ? accept(true) : refuse('forbidden', 'rules.everyMailboxByAdministrators'));
