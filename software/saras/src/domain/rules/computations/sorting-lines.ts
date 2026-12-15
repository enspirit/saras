// Pure: the sorting lines, a rule of the organisation (decisions 0071, 0088): whether a pattern is one, and a subject; whether a thread
// meets a line, by who began it, the words of its subject (decision 0089) and whether it is a newsletter (decision 0090); which of the
// lines it meets speaks; who may write one.
import { domainOf, kindOfPattern, subjectMeets, subjectWithoutPrefixes } from '../../../../shared/rule.ts';
import { STATUS } from '../../../../shared/attribute.ts';
import type { Attribute } from '../../../../shared/attribute.ts';
import type { Gives, PatternKind } from '../../../../shared/rule.ts';
import { givenByRule } from '../../../../shared/workflow.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';
import type { Actor } from '../../world.ts';

/** A line as the decision reads it: who began the thread and words of its subject (none: any), whether it speaks of newsletters only, the mailbox it holds for (none: every mailbox), and what it gives. */
export interface Line {
  id: number;
  pattern: string | null;
  subject: string | null;
  newsletter: boolean;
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

/** A subject as it is kept: its prefixes dropped, its spaces as one, in lower case. Something, of 200 characters at most. */
export const mayBeSubject = (subject: string): Verdict<string> => {
  const kept = subjectWithoutPrefixes(subject).toLowerCase();
  return kept !== '' && kept.length <= 200 ? accept(kept) : refuse('invalid', 'rules.invalidSubject');
};

/** What a line speaks of: who began a thread, words of its subject, newsletters, or several of these, each kept as it is; something, at least (decisions 0089, 0090). */
export function mayBeConditions(given: { pattern?: unknown; subject?: unknown; newsletter?: unknown }): Verdict<Conditions> {
  const [pattern, subject] = [given.pattern, given.subject].map((said) => (typeof said === 'string' ? said : undefined));
  const newsletter = given.newsletter === true;
  if (pattern === undefined && subject === undefined && !newsletter) return refuse('invalid', 'rules.speaksOfNothing');
  const who = pattern === undefined ? accept(null) : mayBePattern(pattern);
  const words = subject === undefined ? accept(null) : mayBeSubject(subject);
  if (!who.ok) return who;
  return words.ok ? accept({ pattern: who.value, subject: words.value, newsletter }) : words;
}

/** What a line speaks of, as it is kept. */
export type Conditions = Pick<Line, 'pattern' | 'subject' | 'newsletter'>;

/** What a line reads of a thread: who began it, the subject of its first email, and whether that email is a newsletter. */
export interface Facts {
  fromAddr: string;
  subject: string;
  newsletter: boolean;
}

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

/** The domain a line is found by: the one its pattern names; none (`ANYONE`), for a line that speaks of anyone. */
export const ANYONE = '';
const domainOfLine = (line: Line): string => (line.pattern === null ? ANYONE : (domainOf(line.pattern) ?? ANYONE));

export function byDomain(lines: Line[]): LinesByDomain {
  const found: LinesByDomain = new Map();
  for (const line of lines) found.set(domainOfLine(line), [...(found.get(domainOfLine(line)) ?? []), line]);
  return found;
}

const PRECISION: Record<PatternKind, number> = { address: 3, domain: 2, glob: 1 };

/**
 * How a line ranks among those a thread meets: by who it speaks of (an address, a domain, a glob, anyone), then with words of the
 * subject before without, then of newsletters before of any email, then for the mailbox before for all, then the longer glob, then
 * the longer words, then the older line.
 */
const rank = (line: Line): number[] => [
  line.pattern === null ? 0 : PRECISION[kindOfPattern(line.pattern)], line.subject === null ? 0 : 1, line.newsletter ? 1 : 0, line.mailbox === null ? 0 : 1,
  line.pattern?.length ?? 0, line.subject?.length ?? 0, -line.id,
];

/** Which of two ranks comes first: the higher at the first place they differ. */
const before = (a: number[], b: number[]): number => {
  const place = a.findIndex((n, i) => n !== b[i]);
  return place === -1 ? 0 : b[place]! - a[place]!;
};

/** Whether a thread meets a line: in its mailbox, begun by who it speaks of, with a subject that holds its words, a newsletter if it speaks of those; a condition it does not name holds. */
const metBy = (mailbox: number, { fromAddr, subject, newsletter }: Facts) => (line: Line): boolean =>
  (line.mailbox === null || line.mailbox === mailbox) && (line.pattern === null || meets(line.pattern, fromAddr))
  && (line.subject === null || subjectMeets(line.subject, subject)) && (!line.newsletter || newsletter);

/** Of the lines that hold for a mailbox, the one that speaks of a thread: the most precise of those of its sender's domain, and of anyone, it meets. None, when none does. */
export function lineSpeaking(lines: LinesByDomain, mailbox: number, facts: Facts): Line | undefined {
  const domain = domainOf(facts.fromAddr) ?? ANYONE;
  const candidates = [...(lines.get(domain) ?? []), ...(domain === ANYONE ? [] : (lines.get(ANYONE) ?? []))];
  return candidates.filter(metBy(mailbox, facts)).sort((a, b) => before(rank(a), rank(b)))[0];
}

/** Derived notion "manages a line": an administrator, any they see; a member, those of a mailbox, which they see when they may use it. */
export const managesLine = ({ membership }: Actor, line: { mailbox: number | null }): boolean => membership.role === 'admin' || line.mailbox !== null;

/** ReqPre of WriteSortingLine and ForgetSortingLine: a line for every mailbox is an administrator's. */
export const mayManageLine = (actor: Actor, line: { mailbox: number | null }): Verdict<true> => (managesLine(actor, line) ? accept(true) : refuse('forbidden', 'rules.everyMailboxByAdministrators'));
