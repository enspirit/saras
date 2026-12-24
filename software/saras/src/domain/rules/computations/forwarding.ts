// Pure: what a sorting line on a conversation that starts may say besides who wrote, the subject and what kind of email it is
// (decision 0154): that it speaks only of an email that carries a file, and an address it forwards that email to. Neither is said of
// a line on any other moment: a forward happens once, as the conversation starts, and the files of an email are known as it arrives.
import type { LineEvent } from '../../../../shared/rule.ts';
import type { Forward } from '../../emails/computations/threads.ts';
import { isEmailAddress } from '../../../tooling/text.ts';
import { addressGiven } from '../../given.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';

/** What a line says of files, and the address it forwards to: none, when it forwards nothing. */
export interface Forwarding {
  files: boolean;
  forwardTo: string | null;
}

/** Whether a line may say this of files and of a forward: only on a conversation that starts, and to an address. */
export function mayForward(given: { files?: unknown; forwardTo?: unknown }, on: LineEvent): Verdict<Forwarding> {
  const files = given.files === true;
  const forwardTo = addressGiven(given.forwardTo) || null;
  if ((files || forwardTo !== null) && on !== 'start') return refuse('invalid', 'rules.forwardAtStartOnly');
  if (forwardTo !== null && !isEmailAddress(forwardTo)) return refuse('invalid', 'rules.invalidForward');
  return accept({ files, forwardTo });
}

/** How much earlier than its line an email may be dated and still be forwarded: what a sender's clock, and a date in whole seconds, are off by. */
const SLACK_MS = 10 * 60_000;

/**
 * The forward of the email that starts a conversation, by the line that speaks of it: one that forwards, dated after the line was
 * written, or a little before (`SLACK_MS`), so that a line never forwards what was there before it, a mailbox's past fetched later included; as the member who wrote
 * the line, while there is one. None otherwise.
 */
export const forwardedBy = (line: { forwardTo?: string | null; writtenAt?: Date; authorId?: number | null } | undefined, arrived: string | undefined): Forward | undefined =>
  line?.forwardTo && line.writtenAt && line.authorId && arrived && Date.parse(arrived) >= line.writtenAt.getTime() - SLACK_MS ? { to: line.forwardTo, by: line.authorId } : undefined;
