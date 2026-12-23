// The mailbox a conversation is in, as its card says it (decision 0150): said where it tells conversations apart, which is when the
// member sees several mailboxes, shared or their own; by the name before its domain, or by its whole address when another has that name.

import type { Mailbox } from '../../shared/mailbox.ts';
import { shortAmong } from './short-name.ts';

export interface MailboxOnCard {
  label: string;
  /** Its whole address, said where the pointer rests. */
  title: string;
  /** Whether every member uses it, which its glyph says. */
  shared: boolean;
}

/** What a card says of its mailbox among those the member sees: nothing when there is one, which every card would say alike. */
export function mailboxOnCard(thread: { mailbox: string; shared: boolean }, mailboxes: Pick<Mailbox, 'email'>[]): MailboxOnCard | undefined {
  if (mailboxes.length < 2) return undefined;
  return { label: shortAmong(thread.mailbox, mailboxes.map((m) => m.email)), title: thread.mailbox, shared: thread.shared };
}
