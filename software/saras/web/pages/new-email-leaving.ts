// A new email that is leaving (decisions 0060, 0072): sent, and not left yet. Its writer sees the seconds left, as on the row of a
// reply, and may take it back or have it leave at once. When its time is up the page has it leave, and is told the thread it began:
// the server hands it over by itself all the same, for a page that was closed meanwhile.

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
import { ActionButton } from './actions.ts';
import { called } from './people.ts';

/** What follows what becomes of it. */
export interface NewEmailLeaves {
  /** Taken back: it is a draft again, shown where it is written. */
  undone: () => void;
  /** It left: the thread it began, when this page was told which. */
  left: (begun: NewEmailLeft | null) => void;
  /** The mailbox refused it: it is a draft again, which says why. */
  refused: () => void;
}

/** It left already, or is no longer leaving: the server handed it over, and there is nothing to hurry. */
const leftAlready = (e: unknown): boolean => e instanceof ApiError && (e.code === 'newEmail.left' || e.code === 'newEmail.notLeaving');

/** Has it leave now, and tells what follows: the thread it began; none when the server was first; that it was refused otherwise. */
export async function leaveNow({ left, refused }: NewEmailLeaves): Promise<NewEmailLeft | null> {
  try {
    const begun = await run(sendNewEmailNow);
    left(begun);
    return begun;
  } catch (e) {
    if (leftAlready(e)) return left(null), null;
    refused();
    throw e;
  }
}

/** Undo and Send now. */
function decisionsOf(leaves: NewEmailLeaves): Child {
  const undo = async (): Promise<void> => {
    await run(undoSendNewEmail).catch((e: unknown) => (leaves.left(null), Promise.reject(e)));
    leaves.undone();
  };
  return [
    ActionButton(t('reading.undoSend'), t('reading.undoingSend'), undo, { size: 'small', icon: 'undo' }),
    ActionButton(t('reading.sendNow'), t('composer.sending'), () => leaveNow(leaves), { variant: 'ghost', size: 'small', icon: 'send' }),
  ];
}

const said = ({ to, cc, bcc }: NewEmail, files: number): string =>
  [`${t('composer.to')} ${to.join(', ')}`, cc.length && `${t('composer.cc')} ${cc.join(', ')}`, bcc.length && `${t('composer.bcc')} ${bcc.join(', ')}`, files && t('files.sentWith', { count: files })].filter(Boolean).join(' · ');

/** The row of a new email that is leaving: who sends it, the seconds left, to whom, with how many files, and what it says, with Undo and Send now. */
export function newEmailLeavingRow(leaving: NewEmail, leaves: NewEmailLeaves, files = 0): HTMLElement {
  const [until, sent] = [new Date(leaving.leavesAt ?? leaving.savedAt).getTime(), new Date(leaving.savedAt).getTime()];
  const words = (seconds: number): string => (seconds <= 0 ? t('reading.leavingNow') : t('reading.leavingIn', { seconds }));
  const due = (): void => void leaveNow(leaves).catch(() => {});
  const { state, line } = ThreadLeaving({ until, whole: until - sent, words, due });
  return ThreadMessage(
    { who: called(me().name, me().email), snippet: '', when: '', sent: true, glyph: 'timer', leaving: true, way: t('reading.leaving'), state, line, control: decisionsOf(leaves) },
    { when: '', to: said(leaving, files), body: Message(RichText(leaving.html)) },
  );
}
