// The rules of an organisation: what gives a thread its values when something happens to it, without a member (decision 0071).
// They answer three moments of a conversation (decision 0126): it starts; someone writes in it again, where it stands in a step the
// line names; it rests, quiet in a step for some days. Each time a line gives it a step and values, or, as it rests, a case of what
// becomes of the emails in their mailbox holds (decision 0100). A line is its conditions, who began a thread (a
// pattern of an address), words of its subject, whether it is a newsletter (decisions 0088 to 0090), and what it gives.
import type { StepKey, StepKind } from './workflow.ts';
import { STATUS } from './attribute.ts';

/**
 * What a line answers: a conversation that starts, at a fetch; one somebody writes in again, an email saras did not send joining it
 * where it stands in a step the line names (decision 0126); one that rests in a step it names for the days it says (decision
 * 0099), and it gives; or nothing that happens: `in` is a state, the thread stands in the steps it names, for some time if it says,
 * and the line is a case of an effect in the mailbox (decision 0100). A rest counts from when the conversation last had something:
 * an email, or a move (decision 0126).
 */
export const LINE_EVENTS = ['start', 'write', 'stay', 'in'] as const;
export type LineEvent = (typeof LINE_EVENTS)[number];

/**
 * What becomes of the emails of a thread in their mailbox, each said by its cases (decision 0100): archived, or deleted, which puts
 * them in the mailbox's bin and erases nothing. Deleted wins over archived. Whether they are read is no case's: a member reads them
 * (decision 0112).
 */
export const MAILBOX_EFFECTS = ['archive', 'delete'] as const;
export type MailboxEffect = (typeof MAILBOX_EFFECTS)[number];

/** Values a thread has, as a line asks them: for each attribute named, by its key, one of the values listed. */
export type Having = Record<string, string[]>;

/** Whether a line is a case of an effect in the mailbox; the others are sorting rules, which act in saras. */
export const inTheMailbox = ({ on }: { on?: LineEvent }): boolean => on === 'in';

/** The moments of a conversation a rule answers, each a part of the page of the rules (decision 0126). */
export const RULE_MOMENTS = ['starts', 'writes', 'rests'] as const;
export type RuleMoment = (typeof RULE_MOMENTS)[number];

/** How long a member is offered to take back what they just did, a move among it: what the interface shows Undo for, in seconds. */
export const UNDO_SECONDS = 8;

/** The days a line may say, at most. */
export const MOST_DAYS = 365;

/** The hours a case may say instead, at most: a week of them; beyond, days say it. */
export const MOST_HOURS = 168;

/** The units a case says its delay in. */
export const DELAY_UNITS = ['days', 'hours'] as const;
export type DelayUnit = (typeof DELAY_UNITS)[number];

/** A step a line names, by its key, or every step of a kind: `none` is Solved, `done` every step of that kind. */
export type StepNamed = StepKey | StepKind;

/**
 * The rules there are, by their kind. A thread says which one put it where it stands. `welcome` is no rule an organisation keeps: it
 * places the conversations found when it gets started, once, by who wrote last (decision 0142).
 */
export const RULE_KINDS = ['sorting', 'welcome'] as const;
export type RuleKind = (typeof RULE_KINDS)[number];

/**
 * What a line gives the threads its sender starts, by the key of each attribute (decision 0071): where they stand, any step but the
 * source of the workflow, where a thread nobody spoke of stands (`givenByRule`, workflow.ts); and a value of any other attribute of
 * the organisation, by its key. Something, at least: where they stand may be left as it is.
 */
export interface Gives {
  status?: StepKey;
  [key: string]: string | undefined;
}

/** The values a line gives besides where a thread stands, by the key of their attribute. */
export const valuesGiven = (gives: Gives): [string, string][] => Object.entries(gives).flatMap(([key, value]) => (key === STATUS || value === undefined ? [] : [[key, value]]));

/**
 * What a member gives to say what the threads a line speaks of are given: a line is added, or the one of these conditions and this
 * mailbox is replaced. It names who began the thread, words of its subject, or both (decision 0089).
 */
