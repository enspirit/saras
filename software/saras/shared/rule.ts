// The rules of an organisation: what gives a thread its values when something happens to it, without a member (decision 0071).
// The first, and the only one yet, is the senders: a table of lines, each a pattern of an address and what a thread it starts is given.
import type { StepKey } from './workflow.ts';

/** The rules there are, by their kind. A thread says which one put it where it stands. */
export const RULE_KINDS = ['senders'] as const;
export type RuleKind = (typeof RULE_KINDS)[number];

/** What a line gives the threads its sender starts: where they stand. Any step but the source of the workflow, where a thread nobody spoke of stands (`givenByRule`, workflow.ts). */
export interface Gives {
  status: StepKey;
}

/** What a member gives to say what a sender's mail is given: a line is added, or the one of this pattern and mailbox is replaced. */
export interface SenderGiven {
  /** An address (`ann@client.example`), a domain (`@client.example`) or a glob (`*@*.client.example`): it holds an `@`, 200 characters at most. Kept in lower case. */
  pattern: string;
  /** The mailbox the line holds for; every mailbox of the organisation, when none is named. */
  mailbox?: number;
  gives: Gives;
}

/** A line of the senders as a member sees it. */
export interface SenderLine {
  id: number;
  pattern: string;
  mailbox: number | null;
  gives: Gives;
  /** Whether this member may replace it or take it away. */
  canManage: boolean;
}

/** What a pattern is: the more precise speaks before the less (an address, then a domain, then a glob). */
export type PatternKind = 'address' | 'domain' | 'glob';

export const kindOfPattern = (pattern: string): PatternKind => (pattern.includes('*') ? 'glob' : pattern.startsWith('@') ? 'domain' : 'address');

/** The pattern of everyone at the domain of an address; nothing, of what is no address. */
export const domainPattern = (address: string): string | undefined => {
  const at = address.lastIndexOf('@');
  return at > 0 && at < address.length - 1 ? address.slice(at).toLowerCase() : undefined;
};

/** Whether a sender is the one an address or a domain names: what the interface offers of a sender; a glob is the server's to read. */
export const namesSender = (pattern: string, address: string): boolean => {
  const sender = address.trim().toLowerCase();
  return pattern === sender || (kindOfPattern(pattern) === 'domain' && domainPattern(sender) === pattern);
};
