// Pure: what a member asks when they read emails, or want them read again (decision 0112): the emails, named, and whether they are
// to be read; and, of the emails marked, those of each mailbox, which is told once of all of them.
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';
import { ticked } from './selection.ts';

/** The emails named, each once, and whether they are read: both said, or refused. */
export function readGiven(value: unknown): Verdict<{ ids: number[]; read: boolean }> {
  const given = (value ?? {}) as Record<string, unknown>;
  const named = ticked(given.ids);
  if (!named.ok) return named;
  return typeof given.read === 'boolean' ? accept({ ids: named.value.ids, read: given.read }) : refuse('invalid', 'emails.readInvalid');
}

/** The emails marked, by the mailbox each is in, in the order they came. */
export function byMailbox<E extends { mailbox: number }>(marked: E[]): Map<number, E[]> {
  const each = new Map<number, E[]>();
  for (const email of marked) each.set(email.mailbox, [...(each.get(email.mailbox) ?? []), email]);
  return each;
}
