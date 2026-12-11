// Keeping a draft. What a member writes in the reply area is kept by itself: a moment after the
// last change, and when the thread is left. Nothing asks to be saved. One button, always there,
// drops what waits for the email, the AI's proposal with it, and closes the reply area: the
// surroundings then offer, for a moment, to take that back. Emptying the text drops the draft too.
// Decisions 0053 and 0055 say why.

import type { Reply } from '../../shared/reply.ts';
import { isSignedOut } from '../api.ts';
import { discardDraft, saveReplyAsDraft } from '../api/replying.ts';
import { t } from '../i18n.ts';
import { fmtWhen } from '../i18n/dates.ts';
import { start } from '../navigation.ts';
import { me } from '../session.ts';
import { ActionButton, messageOf } from './actions.ts';
import { called } from './people.ts';
import { replyToHandOver } from './reply-in-progress.ts';
import type { ReplyInProgress } from './reply-in-progress.ts';
import { Button } from '../ui/atoms/button.ts';
import { DraftStatus } from '../ui/molecules/draft-status.ts';
import type { DraftStatusHandle } from '../ui/molecules/draft-status.ts';
import { run } from '../operation.ts';

/** How long after the last change the reply is kept, in milliseconds. */
const A_MOMENT = 800;

interface Keeper {
  reply: ReplyInProgress;
  status: DraftStatusHandle;
  discard: HTMLButtonElement;
  /** The reply as it stood when it was last kept, or when it opened: as long as it stands so, there is nothing to keep. */
  kept: string;
  /** Whether something waits for the email on the server: a draft, or a proposal of the AI. */
  waits: boolean;
  /** Who wrote what waits, as the surroundings of the thread were last told. */
  said: string;
  /** While the reply is being sent: nothing is kept any more. */
  stopped: boolean;
  timer: ReturnType<typeof setTimeout> | undefined;
  /** What was asked of the server so far, one after the other. */
  last: Promise<void>;
  /** Told when who wrote what waits changed: the card of the thread says it. */
  follow: () => void;
  /** Told once what waited was dropped, with the way to take that back when something was written. */
  dropped: Dropped;
}

/** What follows a draft dropped: the reply area leaves the thread; `undo`, when something was written, keeps it again as it stood. */
export type Dropped = (undo?: () => Promise<unknown>) => void;

/** What the reply area gets of the keeper of its draft. */
export interface DraftKeeper {
  /** How the draft stands, to show beside the actions. */
  status: HTMLElement;
  /** Discard draft: always offered, it is also what closes a reply nobody wants any more. */
  discard: HTMLButtonElement;
  /** Before the reply is sent: nothing is kept any more, and what was being kept is waited for. */
  settle: () => Promise<void>;
  /** The reply did not leave: it is kept again. */
  resume: () => void;
}

const asWritten = (k: Keeper): string => JSON.stringify(replyToHandOver(k.reply));

/** Who wrote what waits, as the card of the thread says it: nobody, the AI while its proposal with a prompt stands unchanged, else us. */
function standing({ waits, reply }: Keeper): string {
  if (!waits) return 'none';
  return reply.proposal?.action === 'prompt' && reply.notedEdited === false ? 'ai' : 'ours';
}

/** Once the server holds the reply as it stands: remembers so, and tells the surroundings when who wrote what waits changed. */
function settled(k: Keeper, kept: string, waits: boolean): void {
  Object.assign(k, { kept, waits });
  const said = standing(k);
  if (said === k.said) return;
  k.said = said;
  k.follow();
}

/** A draft that could not be kept says so, with why; it is tried again at the next change, on leaving, or when asked. */
function notKept(k: Keeper, e: unknown): void {
  if (isSignedOut(e)) return void start();
  k.status.say('failed', t('composer.draftNotSaved', { reason: messageOf(e) }), Button(t('composer.draftRetry'), { variant: 'link', onClick: () => void keepNow(k) }));
}

