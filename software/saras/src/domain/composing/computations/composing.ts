// Pure decisions about a new email, one that answers none (decision 0072): whether it may be kept
// as a draft, whether it may be sent, who decides of it while it is leaving and what becomes of it
// when its time is up. No state is read or written here; every function is a table of inputs and outputs.
import { STATUS } from '../../../../shared/attribute.ts';
import type { Attribute, ValueOfEmail } from '../../../../shared/attribute.ts';
import { isBlankHtml } from '../../../tooling/html.ts';
import type { MessageCode } from '../../../tooling/messages.ts';
import { isEmailAddress } from '../../../tooling/text.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';

/** What is written of a new email, as far as these decisions read it. */
export interface Composed {
  subject: string;
  html: string;
  to: string[];
  cc: string[];
  bcc: string[];
}

/** Whether nothing at all is written: no subject, no text, nobody. */
const isEmpty = ({ subject, html, to, cc, bcc }: Composed): boolean => !subject.trim() && isBlankHtml(html) && ![...to, ...cc, ...bcc].length;

/** Whether a new email may be kept as a draft (SaveNewEmailAsDraft), as it stands while it is written: each clause in the order it is checked. */
export function mayKeepAsDraft(composed: Composed, leaving: boolean, files = false): Verdict<true> {
  // ReqPre: something is written of it: an email of which nothing is written is no draft, unless a file waits to be sent with it (decision 0073).
  if (isEmpty(composed) && !files) return refuse('invalid', 'newEmail.empty');
  // ReqPre: the member has no new email leaving: they write one at a time.
  return leaving ? refuse('conflict', 'newEmail.leaving') : accept(true);
}

/** Whether a new email may be sent (SendNewEmail): each clause in the order it is checked. */
export function maySend({ subject, html, to, cc, bcc }: Composed, leaving: boolean): Verdict<true> {
  // ReqPre: it has a subject: its thread is known by it.
  if (!subject.trim()) return refuse('invalid', 'newEmail.noSubject');
  // ReqPre: it says something.
  if (isBlankHtml(html)) return refuse('invalid', 'newEmail.empty');
  // ReqPre: it goes to someone, and a copy, blind or not, is not that.
  if (!to.length) return refuse('invalid', 'reply.noRecipient');
  // ReqPre: every recipient is an address.
  const bad = [...to, ...cc, ...bcc].find((address) => !isEmailAddress(address));
  if (bad) return refuse('invalid', 'reply.invalidAddress', { address: bad });
  // ReqPre: the member has no new email leaving.
  return leaving ? refuse('conflict', 'newEmail.leaving') : accept(true);
}

/** What is known of a new email as to who decides of it: whether it is leaving, and whether the mailbox was asked already. */
export interface Standing {
  leaving: boolean;
  handed: boolean;
}

/** Whether its writer may take it back (UndoSendNewEmail) or have it leave now (SendNewEmailNow): each clause in the order it is checked. */
export function mayDecideOf(standing: Standing | undefined): Verdict<true> {
  // DomPre: the member has a new email, and it is leaving.
  if (!standing?.leaving) return refuse('conflict', 'newEmail.notLeaving');
  // ReqPre: the mailbox is not being asked to send it: one that is being delivered has left.
  return standing.handed ? refuse('conflict', 'newEmail.left') : accept(true);
}

/** What is done with a new email whose time is up: handed to the mailbox, or a draft again, and then why it did not leave. */
export type Fate = { hand: true } | { hand: false; notSent: MessageCode };

/** One marked as handed was given to the mailbox by a server that stopped before recording it: it is never handed again. */
export const fateOf = (handed: boolean): Fate => (handed ? { hand: false, notSent: 'newEmail.mayHaveLeft' } : { hand: true });

/**
 * The values the thread of a new email begins with, of what was given: for each attribute of the organisation it names, but where it
 * stands, a value that attribute has. What names no attribute, or no value of one, is left out, and nothing is refused for it: a board
 * may say a value that was taken away since.
 */
export function valuesToBeginWith(given: unknown, attributes: Attribute[]): Record<string, ValueOfEmail> {
  const said = given && typeof given === 'object' ? (given as Record<string, unknown>) : {};
  const kept: Record<string, ValueOfEmail> = {};
  for (const { key, values } of attributes) {
    const value = String((said[key] as { value?: unknown } | undefined)?.value ?? '');
    if (key !== STATUS && values.some((one) => one.key === value)) kept[key] = { value };
  }
  return kept;
}