export interface SortingLineGiven {
  /**
   * Who began the thread: an address (`ann@client.example`), a domain (`@client.example`) or a glob of who writes at one
   * (`no-reply*@client.example`): one domain, written as it is, after the `@`; 200 characters at most. Kept in lower case. None: anyone.
   */
  pattern?: string;
  /** Words the subject of the thread holds, read without regard to case nor accents, after its Re: or Fwd:; 200 characters at most. None: any subject. */
  subject?: string;
  /** Who the email was sent to, in To or Cc: one of them, as `pattern` says who wrote (decision 0159). None: whoever it was sent to. */
  sentTo?: string;
  /** Whether it speaks of newsletters only (decision 0090). None, or false: of any email. */
  newsletter?: boolean;
  /** Whether it speaks only of what a machine sent (decision 0134). None, or false: of any email. */
  machine?: boolean;
  /** Whether it speaks only of what a person wrote: neither a newsletter nor sent by a machine (decision 0136). None, or false: of any email. */
  person?: boolean;
  /** Of a line on a conversation that starts, whether it speaks only of an email that carries a file (decision 0154). None, or false: of any email. */
  files?: boolean;
  /**
   * Of a line on a conversation that starts, an address the email that starts it is forwarded to, with its files, from the mailbox it
   * arrived in, when it arrived after the line was written (decision 0154). None: it forwards nothing.
   */
  forwardTo?: string;
  /** What it answers: a thread that starts, when none is said; a stay (decision 0099); or `in`, and it is a case of an effect in the mailbox (decision 0100). */
  on?: LineEvent;
  /** But of a line on a thread that starts, the steps the thread stands in, by key or by kind: one at least. */
  standingIn?: StepNamed[];
  /** Of a line on a stay, the days the thread has stood there: one at least. Of a case, the same, or none: as soon as it stands there. */
  afterDays?: number;
  /** Of a case, instead of days, the hours it stands there at least: one at least, a week at most. No other line says any. */
  afterHours?: number;
  /** Of a case, the effect it is a case of. It then gives nothing. */
  effect?: MailboxEffect;
  /** Of a line on a stay and of a case, the values the thread has: by the key of an attribute of the organisation, one of these values. None: whatever it has. */
  having?: Having;
  /** The mailbox the line holds for; every mailbox of the organisation, when none is named. */
  mailbox?: number;
  gives: Gives;
  /** Another line this one replaces, taken away once it is written: a line whose pattern or mailbox a member changes. */
  replacing?: number;
}

/** A sorting line as a member sees it. */
export interface SortingLine {
  id: number;
  pattern: string | null;
  subject: string | null;
  sentTo: string | null;
  newsletter: boolean;
  machine: boolean;
  person: boolean;
  /** Whether it speaks only of an email that carries a file (decision 0154). */
  files: boolean;
  /** The address it forwards the email that starts a conversation to; none, when it forwards nothing. */
  forwardTo: string | null;
  on: LineEvent;
  /** The steps the thread stands in; none, for a line on a thread that starts. */
  standingIn: StepNamed[] | null;
  /** The days a thread stands there before the line holds; none, for a line that says none. */
  afterDays: number | null;
  /** Of a case, the hours it stands there instead; none, for a line that says none or says days. */
  afterHours: number | null;
  /** The effect a case is a case of; none, for a sorting rule. */
  effect: MailboxEffect | null;
  /** The values a line asks the thread to have; none, when it asks none. */
  having: Having | null;
  mailbox: number | null;
  gives: Gives;
  /** The name of the member who wrote it, or replaced it last; none once they are gone. */
  by: string | null;
  /** Whether this member may replace it or take it away. */
  canManage: boolean;
}

/** What a pattern is: the more precise speaks before the less (an address, then a domain, then a glob). */
export type PatternKind = 'address' | 'domain' | 'glob';

export const kindOfPattern = (pattern: string): PatternKind => (pattern.includes('*') ? 'glob' : pattern.startsWith('@') ? 'domain' : 'address');

/** The domain of an address or of a pattern: what follows its `@`, in lower case; nothing, of what holds none. */
export const domainOf = (address: string): string | undefined => {
  const at = address.lastIndexOf('@');
  return at >= 0 && at < address.length - 1 ? address.slice(at + 1).trim().toLowerCase() : undefined;
};

/** The headers that say an email is a newsletter, or of a mailing list, as a fetch keeps them (decision 0043). */
export interface ListHeaders {
  listUnsubscribe?: string;
  listId?: string;
}

/** Whether an email is a newsletter: it says how to unsubscribe, or names the list it is sent to (decision 0090). */
export const isNewsletter = (headers: ListHeaders): boolean => Boolean(headers.listUnsubscribe || headers.listId);

/** The pattern of everyone at the domain of an address; nothing, of what is no address. */
export const domainPattern = (address: string): string | undefined => (address.lastIndexOf('@') > 0 && domainOf(address) ? `@${domainOf(address)}` : undefined);

/** What applying a rule now did: how many threads it moved, and the first email of each, by which a member may move them back. */
export interface RuleApplied {
  changed: number;
  emails: number[];
}

/** What writing a sorting line did: the line kept, what a line of these conditions and mailbox gave before (nothing, when it had no line), and what the rule then moved. */
export interface SortingLineWritten extends RuleApplied {
  line: SortingLine;
  was: Gives | null;
}

/** What a member gives to take back the sorting line they wrote: what the line gives now, what it gave before, and the threads the rule then moved, by their first email. */
export interface SortingLineTakenBack {
  gives: Gives;
  was: Gives | null;
  emails: number[];
}

/**
 * Whether the lines give a value of an attribute, by their keys, only to what nobody wrote by hand: one of them gives it at least,
 * and each that does speaks of newsletters or of what a machine sent (decisions 0090, 0134). A member may still give it by hand.
 */
export const givenToMachinesOnly = (lines: Pick<SortingLine, 'gives' | 'newsletter' | 'machine'>[], key: string, value: string): boolean => {
  const giving = lines.filter(({ gives }) => gives[key] === value);
  return giving.length > 0 && giving.every(({ newsletter, machine }) => newsletter || machine);
};
