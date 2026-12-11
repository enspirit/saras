// Keeping a new email as a draft, as a reply is kept (keeping-a-draft.ts): what the member writes is kept by itself, a moment
// after the last change, and nothing asks to be saved. One button drops it. Emptied of everything, the draft is dropped too.

import type { NewEmail } from '../../shared/new-email.ts';
import { isSignedOut } from '../api.ts';
import { discardNewEmail, saveNewEmailAsDraft } from '../api/composing.ts';
import { t } from '../i18n.ts';
import { fmtWhen } from '../i18n/dates.ts';
import { start } from '../navigation.ts';
import { run } from '../operation.ts';
import { ActionButton, messageOf } from './actions.ts';
import { isBlank, writtenIn } from './new-email-written.ts';
import type { NewEmailWriting } from './new-email-written.ts';
import { Button } from '../ui/atoms/button.ts';
import { DraftStatus } from '../ui/molecules/draft-status.ts';
import type { DraftStatusHandle } from '../ui/molecules/draft-status.ts';

/** How long after the last change it is kept, in milliseconds. */
const A_MOMENT = 800;

interface Keeper {
  writing: NewEmailWriting;
  status: DraftStatusHandle;
  /** As it stood when it was last kept, or when it opened. */
  kept: string;
  /** Whether the server holds a draft. */
  waits: boolean;
  /** While it is being sent: nothing is kept any more. */
  stopped: boolean;
  timer: ReturnType<typeof setTimeout> | undefined;
  /** What was asked of the server so far, one after the other. */
  last: Promise<void>;
}

/** What the page gets of the keeper of the draft. */
export interface NewEmailKeeper {
  status: HTMLElement;
  discard: HTMLButtonElement;
  /** Before it is sent: nothing is kept any more, and what was being kept is waited for. */
  settle: () => Promise<void>;
  /** It was not sent: it is kept again. */
  resume: () => void;
}

/** A draft that could not be kept says so, with why, and offers to try again. */
function notKept(k: Keeper, e: unknown): void {
  if (isSignedOut(e)) return void start();
  k.status.say('failed', t('composer.draftNotSaved', { reason: messageOf(e) }), Button(t('composer.draftRetry'), { variant: 'link', onClick: () => void keepNow(k) }));
}

/** SaveNewEmailAsDraft with what is written as it stands, unless it is kept already; DiscardNewEmail once everything was emptied. */
async function keep(k: Keeper): Promise<void> {
  const written = writtenIn(k.writing);
  const now = JSON.stringify(written);
  if (k.stopped || now === k.kept) return;
  // With a file waiting it is a draft, whatever is written of it (decision 0073).
  const none = isBlank(written) && !k.writing.files();
  if (none && !k.waits) return void (k.kept = now);
  k.status.say('saving', t('composer.draftSaving'));
  try {
    await (none ? run(discardNewEmail) : run(saveNewEmailAsDraft, written));
    Object.assign(k, { kept: now, waits: !none });
    if (k.waits) k.status.say('saved', t('composer.draftSaved', { when: fmtWhen(new Date().toISOString()) }));
    else k.status.clear();
  } catch (e) {
    notKept(k, e);
  }
}

/** Keeps it now, after whatever was being kept. */
function keepNow(k: Keeper): Promise<void> {
  clearTimeout(k.timer);
  return (k.last = k.last.then(() => keep(k)));
}

/** It changed: it is kept a moment later, wherever the member went meanwhile. */
function changed(k: Keeper): void {
  clearTimeout(k.timer);
  if (!k.stopped) k.timer = setTimeout(() => void keepNow(k), A_MOMENT);
}

/** DiscardNewEmail: the draft is dropped, when the server holds one, and the page is told. */
async function discard(k: Keeper, dropped: () => void): Promise<void> {
  clearTimeout(k.timer);
  k.stopped = true;
  await k.last;
  if (k.waits || k.writing.files()) await run(discardNewEmail);
  dropped();
}

/** Keeps the new email from now on. It is given as it opens, on the draft kept when there is one: that needs no keeping. */
export function keepNewEmail(writing: NewEmailWriting, draft: NewEmail | null, dropped: () => void): NewEmailKeeper {
  const k: Keeper = { writing, status: DraftStatus(), kept: JSON.stringify(writtenIn(writing)), waits: draft !== null, stopped: false, timer: undefined, last: Promise.resolve() };
  if (draft) k.status.say('saved', t('composer.draftSaved', { when: fmtWhen(draft.savedAt) }));
  writing.changed = () => changed(k);
  const button = ActionButton(t('composer.discardDraft'), t('composer.discarding'), () => discard(k, dropped), { variant: 'ghost', size: 'small', icon: 'trash', title: t('newEmail.discardTitle') });
  return { status: k.status.element, discard: button, settle: () => ((k.stopped = true), clearTimeout(k.timer), k.last), resume: () => ((k.stopped = false), changed(k)) };
}
