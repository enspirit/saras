// Keeping a draft. What a member writes in the reply area is kept by itself: a moment after the
// last change, and when the thread is left. Nothing asks to be saved. One button, always there,
// drops what waits for the email, the AI's proposal with it, and closes the reply area: the
// surroundings then offer, for a moment, to take that back. Emptying the text drops the draft too.
// Decisions 0053 and 0055 say why. The keeper is the one a new email has (draft-keeper.ts).

import type { Reply } from '../../shared/reply.ts';
import { discardDraft, saveReplyAsDraft } from '../api/replying.ts';
import { t } from '../i18n.ts';
import { fmtWhen } from '../i18n/dates.ts';
import { me } from '../session.ts';
import { ActionButton } from './actions.ts';
import { keeperOf } from './draft-keeper.ts';
import type { DraftKeeper, Keeper, Written } from './draft-keeper.ts';
import { called } from './people.ts';
import { replyToHandOver } from './reply-in-progress.ts';
import type { ReplyInProgress } from './reply-in-progress.ts';
import type { DraftStatusHandle } from '../ui/molecules/draft-status.ts';
import { run } from '../operation.ts';

export type { DraftKeeper } from './draft-keeper.ts';

/** What follows a draft dropped: the reply area leaves the thread; `undo`, when something was written, keeps it again as it stood. */
export type Dropped = (undo?: () => Promise<unknown>) => void;

/** Who wrote what waits, as the card of the thread says it: nobody, the AI while its proposal with a prompt stands unchanged, else us. */
function standing(waits: boolean, reply: ReplyInProgress): string {
  if (!waits) return 'none';
  return reply.proposal?.action === 'prompt' && reply.notedEdited === false ? 'ai' : 'ours';
}

/** A reply as its keeper asks it. A reply a file waits for is a draft, whatever is written of it (decision 0073); a reply area that left the page keeps nothing. */
const asWritten = (reply: ReplyInProgress, settled: () => void): Written => ({
  asItStands: () => JSON.stringify([replyToHandOver(reply), reply.files()]),
  some: () => replyToHandOver(reply).html !== '' || reply.files() > 0,
  save: () => run(saveReplyAsDraft, reply.email.id, replyToHandOver(reply)),
  drop: () => run(discardDraft, reply.email.id),
  shown: () => reply.editor.element.isConnected,
  settled,
});

/**
 * DiscardDraft: what waits for the email is dropped, and the reply area leaves the thread; with nothing written and nothing waiting, it only leaves.
 * Nothing confirms it: the surroundings get the way to take it back, which keeps the reply again as it stood, and so puts the AI's proposal forward again.
 */
async function discard(k: Keeper, reply: ReplyInProgress, dropped: Dropped): Promise<void> {
  const written = replyToHandOver(reply);
  await k.after(async () => void ((k.waits() || written.html || reply.files()) && (await run(discardDraft, reply.email.id))));
  k.stop();
  k.remember(false);
  dropped(written.html ? () => run(saveReplyAsDraft, reply.email.id, written) : undefined);
}

/** What the reply area says of the draft it opens on: when it was kept and, in a shared mailbox, by whom when it was someone else. */
function sayKept(status: DraftStatusHandle, draft: Reply): void {
  const [when, theirs] = [fmtWhen(draft.sentAt), draft.by !== null && draft.by !== me().email];
  status.say('saved', theirs ? t('composer.draftSavedBy', { when, user: called(draft.byName, draft.by!) }) : t('composer.draftSaved', { when }));
}

/** The keeper of the reply area whose draft is kept: the last one shown. */
let current: Keeper | null = null;

/** How long a page waits for a draft to be kept before it goes on all the same, in milliseconds: a server that does not answer holds nobody on a thread. */
const PATIENCE = 4000;

/** Before the page is shown again or left behind, and before the thread is moved: what the reply area holds is kept, and waited for. */
export const draftSettled = (): Promise<void> => (current ? Promise.race([current.keepNow(), new Promise<void>((go) => setTimeout(go, PATIENCE))]) : Promise.resolve());

/**
 * Keeps the reply from now on. It is given as it opens, filled with the draft kept for the email or with the AI's
 * proposal: that needs no keeping. `follow` is told each time who wrote what waits changed, `dropped` once it was discarded.
 */
export function keepDraft(reply: ReplyInProgress, draft: Reply | null, follow: () => void, dropped: Dropped): DraftKeeper {
  let said = standing(draft !== null || reply.proposal !== null, reply);
  // Once the server holds the reply as it stands, the surroundings are told when who wrote what waits changed.
  const settled = (): void => void (said !== (said = standing(k.waits(), reply)) && follow());
  const k = keeperOf(asWritten(reply, settled), draft !== null || reply.proposal !== null);
  if (draft) sayKept(k.status, draft);
  // A file is held by a draft on the server from the moment it is attached.
  reply.changed = () => k.changed(reply.files() > 0);
  current = k;
  const button = ActionButton(t('composer.discardDraft'), t('composer.discarding'), () => discard(k, reply, dropped), { variant: 'ghost', icon: 'trash', title: t('composer.discardDraftTitle') });
  return { status: k.status.element, discard: button, settle: k.settle, resume: k.resume };
}
