// Pure: the sorting lines, a rule of the organisation (decisions 0071, 0088), whose one condition yet is who began a thread. Whether a pattern is one, whether an address meets it, which of
// the lines that an address meets speaks, and who may write a line.
import { domainOf, kindOfPattern } from '../../../../shared/rule.ts';
import { STATUS } from '../../../../shared/attribute.ts';
import type { Attribute } from '../../../../shared/attribute.ts';
import type { Gives, PatternKind } from '../../../../shared/rule.ts';
import { givenByRule } from '../../../../shared/workflow.ts';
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

/**
 * A pattern says who, at one domain: something or nothing before an `@`, no space, and after it a domain written as it is, without
 * a star. So no line speaks of every sender, and the lines an address may meet are those of its domain (decision 0071).
 */
export const mayBePattern = (pattern: string): Verdict<string> => {
  const kept = patternKept(pattern);
  return /^[^\s@]*@[^\s@*]+$/.test(kept) && kept.length <= 200 ? accept(kept) : refuse('invalid', 'rules.invalidPattern');
};

/** Whether a value is one a line may give for an attribute: a step but the source, where a thread starts, or a value of one of the organisation's own. */
const fits = (attributes: Attribute[]) => ([key, value]: [string, unknown]): boolean =>
  key === STATUS ? givenByRule(value) : attributes.some((attribute) => attribute.key === key && attribute.values.some((known) => known.key === value));

/** What a line gives, by the key of each attribute: something, and only what `fits` says. */
export function mayGive(given: unknown, attributes: Attribute[]): Verdict<Gives> {
  const entries = given !== null && typeof given === 'object' ? Object.entries(given).filter(([, value]) => value !== null && value !== undefined && value !== '') : [];
  if (!entries.length) return refuse('invalid', 'rules.givesNothing');
  return entries.every(fits(attributes)) ? accept(Object.fromEntries(entries) as Gives) : refuse('invalid', 'rules.invalidGives');
}

/** Whether a text is what a glob says, `*` being anything: its parts are looked for in order, the first at the start and the last at the end.
 *  No expression is built of it: one made of many stars goes back on itself, and a pattern is a member's to write. */
function said(glob: string, text: string): boolean {
  const parts = glob.split('*');
  const first = parts.shift()!;
  const last = parts.pop();
  if (last === undefined) return text === first;
  if (text.length < first.length + last.length || !text.startsWith(first) || !text.endsWith(last)) return false;
  const end = text.length - last.length;
  let at = first.length;
  for (const part of parts) {
    const found = text.indexOf(part, at);
    if (found === -1 || found + part.length > end) return false;
    at = found + part.length;
  }
  return true;
}

/** Whether an address meets a pattern: the address itself, any address at the domain, or one at the domain whose name is what the glob says. */
export function meets(pattern: string, address: string): boolean {
  const who = address.trim().toLowerCase();
  const kind = kindOfPattern(pattern);
  if (kind === 'address') return who === pattern;
  if (kind === 'domain') return who.length > pattern.length && who.endsWith(pattern);
  return domainOf(who) === domainOf(pattern) && said(pattern, who);
}

/** The lines by the domain each names: those an address may meet are found at once, however many the organisation keeps. */
export type LinesByDomain = Map<string, Line[]>;

export function byDomain(lines: Line[]): LinesByDomain {
  const found: LinesByDomain = new Map();
  for (const line of lines) found.set(domainOf(line.pattern) ?? '', [...(found.get(domainOf(line.pattern) ?? '') ?? []), line]);
  return found;
}

const PRECISION: Record<PatternKind, number> = { address: 2, domain: 1, glob: 0 };

/** How a line ranks among those an address meets: by what its pattern is, then for the mailbox before for all, then the longer glob, then the older line. */
const rank = (line: Line): number[] => [PRECISION[kindOfPattern(line.pattern)], line.mailbox === null ? 0 : 1, line.pattern.length, -line.id];

/** Which of two ranks comes first: the higher at the first place they differ. */
const before = (a: number[], b: number[]): number => {
  const place = a.findIndex((n, i) => n !== b[i]);
  return place === -1 ? 0 : b[place]! - a[place]!;
};

/** Of the lines that hold for a mailbox, the one that speaks of a sender: the most precise of those of its domain its address meets. None, when none does. */
export function lineSpeaking(lines: LinesByDomain, mailbox: number, address: string): Line | undefined {
  const met = (lines.get(domainOf(address) ?? '') ?? []).filter((line) => (line.mailbox === null || line.mailbox === mailbox) && meets(line.pattern, address));
  return met.sort((a, b) => before(rank(a), rank(b)))[0];
}

/** Derived notion "manages a line": an administrator, any they see; a member, those of a mailbox, which they see when they may use it. */
export const managesLine = ({ membership }: Actor, line: { mailbox: number | null }): boolean => membership.role === 'admin' || line.mailbox !== null;

/** ReqPre of WriteSortingLine and ForgetSortingLine: a line for every mailbox is an administrator's. */
export const mayManageLine = (actor: Actor, line: { mailbox: number | null }): Verdict<true> => (managesLine(actor, line) ? accept(true) : refuse('forbidden', 'rules.everyMailboxByAdministrators'));