/** SaveReplyAsDraft with the reply as it stands, unless it is kept already; DiscardDraft once its text was emptied. A reply area that left the page keeps nothing. */
async function keep(k: Keeper): Promise<void> {
  const written = replyToHandOver(k.reply);
  const now = JSON.stringify(written);
  if (k.stopped || now === k.kept || !k.reply.editor.element.isConnected) return;
  // A reply a file waits for is a draft, whatever is written of it (decision 0073).
  const some = written.html !== '' || k.reply.files() > 0;
  if (!some && !k.waits) return void (k.kept = now);
  k.status.say('saving', t('composer.draftSaving'));
  try {
    await (some ? run(saveReplyAsDraft, k.reply.email.id, written) : run(discardDraft, k.reply.email.id));
    settled(k, now, some);
    if (some) k.status.say('saved', t('composer.draftSaved', { when: fmtWhen(new Date().toISOString()) }));
    else k.status.clear();
  } catch (e) {
    notKept(k, e);
  }
}

/** Keeps the reply now, after whatever was being kept. */
function keepNow(k: Keeper): Promise<void> {
  clearTimeout(k.timer);
  return (k.last = k.last.then(() => keep(k)));
}

/** The reply changed: it is kept a moment later. */
function changed(k: Keeper): void {
  clearTimeout(k.timer);
  if (!k.stopped) k.timer = setTimeout(() => void keepNow(k), A_MOMENT);
}

/**
 * DiscardDraft: what waits for the email is dropped, and the reply area leaves the thread; with nothing written and nothing waiting, it only leaves.
 * Nothing confirms it: the surroundings get the way to take it back, which keeps the reply again as it stood, and so puts the AI's proposal forward again.
 */
async function discard(k: Keeper): Promise<void> {
  clearTimeout(k.timer);
  const written = replyToHandOver(k.reply);
  const dropped = k.last.then(() => (k.waits || written.html || k.reply.files() ? run(discardDraft, k.reply.email.id) : undefined));
  k.last = dropped.then(() => undefined, () => undefined);
  await dropped;
  k.stopped = true;
  settled(k, asWritten(k), false);
  k.dropped(written.html ? () => run(saveReplyAsDraft, k.reply.email.id, written) : undefined);
}

/** What the reply area says of the draft it opens on: when it was kept and, in a shared mailbox, by whom when it was someone else. */
function sayKept(status: DraftStatusHandle, draft: Reply): void {
  const [when, theirs] = [fmtWhen(draft.sentAt), draft.by !== null && draft.by !== me().email];
  status.say('saved', theirs ? t('composer.draftSavedBy', { when, user: called(draft.byName, draft.by!) }) : t('composer.draftSaved', { when }));
}

/** The reply area whose draft is kept: the last one shown. */
let current: Keeper | null = null;

/** How long a page waits for a draft to be kept before it goes on all the same, in milliseconds: a server that does not answer holds nobody on a thread. */
const PATIENCE = 4000;

/** Before the page is shown again or left behind, and before the thread is moved: what the reply area holds is kept, and waited for. */
export const draftSettled = (): Promise<void> => (current ? Promise.race([keepNow(current), new Promise<void>((go) => setTimeout(go, PATIENCE))]) : Promise.resolve());

/**
 * Keeps the reply from now on. It is given as it opens, filled with the draft kept for the email or with the AI's
 * proposal: that needs no keeping. `follow` is told each time who wrote what waits changed, `dropped` once it was discarded.
 */
export function keepDraft(reply: ReplyInProgress, draft: Reply | null, follow: () => void, dropped: Dropped): DraftKeeper {
  const waits = draft !== null || reply.proposal !== null;
  const button = ActionButton(t('composer.discardDraft'), t('composer.discarding'), () => discard(k), { variant: 'ghost', size: 'small', icon: 'trash', title: t('composer.discardDraftTitle') });
  const k: Keeper = { reply, status: DraftStatus(), discard: button, kept: '', waits, said: '', stopped: false, timer: undefined, last: Promise.resolve(), follow, dropped };
  Object.assign(k, { kept: asWritten(k), said: standing(k) });
  if (draft) sayKept(k.status, draft);
  reply.changed = () => changed(k);
  current = k;
  return { status: k.status.element, discard: k.discard, settle: () => ((k.stopped = true), clearTimeout(k.timer), k.last), resume: () => ((k.stopped = false), changed(k)) };
}
