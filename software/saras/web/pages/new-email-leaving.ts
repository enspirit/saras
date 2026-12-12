// A new email that is leaving (decisions 0060, 0072): sent, and not left yet. Its writer sees the seconds left, as on the row of a
// reply, and may take it back or have it leave at once. When its time is up the server hands it over, as it does a reply: the page reads it
// again until it left, and is then told the thread it began.

import type { NewEmail, NewEmailLeft } from '../../shared/new-email.ts';
import { ApiError } from '../api.ts';
import { sendNewEmailNow, undoSendNewEmail } from '../api/composing.ts';
import { t } from '../i18n.ts';
import { run } from '../operation.ts';
import { me } from '../session.ts';
import { RichText } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { Message } from '../ui/molecules/message.ts';
import { ThreadLeaving } from '../ui/molecules/thread-leaving.ts';
import { ThreadMessage } from '../ui/molecules/thread-message.ts';
import { decisionButtons, readAgain } from './reply-leaving.ts';
import { called } from './people.ts';

/** What follows what becomes of it. */
export interface NewEmailLeaves {
  /** Taken back: it is a draft again, shown where it is written. */
  undone: () => void;
  /** It left: the thread it began, when this page was told which. */
  left: (begun: NewEmailLeft | null) => void;
  /** The mailbox refused it: it is a draft again, which says why. */
  refused: () => void;
  /** Its time is up: it is read again, until it left. */
  again: () => void;
}

/** It left already, or is no longer leaving: the server handed it over, and there is nothing to hurry. */
const leftAlready = (e: unknown): boolean => e instanceof ApiError && (e.code === 'newEmail.left' || e.code === 'newEmail.notLeaving');

/** Has it leave now, and tells what follows: the thread it began; none when the server was first; that it was refused otherwise. */
export async function leaveNow(id: number, { left, refused }: Pick<NewEmailLeaves, 'left' | 'refused'>): Promise<NewEmailLeft | null> {
  try {
    const begun = await run(sendNewEmailNow, id);
    left(begun);
    return begun;
  } catch (e) {
    if (leftAlready(e)) return left(null), null;
    refused();
    throw e;
  }
}

/** Undo and Send now. */
function decisionsOf(id: number, leaves: NewEmailLeaves): Child {
  const undo = async (): Promise<void> => {
    await run(undoSendNewEmail, id).catch((e: unknown) => (leaves.again(), Promise.reject(e)));
    leaves.undone();
  };
  return decisionButtons(undo, () => leaveNow(id, leaves));
}

const said = ({ to, cc, bcc }: NewEmail, files: number): string =>
  [`${t('composer.to')} ${to.join(', ')}`, cc.length && `${t('composer.cc')} ${cc.join(', ')}`, bcc.length && `${t('composer.bcc')} ${bcc.join(', ')}`, files && t('files.sentWith', { count: files })].filter(Boolean).join(' · ');

/** The row of a new email that is leaving: who sends it, the seconds left, to whom, with how many files, and what it says, with Undo and Send now. */
export function newEmailLeavingRow(leaving: NewEmail, leaves: NewEmailLeaves, files = 0): HTMLElement {
  const [until, sent] = [new Date(leaving.leavesAt ?? leaving.savedAt).getTime(), new Date(leaving.savedAt).getTime()];
  const words = (seconds: number): string => (seconds <= 0 ? t('reading.leavingNow') : t('reading.leavingIn', { seconds }));
  const due = (): void => readAgain(`new ${leaving.id} ${leaving.leavesAt}`, () => row.isConnected, leaves.again);
  const { state, line } = ThreadLeaving({ until, whole: until - sent, words, due });
  const row: HTMLElement = ThreadMessage(
    { who: called(me().name, me().email), snippet: '', when: '', sent: true, glyph: 'timer', leaving: true, way: t('reading.leaving'), state, line, control: decisionsOf(leaving.id, leaves) },
    { when: '', to: said(leaving, files), body: Message(RichText(leaving.html)) },
  );
  return row;
}
