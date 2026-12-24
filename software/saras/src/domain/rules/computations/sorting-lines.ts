// Pure: the sorting lines, a rule of the organisation (decisions 0071, 0088): whether a pattern is one, and a subject; whether a thread
// meets a line, by who began it, the words of its subject (0089), whether it is a newsletter (0090), a machine sent it (0134) or a person wrote it (0136), who it was sent to (0159); which
// of those it meets speaks; who may write one. A line answers a conversation that starts or rests in a step it names (0099, 0126); or it is a case of an effect in the mailbox (0100).
import { domainOf, kindOfPattern } from '../../../../shared/rule.ts';
import { subjectMeets, wordsKept } from '../../../../shared/subject.ts';
import { STATUS } from '../../../../shared/attribute.ts';
import type { Attribute } from '../../../../shared/attribute.ts';
import type { Gives, Having, LineEvent, MailboxEffect, StepNamed } from '../../../../shared/rule.ts';
import { STEP_KINDS, givenByRule, isStep, stepOf } from '../../../../shared/workflow.ts';
import type { StepKey } from '../../../../shared/workflow.ts';
import { accept, refuse } from '../../refusal.ts';
import { globSays } from './glob.ts';
import type { Verdict } from '../../refusal.ts';
import type { Actor } from '../../world.ts';
import { mayStand } from './mailbox-lines.ts';
import { bySpeaking } from './precedence.ts';
import { mayStay } from './stay-lines.ts';
import { mayWrite } from './written-again.ts';

/**
 * A line as the decision reads it: who wrote and words of the subject (none: any), whether it speaks of newsletters only, what it
 * answers and, of a rest or a case, the steps the thread stands in; the mailbox it holds for (none: every mailbox), and what it gives.
 */
export interface Line {
  id: number;
  pattern: string | null;
  subject: string | null;
  /** Who the email was sent to, one of them at least, as a pattern says it (decision 0159); none, or not said: whoever it was sent to. */
  sentTo?: string | null;
  newsletter: boolean;
  /** Whether it speaks only of what a machine sent (decision 0134); or only of what a person wrote, which is neither that nor a newsletter (decision 0136). */
  machine: boolean;
  person: boolean;
  /** Of a conversation that starts, whether it speaks only of an email that carries a file, and the address it forwards it to, as who wrote it, from when (forwarding.ts). */
  files?: boolean;
  forwardTo?: string | null;
  writtenAt?: Date;
  authorId?: number | null;
  on: LineEvent;
  standingIn: StepNamed[] | null;
  /** Of a line on a stay and of a case, for how many days; of a case, or for how many hours instead; and its effect in the mailbox. */
  afterDays: number | null;
  afterHours: number | null;
  effect: MailboxEffect | null;
  having: Having | null;
  mailbox: number | null;
  gives: Gives;
}

/** A pattern as it is kept: without regard to case, nor to the spaces around it. */
export const patternKept = (pattern: string): string => pattern.trim().toLowerCase();

/**
 * A pattern says who, at one domain: something or nothing before an `@`, no space, and after it a domain written as it is, without
 * a star. So no line speaks of every sender, and the lines an address may meet are those of its domain (decision 0071).
 */
export const mayBePattern = (pattern: string, problem: 'rules.invalidPattern' | 'rules.invalidSentTo' = 'rules.invalidPattern'): Verdict<string> => {
  const kept = patternKept(pattern);
  return /^[^\s@]*@[^\s@*]+$/.test(kept) && kept.length <= 200 ? accept(kept) : refuse('invalid', problem);
};

/** A subject as it is kept: its words, one of several, each with its prefixes dropped (decision 0135). Something, of 200 characters at most. */
export const mayBeSubject = (subject: string): Verdict<string> => {
  const kept = wordsKept(subject);
  return kept !== '' && kept.length <= 200 ? accept(kept) : refuse('invalid', 'rules.invalidSubject');
};

