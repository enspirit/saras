// A reply that is leaving, as a row of its thread (decision 0060): sent, and not left yet. Who sent
// it sees the seconds left and may take it back or have it leave at once; a colleague sees that it
// is leaving, and by whom. When its time is up the thread is read again, until the reply left.

import type { EmailWithItsReply } from '../../shared/email.ts';
import type { Reply } from '../../shared/reply.ts';
import { sendReplyNow, undoSendReply } from '../api/replying.ts';
import { t } from '../i18n.ts';
import { me } from '../session.ts';
import type { Child } from '../ui/dom.ts';
import { ThreadLeaving } from '../ui/molecules/thread-leaving.ts';
import { ThreadMessage } from '../ui/molecules/thread-message.ts';
import { ActionButton } from './actions.ts';
import { called } from './people.ts';
import { run } from '../operation.ts';

/** What follows what becomes of a reply that is leaving. */
export interface Leaves {
  /** Taken back by who sent it: it is a draft again, shown where it is written. */
  undone: (email: EmailWithItsReply) => void;
  /** It left, or was to: the thread is read again. */
  left: () => void;
}

/** The reply of an email that is leaving; none when none is. */
export const leavingOf = (email: EmailWithItsReply | undefined): Reply | null => (email?.reply?.mode === 'leaving' ? email.reply : null);

/** How long after its time the thread is read again, then how long between two readings, and how many at most: the clock of the server hands over what a server that stopped left behind. */
const [SOON_MS, AGAIN_MS, AT_MOST] = [1200, 2000, 20];

/** How many times the thread was read again for a reply, by the email and the moment it leaves. */
const readings = new Map<string, number>();

/** Reads the thread again a moment later, if the row is still shown: a reply past its time has left, or is about to. */
function readAgain(key: string, shown: () => boolean, left: () => void): void {
  const reading = (readings.get(key) ?? 0) + 1;
  readings.set(key, reading);
  if (reading <= AT_MOST) setTimeout(() => shown() && left(), reading === 1 ? SOON_MS : AGAIN_MS);
}

/** Undo and Send now, for who sent it. Whatever the server answers to the second, and when it refuses the first, the thread is read again: the reply left, or is a draft that says why not. */
function decisionsOf(email: EmailWithItsReply, { undone, left }: Leaves): Child {
  const undo = async (): Promise<void> => {
    await run(undoSendReply, email.id).catch((e: unknown) => (left(), Promise.reject(e)));
    undone(email);
  };
  return [
    ActionButton(t('reading.undoSend'), t('reading.undoingSend'), undo, { size: 'small', icon: 'undo' }),
    ActionButton(t('reading.sendNow'), t('composer.sending'), () => run(sendReplyNow, email.id).finally(left), { variant: 'ghost', size: 'small', icon: 'send' }),
  ];
}

/** What its pill says: the seconds left to who may still decide of it, that it is leaving to the others, and to all once its time is up. */
const wordsFor = (mine: boolean) => (seconds: number): string => {
  if (seconds <= 0) return t('reading.leavingNow');
  return mine ? t('reading.leavingIn', { seconds }) : t('reading.leaving');
};

/** The row of a reply that is leaving, under the email it answers: it stays as it is, and counts by itself. */
export function leavingRow(email: EmailWithItsReply, reply: Reply, leaves: Leaves): HTMLElement {
  const mine = reply.by === me().email;
  const [until, sent] = [new Date(reply.leavesAt ?? reply.sentAt).getTime(), new Date(reply.sentAt).getTime()];
  const due = (): void => readAgain(`${email.id} ${reply.leavesAt}`, () => row.isConnected, leaves.left);
  const { state, line } = ThreadLeaving({ until, whole: until - sent, words: wordsFor(mine), due });
  const row: HTMLElement = ThreadMessage({
    who: mine ? called(me().name, me().email) : called(reply.byName, reply.by ?? ''),
    snippet: reply.finalText, when: '', sent: true, glyph: 'timer', leaving: true, way: t('reading.leaving'),
    state, line, control: mine && decisionsOf(email, leaves),
  });
  return row;
}
