// What reading a thread marks (decision 0112). The emails unfolded on the screen are read once the thread stayed there a second:
// marked so in saras, and in their mailbox, by the server, in one request; an email left folded stays unread. A member may want a
// conversation read again: its newest email received is marked unread, and the thread is closed, so that opening it is reading it.
// Mark as unread is a button of the thread's top on a wide screen, and a choice of the menu of that email on a small one.
import { isUs } from '../../shared/email.ts';
import type { EmailSummary } from '../../shared/email.ts';
import { markEmailsRead } from '../api/emails.ts';
import { t } from '../i18n.ts';
import { run } from '../operation.ts';
import { Button } from '../ui/atoms/button.ts';
import { WideOnly } from '../ui/atoms/wide-only.ts';
import type { MenuChoice } from '../ui/molecules/menu.ts';
import { currentCardRead } from '../ui/molecules/thread-card.ts';
import { messageOf, notify } from './actions.ts';
import { showAt } from './thread-shown.ts';
import type { ReadFrom, Shown } from './thread-shown.ts';

/** How long a thread stays on the screen before what is unfolded in it is read, in milliseconds. */
export const READ_AFTER_MS = 1000;

/** The emails unfolded that are not read yet. */
export const unreadOpen = ({ emails, open }: Pick<Shown, 'emails' | 'open'>): EmailSummary[] => emails.filter((e) => open.has(e.id) && !e.read);

/**
 * Marks read, in a second, the emails unfolded and unread, unless the address changed meanwhile or the page is not seen: then the
 * thread shown next says it again. `marked` is told once they are, so that the board says it when it shows again; the card of the
 * thread stops saying it is unread once nothing of it is.
 */
export function readInAMoment(shown: Shown, marked: () => void): void {
  const unread = unreadOpen(shown);
  if (!unread.length) return;
  const at = location.hash;
  setTimeout(() => {
    if (location.hash !== at || document.visibilityState !== 'visible') return;
    void run(markEmailsRead, unread.map((e) => e.id), true).then(() => {
      unread.forEach((e) => (e.read = true));
      if (shown.emails.every((e) => e.read)) currentCardRead();
      marked();
    }, () => {});
  }, READ_AFTER_MS);
}

/** Mark as unread: the newest email received, and the thread closed. Nothing where nothing was received. */
function unreadOf({ latest }: Pick<Shown, 'latest'>, { closed }: Pick<ReadFrom, 'closed'>): (() => void) | null {
  if (isUs(latest)) return null;
  return () => void run(markEmailsRead, [latest.id], false).then(() => showAt(closed), (e) => notify(messageOf(e), true));
}

/** That, as a button of the thread's top, on a wide screen: on a small screen, it would move the step of the thread from one thread to the next. */
export function unreadButton(shown: Pick<Shown, 'latest'>, from: Pick<ReadFrom, 'closed'>): HTMLElement | null {
  const unread = unreadOf(shown, from);
  return unread && WideOnly(Button(t('reading.markUnread'), { icon: 'mail', iconOnly: true, title: t('reading.markUnread'), onClick: unread }));
}

/** That, on a small screen, as the first choice of the menu of the newest email received, the one it marks. */
export function unreadChoices(shown: Pick<Shown, 'latest'>, from: Pick<ReadFrom, 'closed'>): MenuChoice[] {
  const unread = unreadOf(shown, from);
  return unread ? [{ label: t('reading.markUnread'), icon: 'mail', smallScreen: true, onPick: unread }] : [];
}
