// ApplyMailboxRules — on the server's clock, the software tells each mailbox what becomes of the emails of the threads that have
// something to be told (decision 0100): one whose step or values changed, once the time a member has to take a move back has
// passed; one an email joined; one for which the delay of a case passed. What the cases of the organisation want of a thread now,
// archived, deleted, is compared with what its mailbox was last told, and only the difference is asked: saras says a change,
// and never reads the mailbox to make it so. One server at a time; one connection to a mailbox for all it is asked at a look; no
// transaction held while a mailbox is asked. What a mailbox moved is known by the number its host gives it now. A mailbox that
// fails is logged by numbers and asked again a while after, so that it holds up no other; one whose archive folder is gone
// forgets it, so that its manager is asked for another. A thread whose emails are in the bin of its mailbox, as its cases want, is
// forgotten in saras, once the mailbox showed it put them there (decision 0132).
import { errorKind } from '../../tooling/errors.ts';
import { log } from '../../tooling/log.ts';
import type { Sql } from '../../tooling/db.ts';
import { UNDO_SECONDS } from '../../../shared/rule.ts';
import { archivesOneWay } from '../access/state/settings.ts';
import { delaysPassed, forgetBinned, messagesOf, nothingToTellWithoutCase, relocate, toTellSince, told, waitAfterFailure } from '../emails/state/told.ts';
import type { ToTell } from '../emails/state/told.ts';
import { mayChange } from '../mailboxes/computations/changing.ts';
import { keepArchiveFolder, mailboxById } from '../mailboxes/state/mailboxes.ts';
import { ARCHIVE_FOLDER_GONE } from '../model/mailbox.ts';
import type { AccountRow, MailboxChange, Relocated } from '../model/mailbox.ts';
import { operation } from '../operation.ts';
import type { Untransacted } from '../world.ts';
import { binned, forgotten, tellsSomething, toTell, toldOnce, wantedBy } from './computations/mailbox-lines.ts';
import type { InTheMailbox } from './computations/mailbox-lines.ts';
import type { Line } from './computations/sorting-lines.ts';
import { linesOn } from './state/sorting-lines.ts';

/** How many threads are looked at in one look of the clock: the next look takes the rest. Most ask their mailbox nothing. */
const AT_ONCE = 200;
/** How long after Undo is gone a thread is told at the soonest: a member who presses it last is answered first. */
const AFTER_UNDO_SECONDS = 7;
/** How long a change waits: the time a reply waits before it leaves, and Undo's time and a while more at least. */
const waitOf = (world: Untransacted): number => Math.max(world.config.sendDelaySeconds, UNDO_SECONDS + AFTER_UNDO_SECONDS);
/** How long the threads a mailbox failed to hear of wait before it is asked again. */
const WAIT_AFTER_FAILURE_MINUTES = 15;

const NO_EMAIL = { messageIds: [], providerIds: [] };

/** A thread to tell, what its mailbox knows of it once told, what it is asked for that: nothing, where nothing changed or it may not be changed; and whether saras forgets it then. */
interface Telling {
  thread: ToTell;
  now: InTheMailbox;
  change: MailboxChange | null;
  forgets: boolean;
}

/** What a mailbox is to do with: its row, the cases that hold for it, and whether what it archived is put back. */
interface Asked {
  mailbox: AccountRow;
  lines: Line[];
  putsBack: boolean;
}

async function tellingOf(tx: Sql, { mailbox, lines, putsBack }: Asked, thread: ToTell): Promise<Telling> {
  const was = { place: thread.toldPlace };
  const archives = mailbox.kind !== 'imap' || Boolean(mailbox.archive_folder);
  const wanted = wantedBy(lines, mailbox.id, thread);
  const tell = toTell(wanted, was, { fresh: thread.fresh, putsBack, archives });
  const emails = mayChange(mailbox) && mailbox.folder && tellsSomething(tell) ? await messagesOf(tx, thread) : NO_EMAIL;
  if (!emails.messageIds.length && !emails.providerIds.length) return { thread, now: was, change: null, forgets: forgotten(wanted, was) };
  const now = toldOnce(was, tell);
  return { thread, now, change: { ...emails, ...tell, watched: mailbox.folder!, archiveFolder: mailbox.archive_folder }, forgets: forgotten(wanted, now) };
}

/** The mailbox, and what each of its threads has to tell it. */
const telling = (world: Untransacted, mailboxId: number, threads: ToTell[]) =>
  world.db.transaction(async (tx) => {
    const mailbox = await mailboxById(tx, mailboxId);
    const asked = { mailbox, lines: await linesOn(tx, mailboxId, 'in'), putsBack: !(await archivesOneWay(tx, mailbox.org_id)) };
    const each: Telling[] = [];
    for (const thread of threads) each.push(await tellingOf(tx, asked, thread));
    return { mailbox, each };
  });

/** Asks the mailbox all that is asked of it, on one connection; null when it failed, which is logged, and its threads left to wait. */
async function asked(world: Untransacted, mailbox: AccountRow, changes: MailboxChange[], threads: number[]): Promise<Relocated[] | null> {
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

/** The threads of one mailbox: it is asked, then they are noted as told, with what it moved known by its new number, and those in its bin forgotten. Those it failed to hear of are not. */
async function tellMailbox(world: Untransacted, mailboxId: number, threads: ToTell[]): Promise<void> {
  const { mailbox, each } = await telling(world, mailboxId, threads);
  const asking = each.filter(({ change }) => change);
  const relocated = await asked(world, mailbox, asking.map(({ change }) => change!), asking.map(({ thread }) => thread.thread));
  const done = relocated ? each : each.filter(({ change }) => !change);
  const confirmed = ({ change }: Telling) => !change?.trash || binned(mailbox.kind, change.messageIds, relocated ?? []);
  await world.db.transaction(async (tx) => {
    await relocate(tx, mailbox.id, relocated ?? []);
    for (const { thread, now } of done) await told(tx, thread, now);
    const forgot = await forgetBinned(tx, done.filter((one) => one.forgets && confirmed(one)).map(({ thread }) => thread.thread));
    if (forgot) log.info('mailbox-rules.forgotten', { mailbox: mailbox.id, threads: forgot });
  });
}

/** What is to tell, each mailbox in turn. */
async function tellEach(world: Untransacted): Promise<void> {
  const threads = await world.db.transaction(async (tx) => (await nothingToTellWithoutCase(tx), await delaysPassed(tx), toTellSince(tx, waitOf(world), AT_ONCE)));
  const byMailbox = new Map<number, ToTell[]>();
  for (const thread of threads) byMailbox.set(thread.mailbox, [...(byMailbox.get(thread.mailbox) ?? []), thread]);
  for (const [mailbox, its] of byMailbox) await tellMailbox(world, mailbox, its);
}

export const applyMailboxRules = operation({
  name: 'ApplyMailboxRules',
  transactionPolicy: 'within_call',
  call: async (world): Promise<void> => {
    const release = await world.db.holdIfFree('saras.apply-mailbox-rules');
    if (!release) return;
    try {
      await tellEach(world);
    } finally {
      await release();
    }
  },
});
