// A conversation of the demo, as its files write it (./conversations.ts says which there are):
// who writes, when, what, and where a member put its thread.

/** Who writes or is written to. */
export interface Party {
  name: string;
  address: string;
}

/** The mailbox of the demo organisation: an email from it is one the mailbox sent. */
export const US: Party = { name: 'Brightwater Consulting', address: 'me@corp.example' };

/** The steps a member puts a thread in; a thread nobody sorted is in none of them. */
export type Standing = 'ours' | 'waiting' | 'closed' | 'dropped';

/** One email of a conversation. */
export interface Turn {
  from: Party;
  /** When it was written, in hours before the demo is set up. */
  hoursAgo: number;
  text: string;
  /** To whom, when it is not the obvious: from them it goes to us, from us to whoever wrote before, or to whom the conversation is with. */
  to?: Party[];
  cc?: Party[];
  /** Quotes the email before it under what it says, as a mail client does. */
  quotes?: boolean;
  /** The same email as its sender laid it out, for the ones that are more than text. */
  html?: string;
  /** The name of a PDF it carries. */
  pdf?: string;
  /** Headers besides the usual ones: those by which a newsletter or a machine says what it is. */
  headers?: Record<string, string>;
}

/** What a newsletter carries: how to unsubscribe, and the list it is sent to. */
export const NEWSLETTER = { 'List-Unsubscribe': '<mailto:unsubscribe@news.example>', 'List-Id': '<weekly.news.example>' };
/** What a machine says of an email it generated. */
export const GENERATED = { 'Auto-Submitted': 'auto-generated' };

/** A conversation: its emails in the order they were written, and where a member put its thread. */
export interface Conversation {
  subject: string;
  /** The step it stands in; when a member has not sorted it, none. */
  standing?: Standing;
  /** Written in French: what quotes an email says so in French. */
  french?: boolean;
  /** The topic a member gave it, and its priority: each by the place of the value among the values of its attribute, from 1. */
  topic?: number;
  priority?: number;
  emails: Turn[];
}

/** One email, in few words. */
export const said = (from: Party, hoursAgo: number, text: string, more: Partial<Turn> = {}): Turn => ({ from, hoursAgo, text, ...more });

/** Lines of an email as one text. */
export const lines = (...text: string[]): string => text.join('\n\n');
