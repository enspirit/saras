// What a reply and a new email share of being handed to a mailbox (decisions 0060, 0078): they are rows of one table, and leave
// the same way. One at a time, whichever server is asked. Marked as handed, in a transaction of its own, before the mailbox is
// asked: no transaction is held while it is, and one found so marked is never handed again. Refused by the mailbox, it is a draft
// again, which says so. And on the clock, each that is due is handed, one after the other. What differs is what is handed and
// what is kept of it once it left: replying/hand-over.ts for a reply, composing/hand-over.ts for a new email.
import { errorKind, errorMessage } from '../../tooling/errors.ts';
import type { Sql } from '../../tooling/db.ts';
import { log } from '../../tooling/log.ts';
import type { MessageCode } from '../../tooling/messages.ts';
import { backToDraft, dueToLeave, markHanded } from '../emails/state/leaving-replies.ts';
import type { SentAs } from '../model/mailbox.ts';
import { Refusal } from '../refusal.ts';
import type { RefusalKind } from '../refusal.ts';
import type { Untransacted } from '../world.ts';
import { whyNotDelivered } from './computations/leaving.ts';
import type { Fate } from './computations/leaving.ts';

/** It did not leave, and is a draft again, which says why. */
export interface NotLeft {
  left: false;
  kind: RefusalKind;
  problem: MessageCode;
  detail?: string;
}

/** Does to the row what its fate says: marked as handed, it is this caller's to hand, and nothing is told; a draft again, it tells why. */
export async function decided(tx: Sql, id: number, fate: Fate): Promise<NotLeft | null> {
  if (fate.hand) return markHanded(tx, id).then(() => null);
  await backToDraft(tx, id, fate.notSent);
  return { left: false, kind: 'conflict', problem: fate.notSent };
}

/** The mailbox did not send it: it is a draft again, which says so with `notSent`, or that it is too large for this mailbox when the refusal says that. */
export async function notDelivered({ db }: Untransacted, id: number, notSent: MessageCode, e: unknown): Promise<NotLeft> {
  await db.transaction((tx) => backToDraft(tx, id, whyNotDelivered(notSent, errorKind(e))));
  return { left: false, kind: 'upstream', problem: 'reply.sendFailed', detail: errorMessage(e) };
}

/** To whom what leaves goes, as its row keeps it: to, in copy, in blind copy. */
export const recipientsOf = (row: { to_json: string; cc_json: string; bcc_json: string }): { to: string[]; cc: string[]; bcc: string[] } =>
  ({ to: JSON.parse(row.to_json) ?? [], cc: JSON.parse(row.cc_json) ?? [], bcc: JSON.parse(row.bcc_json) ?? [] });

/**
 * The mailbox is asked, by `send`, and what left is recorded, by `keep`, in one transaction. Only what the mailbox refuses makes it a
 * draft again, which says so with `notSent`: a failure to record what left leaves it marked as handed, which is the truth, and it is
 * never handed again.
 */
export async function sentThenKept<Left>(world: Untransacted, id: number, notSent: MessageCode, send: () => Promise<SentAs>, keep: (tx: Sql, sentAs: SentAs) => Promise<Left>): Promise<Left | NotLeft> {
  let sentAs: SentAs;
  try {
    sentAs = await send();
  } catch (e) {
    return notDelivered(world, id, notSent, e);
  }
  return world.db.transaction((tx) => keep(tx, sentAs));
}

/** What is taken to be handed, in one transaction, and what hands it: one at a time under `key`. Refused with `gone` when another is handing it: it has left. */
export async function handedOnce<Taken extends object, Left>(world: Untransacted, key: string, gone: MessageCode, take: (tx: Sql) => Promise<Taken | NotLeft>, deliver: (taken: Taken) => Promise<Left | NotLeft>): Promise<Left | NotLeft> {
  const release = await world.db.holdIfFree(key);
  if (!release) throw new Refusal('conflict', gone);
  try {
    const taken = await world.db.transaction(take);
    return 'left' in taken ? (taken as NotLeft) : await deliver(taken);
  } finally {
    await release();
  }
}

/** How many are handed in one turn of the clock: the next turn takes the rest. */
const AT_ONCE = 50;

/** What a turn of the clock hands: the replies, each named by its email; or the new emails, each by its number. The log says them so. */
const KINDS = { replies: { event: 'reply', field: 'email' }, newEmails: { event: 'newEmail', field: 'newEmail' } } as const;

/**
 * Hands over every one whose time is up, one after the other. One that another server is handing over, or that was taken back
 * meanwhile, is passed; a failure of one is logged and the others are handed all the same.
 */
export async function handEachDue(world: Untransacted, what: keyof typeof KINDS, hand: (named: number) => Promise<{ left: true } | NotLeft>): Promise<void> {
  const { event, field } = KINDS[what];
  const due = await world.db.transaction((tx) => dueToLeave(tx, what, AT_ONCE));
  for (const named of due) {
    const passed = (e: unknown): void => void (e instanceof Refusal || log.error(`${event}.failed`, { [field]: named, error: errorMessage(e) }));
    const handed = await hand(named).catch(passed);
    if (handed) log.info(`${event}.delivered`, { [field]: named, left: handed.left, problem: handed.left ? undefined : handed.problem });
  }
}
