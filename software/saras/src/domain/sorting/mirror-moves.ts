// MirrorMoves — on the server's clock, the software hands each mailbox what the moves of its threads ask of it (decision 0091),
// once the time a member has to take a move back has passed: marked read, archived, or put back in the folder watched, as the kinds
// of the two steps and the switches of the mailbox say. One server at a time; one connection to a mailbox for all it is asked at a
// look; no transaction held while a mailbox is asked. What a mailbox moved is known by the number its host gives it now. A mailbox
// that fails is logged by numbers and asked again a while after, so that it holds up no other; what a thread owes is forgotten once
// handed over, and at once when its mailbox has no switch on, or may not be changed.
import { errorKind } from '../../tooling/errors.ts';
import { log } from '../../tooling/log.ts';
import type { Sql } from '../../tooling/db.ts';
import { forgetOwedToNoSwitch, handedOver, messagesMoved, owedSince, relocate, waitAfterFailure } from '../emails/state/owed.ts';
import type { Owed } from '../emails/state/owed.ts';
import { mayChange } from '../mailboxes/computations/mirror-switches.ts';
import { mailboxById } from '../mailboxes/state/mailboxes.ts';
import type { AccountRow, Mirrored, Relocated } from '../model/mailbox.ts';
import { operation } from '../operation.ts';
import type { Untransacted } from '../world.ts';
import { askedOf, asksNothing } from './computations/mirror.ts';

/** How many moves are handed in one look of the clock: the next look takes the rest. */
const AT_ONCE = 50;
/** How long the moves a mailbox failed to take wait before it is asked again. */
const WAIT_AFTER_FAILURE_MINUTES = 15;

/** What a move asks of its mailbox, if anything: nothing where it may not be changed. */
async function askingOf(tx: Sql, mailbox: AccountRow, owed: Owed): Promise<Mirrored | null> {
  const switches = { read: mailbox.mirror_read, archive: mailbox.mirror_archive, back: mailbox.mirror_back };
  const what = askedOf(owed.from, owed.to, switches);
  if (!mayChange(mailbox) || asksNothing(what) || !mailbox.folder) return null;
  const messageIds = await messagesMoved(tx, owed);
  return messageIds.length ? { messageIds, ...what, watched: mailbox.folder, archiveFolder: mailbox.archive_folder } : null;
}

/** The mailbox, and what its moves ask of it. */
const asking = (world: Untransacted, mailboxId: number, owed: Owed[]) =>
  world.db.transaction(async (tx) => {
    const mailbox = await mailboxById(tx, mailboxId);
    const moves: Mirrored[] = [];
    for (const move of owed) moves.push(...[await askingOf(tx, mailbox, move)].filter((m) => m !== null));
    return { mailbox, moves };
  });

/** Asks the mailbox all its moves ask, on one connection; null when it failed, which is logged and left to wait. */
async function asked(world: Untransacted, mailbox: AccountRow, moves: Mirrored[], owed: Owed[]): Promise<Relocated[] | null> {
  const mirror = world.mail.providerFor(mailbox).mirror;
  if (!moves.length || !mirror) return [];
  try {
    const relocated = await mirror(moves);
    log.info('mirror.done', { mailbox: mailbox.id, threads: moves.length, moved: relocated.length });
    return relocated;
  } catch (e) {
    log.warn('mirror.failed', { mailbox: mailbox.id, kind: mailbox.kind, threads: owed.length, waitMinutes: WAIT_AFTER_FAILURE_MINUTES, ...errorKind(e) });
    await world.db.transaction((tx) => waitAfterFailure(tx, owed.map((o) => o.thread), WAIT_AFTER_FAILURE_MINUTES));
    return null;
  }
}

/** The moves owed to one mailbox: asked, then forgotten, with what it moved known by its new number. */
async function handMailbox(world: Untransacted, mailboxId: number, owed: Owed[]): Promise<void> {
  const { mailbox, moves } = await asking(world, mailboxId, owed);
  const relocated = await asked(world, mailbox, moves, owed);
  if (!relocated) return;
  await world.db.transaction(async (tx) => {
    await relocate(tx, mailbox.id, relocated);
    for (const move of owed) await handedOver(tx, move);
  });
}

/** What is owed, each mailbox in turn. */
async function handEachOwed(world: Untransacted): Promise<void> {
  const owed = await world.db.transaction(async (tx) => (await forgetOwedToNoSwitch(tx), owedSince(tx, world.config.sendDelaySeconds, AT_ONCE)));
  const byMailbox = new Map<number, Owed[]>();
  for (const move of owed) byMailbox.set(move.mailbox, [...(byMailbox.get(move.mailbox) ?? []), move]);
  for (const [mailbox, moves] of byMailbox) await handMailbox(world, mailbox, moves);
}

export const mirrorMoves = operation({
  name: 'MirrorMoves',
  transactionPolicy: 'within_call',
  call: async (world): Promise<void> => {
    const release = await world.db.holdIfFree('saras.mirror-moves');
    if (!release) return;
    try {
      await handEachOwed(world);
    } finally {
      await release();
    }
  },
});
