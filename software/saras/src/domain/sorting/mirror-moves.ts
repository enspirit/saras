// MirrorMoves — on the server's clock, the software hands each mailbox what the moves of its threads ask of it (decision 0091),
// once the time a member has to take a move back has passed: marked read, archived, or put back in the folder watched, as the kinds
// of the two steps and the switches of the mailbox say. One server at a time; no transaction is held while a mailbox is asked. What
// a mailbox fails at is logged by numbers and asked again at the next look; what a thread owes is forgotten once handed over,
// unless it moved again meanwhile, and at once when its mailbox has no switch on.
import { errorKind } from '../../tooling/errors.ts';
import { log } from '../../tooling/log.ts';
import { forgetOwedToNoSwitch, handedOver, messagesMoved, owedSince } from '../emails/state/owed.ts';
import type { Owed } from '../emails/state/owed.ts';
import { mailboxById } from '../mailboxes/state/mailboxes.ts';
import { operation } from '../operation.ts';
import type { Untransacted } from '../world.ts';
import { askedOf, asksNothing } from './computations/mirror.ts';

/** How many moves are handed in one look of the clock: the next look takes the rest. */
const AT_ONCE = 50;

/** Asks the mailbox what the move asks of it, if anything; true once there is nothing more to ask. */
async function asked(world: Untransacted, owed: Owed): Promise<boolean> {
  const [mailbox, messageIds] = await world.db.transaction((tx) => Promise.all([mailboxById(tx, owed.mailbox), messagesMoved(tx, owed)]));
  const what = askedOf(owed.from, owed.to, { read: mailbox.mirror_read, archive: mailbox.mirror_archive, back: mailbox.mirror_back });
  const mirror = world.mail.providerFor(mailbox).mirror;
  if (asksNothing(what) || !messageIds.length || !mirror || !mailbox.folder) return true;
  try {
    await mirror({ messageIds, ...what, watched: mailbox.folder, archiveFolder: mailbox.archive_folder });
  } catch (e) {
    log.warn('mirror.failed', { mailbox: mailbox.id, thread: owed.thread, kind: mailbox.kind, ...errorKind(e) });
    return false;
  }
  log.info('mirror.done', { mailbox: mailbox.id, thread: owed.thread, emails: messageIds.length, ...what });
  return true;
}

/** Each move whose time is up, one after the other. */
async function handEachOwed(world: Untransacted): Promise<void> {
  const owed = await world.db.transaction(async (tx) => (await forgetOwedToNoSwitch(tx), owedSince(tx, world.config.sendDelaySeconds, AT_ONCE)));
  for (const move of owed) if (await asked(world, move)) await world.db.transaction((tx) => handedOver(tx, move));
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
