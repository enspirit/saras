// ApplyMailboxRules — on the server's clock, the software hands each mailbox what its mailbox rules ask of the threads that moved
// (decision 0098), once the time a member has to take a move back has passed: their emails marked read, archived, or put back in
// the folder watched, as the lines the move meets say. One server at a time; one connection to a mailbox for all it is asked at a
// look; no transaction held while a mailbox is asked. What a mailbox moved is known by the number its host gives it now. A mailbox
// that fails is logged by numbers and asked again a while after, so that it holds up no other; one whose archive folder is gone forgets
// it, so that its manager is asked for another and it archives nothing meanwhile; what a thread owes is forgotten once
// handed over, whether a line asked something or none did, and at once where the organisation keeps no such line.
import { errorKind } from '../../tooling/errors.ts';
import { log } from '../../tooling/log.ts';
import type { Sql } from '../../tooling/db.ts';
import { forgetOwedWithoutRule, handedOver, messagesMoved, owedSince, relocate, waitAfterFailure } from '../emails/state/owed.ts';
import type { Owed } from '../emails/state/owed.ts';
import { mayChange } from '../mailboxes/computations/changing.ts';
import { keepArchiveFolder, mailboxById } from '../mailboxes/state/mailboxes.ts';
import { ARCHIVE_FOLDER_GONE } from '../model/mailbox.ts';
import type { AccountRow, MailboxChange, Relocated } from '../model/mailbox.ts';
import { operation } from '../operation.ts';
import { UNDO_SECONDS } from '../../../shared/rule.ts';
import type { MailboxAsk } from '../../../shared/rule.ts';
import type { Untransacted } from '../world.ts';
import { askedBy } from './computations/mailbox-lines.ts';
import type { Line } from './computations/sorting-lines.ts';
import { linesOn } from './state/sorting-lines.ts';

/** How many moves are handed in one look of the clock: the next look takes the rest. */
const AT_ONCE = 50;
/** How long after Undo is gone a move is handed over at the soonest: a member who presses it last is answered first. */
const AFTER_UNDO_SECONDS = 7;
/** How long a move waits: the time a reply waits before it leaves, and Undo's time and a while more at least. */
const waitOf = (world: Untransacted): number => Math.max(world.config.sendDelaySeconds, UNDO_SECONDS + AFTER_UNDO_SECONDS);
/** How long the moves a mailbox failed to take wait before it is asked again. */
const WAIT_AFTER_FAILURE_MINUTES = 15;

/** What is asked of a mailbox for the emails a thread held at a time, if anything: nothing where it may not be changed, nor where nothing is asked. */
export async function changeOf(tx: Sql, mailbox: AccountRow, asks: MailboxAsk[], held: Pick<Owed, 'thread' | 'since'>): Promise<MailboxChange | null> {
  if (!mayChange(mailbox) || !asks.length || !mailbox.folder) return null;
  const messageIds = await messagesMoved(tx, held);
  const [read, archive, back, trash] = [asks.includes('read'), asks.includes('archive'), asks.includes('back'), asks.includes('delete')];
  return messageIds.length ? { messageIds, read, archive, back, trash, watched: mailbox.folder, archiveFolder: mailbox.archive_folder } : null;
}

/** What a move asks of its mailbox: what the lines it meets ask. */
const askingOf = (tx: Sql, mailbox: AccountRow, lines: Line[], owed: Owed): Promise<MailboxChange | null> => changeOf(tx, mailbox, askedBy(lines, mailbox.id, owed), owed);

/** The mailbox, and what its moves ask of it. */
const asking = (world: Untransacted, mailboxId: number, owed: Owed[]) =>
  world.db.transaction(async (tx) => {
    const [mailbox, lines] = [await mailboxById(tx, mailboxId), await linesOn(tx, mailboxId, 'move')];
    const changes: MailboxChange[] = [];
    for (const move of owed) changes.push(...[await askingOf(tx, mailbox, lines, move)].filter((m) => m !== null));
    return { mailbox, changes };
  });

/** Asks the mailbox all that is asked of it for these threads, on one connection; null when it failed, which is logged and left to wait. */
export async function asked(world: Untransacted, mailbox: AccountRow, changes: MailboxChange[], threads: number[]): Promise<Relocated[] | null> {
  const change = world.mail.providerFor(mailbox).change;
  if (!changes.length || !change) return [];
  try {
    const relocated = await change(changes);
    log.info('mailbox-rules.done', { mailbox: mailbox.id, threads: changes.length, moved: relocated.length });
    return relocated;
  } catch (e) {
    log.warn('mailbox-rules.failed', { mailbox: mailbox.id, kind: mailbox.kind, threads: threads.length, waitMinutes: WAIT_AFTER_FAILURE_MINUTES, ...errorKind(e) });
    const gone = errorKind(e).code === ARCHIVE_FOLDER_GONE;
    await world.db.transaction((tx) => (gone ? keepArchiveFolder(tx, mailbox.id, null) : waitAfterFailure(tx, threads, WAIT_AFTER_FAILURE_MINUTES)));
    return null;
  }
}

/** The moves owed to one mailbox: asked, then forgotten, with what it moved known by its new number. */
async function handMailbox(world: Untransacted, mailboxId: number, owed: Owed[]): Promise<void> {
  const { mailbox, changes } = await asking(world, mailboxId, owed);
  const relocated = await asked(world, mailbox, changes, owed.map((move) => move.thread));
  if (!relocated) return;
  await world.db.transaction(async (tx) => {
    await relocate(tx, mailbox.id, relocated);
    for (const move of owed) await handedOver(tx, move);
  });
}

/** What is owed, each mailbox in turn. */
async function handEachOwed(world: Untransacted): Promise<void> {
  const owed = await world.db.transaction(async (tx) => (await forgetOwedWithoutRule(tx), owedSince(tx, waitOf(world), AT_ONCE)));
  const byMailbox = new Map<number, Owed[]>();
  for (const move of owed) byMailbox.set(move.mailbox, [...(byMailbox.get(move.mailbox) ?? []), move]);
  for (const [mailbox, moves] of byMailbox) await handMailbox(world, mailbox, moves);
}

export const applyMailboxRules = operation({
  name: 'ApplyMailboxRules',
  transactionPolicy: 'within_call',
  call: async (world): Promise<void> => {
    const release = await world.db.holdIfFree('saras.apply-mailbox-rules');
    if (!release) return;
    try {
      await handEachOwed(world);
    } finally {
      await release();
    }
  },
});