/** Whether a name is one of a step, by its key, or of a kind of step. */
export const namesSteps = (name: unknown): name is StepNamed => isStep(name) || STEP_KINDS.includes(name as never);

/** What a line answers, and where; of a case, its effect. */
export type Answered = Pick<Line, 'on' | 'standingIn' | 'afterDays' | 'afterHours' | 'effect'>;
const NOT_A_CASE = { afterDays: null, afterHours: null, effect: null };
/** What a member says a line answers, and where. */
type Said = { on?: unknown; standingIn?: unknown; effect?: unknown; afterDays?: unknown; afterHours?: unknown };

/** What a line answers, and where: a conversation that starts, when nothing is said, which names no step; someone writing again, a rest, or a case (decision 0126). */
export function mayAnswer(given: Said): Verdict<Answered> {
  if (given.on === 'in') return mayStand(given);
  if (given.effect !== undefined) return refuse('invalid', 'rules.invalidEffect');
  if (given.on === 'stay') return mayStay(given);
  if (given.on === 'write') return mayWrite(given);
  if (given.afterDays !== undefined || given.afterHours !== undefined) return refuse('invalid', given.afterHours === undefined ? 'rules.invalidDays' : 'rules.invalidHours');
  if ((given.on ?? 'start') !== 'start') return refuse('invalid', 'rules.invalidEvent');
  return given.standingIn === undefined ? accept({ ...NOT_A_CASE, on: 'start', standingIn: null }) : refuse('invalid', 'rules.invalidSteps');
}

/**
 * What a line speaks of: who wrote, words of the subject, who it was sent to, newsletters, or several of these, each kept as it is; and what it answers.
 * Something, at least, of a conversation that starts (decisions 0089, 0090); the other lines may speak of every conversation.
 */
export function mayBeConditions(given: Said & { pattern?: unknown; subject?: unknown; sentTo?: unknown; newsletter?: unknown; machine?: unknown; person?: unknown; files?: unknown }): Verdict<Conditions> {
  const [pattern, subject, sentTo] = [given.pattern, given.subject, given.sentTo].map((said) => (typeof said === 'string' ? said : undefined));
  const [newsletter, machine, person, files] = [given.newsletter === true, given.machine === true, given.person === true, given.files === true];
  const answers = mayAnswer(given);
  if (!answers.ok) return answers;
  if (person && (newsletter || machine)) return refuse('invalid', 'rules.personOrNot');
  if (answers.value.on === 'start' && pattern === undefined && subject === undefined && sentTo === undefined && !newsletter && !machine && !person && !files) return refuse('invalid', 'rules.speaksOfNothing');
  const who = pattern === undefined ? accept(null) : mayBePattern(pattern);
  const words = subject === undefined ? accept(null) : mayBeSubject(subject);
  const to = sentTo === undefined ? accept(null) : mayBePattern(sentTo, 'rules.invalidSentTo');
  if (!who.ok) return who;
  if (!to.ok) return to;
  return words.ok ? accept({ pattern: who.value, subject: words.value, newsletter, machine, person, ...(to.value === null ? {} : { sentTo: to.value }), ...(files && answers.value.on === 'start' ? { files } : {}), ...answers.value }) : words;
}

/** What a line speaks of, as it is kept. */
export type Conditions = Pick<Line, 'pattern' | 'subject' | 'sentTo' | 'newsletter' | 'machine' | 'person' | 'files'> & Answered;

/** What a line reads of an email: who wrote it, its subject, whether it is a newsletter, and the step its thread stands in. Of a thread that starts, its first email. */
export interface Facts {
  fromAddr: string;
  subject: string;
  /** The addresses it was sent to, in To and in Cc; not said, none. */
  recipients?: string[];
  newsletter: boolean;
  /** Whether a machine sent it; not said, it did not. */
  machine?: boolean;
  /** Whether it carries a file; not said, it does not. */
  files?: boolean;
  status: StepKey;
}

/**
 * Whether a value is one a line may give for an attribute: a value of one of the organisation's own, or a step; of a line on a thread
 * that starts, a step but the source, where it starts already; of the others, any.
 */
