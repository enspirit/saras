// What keeps a draft as it is written, of a reply or of a new email (decisions 0053, 0072): a moment after the last change, one
// request after the other, it is saved as it stands, or dropped once nothing is left of it. Nothing asks to be saved; a draft that
// could not be kept says so and offers to try again. What is kept, and how, is said by who writes: keeping-a-draft.ts for a
// reply, new-email-kept.ts for a new email.

import { isSignedOut } from '../api.ts';
import { t } from '../i18n.ts';
import { fmtWhen } from '../i18n/dates.ts';
import { start } from '../navigation.ts';
import { messageOf } from './actions.ts';
import { Button } from '../ui/atoms/button.ts';
import { DraftStatus } from '../ui/molecules/draft-status.ts';
import type { DraftStatusHandle } from '../ui/molecules/draft-status.ts';

/** How long after the last change it is kept, in milliseconds. */
const A_MOMENT = 800;

/** What is written, as its keeper asks it. */
export interface Written {
  /** As it stands, with the files that wait for it: as long as it stands so, there is nothing to keep. */
  asItStands: () => string;
  /** Whether something is left of it: emptied of everything, what the server holds of it is dropped. */
  some: () => boolean;
  save: () => Promise<unknown>;
  drop: () => Promise<unknown>;
  /** Whether it is still on the page: what left it keeps nothing. Always, when not said. */
  shown?: () => boolean;
  /** Told each time the server holds it as it stands, or holds nothing of it any more. */
  settled?: () => void;
}

/** What who writes gets of the keeper of its draft, to show and to send by. */
export interface DraftKeeper {
  /** How the draft stands, to show beside the actions. */
  status: HTMLElement;
  /** Discard draft: always offered. */
  discard: HTMLButtonElement;
  /** Before it is sent: nothing is kept any more, and what was being kept is waited for. */
  settle: () => Promise<void>;
  /** It was not sent: it is kept again. */
  resume: () => void;
}

interface State {
  written: Written;
  status: DraftStatusHandle;
  /** As it stood when it was last kept, or when it opened. */
  kept: string;
  /** Whether the server holds something of it. */
  waits: boolean;
  /** While it is being sent, and once it was dropped: nothing is kept any more. */
  stopped: boolean;
  timer: ReturnType<typeof setTimeout> | undefined;
  /** What was asked of the server so far, one after the other. */
  last: Promise<void>;
}

/** The keeper of a draft, as who writes drives it. */
export interface Keeper {
  status: DraftStatusHandle;
  waits: () => boolean;
  /** It changed: it is kept a moment later. `held`, the server holds something of it already, as it does from the moment a file is attached. */
  changed: (held?: boolean) => void;
  /** Keeps it now, after whatever was being kept. */
  keepNow: () => Promise<void>;
  /** Does this after whatever was being kept, and nothing is kept meanwhile. */
  after: <T>(work: () => Promise<T>) => Promise<T>;
  /** Nothing is kept any more. */
  stop: () => void;
  /** The server holds it as it stands, or nothing of it: remembered so. */
  remember: (waits: boolean) => void;
  settle: () => Promise<void>;
  resume: () => void;
}

/** A draft that could not be kept says so, with why; it is tried again at the next change, or when asked. */
function notKept(k: State, e: unknown): void {
  if (isSignedOut(e)) return void start();
  k.status.say('failed', t('composer.draftNotSaved', { reason: messageOf(e) }), Button(t('composer.draftRetry'), { variant: 'link', onClick: () => void keepNow(k) }));
}

function remember(k: State, waits: boolean, kept = k.written.asItStands()): void {
  Object.assign(k, { kept, waits });
  k.written.settled?.();
}

/** Saves it as it stands, unless it is kept already; drops it once nothing is left of it. */
async function keep(k: State): Promise<void> {
  const { asItStands, some, save, drop, shown = () => true } = k.written;
  const now = asItStands();
  if (k.stopped || now === k.kept || !shown()) return;
  const any = some();
  if (!any && !k.waits) return void (k.kept = now);
  k.status.say('saving', t('composer.draftSaving'));
  try {
    await (any ? save() : drop());
    remember(k, any, now);
    if (any) k.status.say('saved', t('composer.draftSaved', { when: fmtWhen(new Date().toISOString()) }));
    else k.status.clear();
  } catch (e) {
    notKept(k, e);
  }
}

function keepNow(k: State): Promise<void> {
  clearTimeout(k.timer);
  return (k.last = k.last.then(() => keep(k)));
}

function changed(k: State, held: boolean): void {
  clearTimeout(k.timer);
  k.waits ||= held;
  if (!k.stopped) k.timer = setTimeout(() => void keepNow(k), A_MOMENT);
}

function after<T>(k: State, work: () => Promise<T>): Promise<T> {
  clearTimeout(k.timer);
  const done = k.last.then(work);
  k.last = done.then(() => undefined, () => undefined);
  return done;
}

/** Keeps what is written from now on. It is given as it opens, which needs no keeping; `waits`, the server holds something of it. */
export function keeperOf(written: Written, waits: boolean): Keeper {
  const k: State = { written, status: DraftStatus(), kept: written.asItStands(), waits, stopped: false, timer: undefined, last: Promise.resolve() };
  return {
    status: k.status,
    waits: () => k.waits,
    changed: (held = false) => changed(k, held),
    keepNow: () => keepNow(k),
    after: (work) => after(k, work),
    stop: () => void (k.stopped = true),
    remember: (held) => remember(k, held),
    settle: () => ((k.stopped = true), clearTimeout(k.timer), k.last),
    resume: () => ((k.stopped = false), changed(k, false)),
  };
}