const fits = (attributes: Attribute[], on: LineEvent) => ([key, value]: [string, unknown]): boolean =>
  key === STATUS ? (on === 'start' ? givenByRule(value) : isStep(value)) : attributes.some((attribute) => attribute.key === key && attribute.values.some((known) => known.key === value));

/** What a line gives, by the key of each attribute: something, and only what `fits` says. */
export function mayGive(given: unknown, attributes: Attribute[], on: LineEvent = 'start'): Verdict<Gives> {
  const entries = given !== null && typeof given === 'object' ? Object.entries(given).filter(([, value]) => value !== null && value !== undefined && value !== '') : [];
  if (!entries.length) return refuse('invalid', 'rules.givesNothing');
  return entries.every(fits(attributes, on)) ? accept(Object.fromEntries(entries) as Gives) : refuse('invalid', 'rules.invalidGives');
}

/** Whether an address meets a pattern: the address itself, any address at the domain, or one at the domain whose name is what the glob says. */
export function meets(pattern: string, address: string): boolean {
  const who = address.trim().toLowerCase();
  const kind = kindOfPattern(pattern);
  if (kind === 'address') return who === pattern;
  if (kind === 'domain') return who.length > pattern.length && who.endsWith(pattern);
  return domainOf(who) === domainOf(pattern) && globSays(pattern, who);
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

/** Whether a step is one a line names: by its key, or by its kind. */
export const standsIn = (named: StepNamed[], status: StepKey): boolean => named.some((name) => name === status || name === stepOf(status).kind);

/** Whether one of those an email was sent to is who a line says it was sent to; any email, of a line that says none. */
const sentToMeets = (sentTo: string | null | undefined, recipients: string[]): boolean => !sentTo || recipients.some((address) => meets(sentTo, address));

/**
 * Whether an email meets a line: on one of these events, in its mailbox, written by who it speaks of, with a subject that holds its
 * words, sent to who it says, a newsletter if it speaks of those, sent by a machine if it speaks of that, by a person (neither) if of that, of a thread in a step it names if it names some; a condition it does not name holds.
 */
export const metBy = (mailbox: number, { fromAddr, subject, recipients = [], newsletter, machine = false, files = false, status }: Facts, on: readonly LineEvent[]) => (line: Line): boolean =>
  on.includes(line.on) && (line.mailbox === null || line.mailbox === mailbox) && (line.pattern === null || meets(line.pattern, fromAddr))
  && (line.subject === null || subjectMeets(line.subject, subject)) && sentToMeets(line.sentTo, recipients) && (!line.newsletter || newsletter) && (!line.machine || machine) && (!line.person || (!newsletter && !machine)) && (!line.files || files) && (line.standingIn === null || standsIn(line.standingIn, status));

/** Of the lines that hold for a mailbox, the one that speaks of an email: the most precise of those of its writer's domain, and of anyone, it meets. None, when none does. */
export function lineSpeaking(lines: LinesByDomain, mailbox: number, facts: Facts, on: readonly LineEvent[] = ['start']): Line | undefined {
  const domain = domainOf(facts.fromAddr) ?? ANYONE;
  const candidates = [...(lines.get(domain) ?? []), ...(domain === ANYONE ? [] : (lines.get(ANYONE) ?? []))];
  return candidates.filter(metBy(mailbox, facts, on)).sort(bySpeaking)[0];
}

/** Derived notion "manages a line": an administrator, any they see; a member, those of a mailbox, which they see when they may use it. */
export const managesLine = ({ membership }: Actor, line: { mailbox: number | null }): boolean => membership.role === 'admin' || line.mailbox !== null;

/** ReqPre of WriteSortingLine and ForgetSortingLine: a line for every mailbox is an administrator's. */
export const mayManageLine = (actor: Actor, line: { mailbox: number | null }): Verdict<true> => (managesLine(actor, line) ? accept(true) : refuse('forbidden', 'rules.everyMailboxByAdministrators'));
