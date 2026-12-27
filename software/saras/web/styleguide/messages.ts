// The emails of a thread in the style guide, as its card says them: folded and unfolded, received
// and sent, the middle of a long thread behind its number, with Reply where a reply is written,
// pressed on the email answered; under that email, the reply being written, whose page is the
// reply area; a draft that waits, and Reply at the end of the sheet. Then where a thread is
// sorted, with Ignore sender, which no page offers yet.
import { t } from '../i18n.ts';
import { fmtDate, fmtWhen } from '../i18n/dates.ts';
import { Button } from '../ui/atoms/button.ts';
import { Chip } from '../ui/atoms/chip.ts';
import type { Child } from '../ui/dom.ts';
import { Card, CardSection } from '../ui/molecules/card.ts';
import { Segmented } from '../ui/molecules/segmented.ts';
import { partsOfText } from '../../shared/text-parts.ts';
import { MessageText } from '../ui/molecules/message-text.ts';
import { ThreadLeaving } from '../ui/molecules/thread-leaving.ts';
import { ThreadFold, ThreadFoot, ThreadMessage, ThreadMessages } from '../ui/molecules/thread-message.ts';
import type { ThreadMessageAction, ThreadMessageRow, ThreadMessageUnfolded } from '../ui/molecules/thread-message.ts';
import { sampleReplyArea } from './samples.ts';

/** When the sample emails were written: two received, then our reply. */
const [FIRST, SECOND, OURS] = ['2026-12-04T09:30:00', '2026-12-07T11:08:00', '2026-12-08T14:05:00'];
const [THEM, US] = [{ name: 'Claire Martin', address: 'claire.martin@client.example' }, { name: 'Saras Support', address: 'support@saras.example' }];

const row = (date: string, sent: boolean, action?: ThreadMessageAction): ThreadMessageRow => ({
  who: (sent ? US : THEM).name, snippet: t(sent ? 'styleguide.sample.reply' : 'styleguide.sample.snippet'), when: fmtDate(date),
  sent, way: t(sent ? 'reading.sent' : 'reading.received'), onClick: () => {}, action,
});

const unfolded = (date: string, sent: boolean, files?: Child): ThreadMessageUnfolded => ({
  address: (sent ? US : THEM).address, when: fmtWhen(date), to: t('reading.to', { to: (sent ? THEM : US).address }), files,
  body: MessageText(partsOfText(t(sent ? 'styleguide.sample.reply' : 'styleguide.sample.body')), t('reading.earlier')),
});

const reply = (pressed: boolean): ThreadMessageAction => ({ icon: 'reply', label: t('reading.reply'), pressed, onClick: () => {} });
const ignore = (): ThreadMessageAction => ({ icon: 'ban', label: t('styleguide.ignoreSender'), onClick: () => {} });

/** Reply or Reply all, in the head of the reply being written: here it goes to all. */
const toAll = (): HTMLElement => Segmented([{ value: 'one', label: t('reading.reply') }, { value: 'all', label: t('reading.replyAll') }], { current: 'all', label: t('composer.addressed'), onChoose: () => {} });

/** The reply being written, under the email it answers: a row that stays as it is, with the reply area as its page. */
const writing = (): HTMLElement => ThreadMessage(
  { who: US.name, snippet: '', when: '', sent: true, glyph: 'pencil', way: t('reading.beingWritten'), control: toAll() },
  { address: t('reading.replyingTo', { name: THEM.name }), when: '', body: sampleReplyArea(), flush: true },
);

/** A draft that waits under the email it answers. */
const waiting = (): HTMLElement => ThreadMessage({
  who: US.name, snippet: t('styleguide.sample.reply'), when: fmtDate(OURS), sent: true, glyph: 'pencil', way: t('reading.draft'),
  state: { label: t('reading.draft'), is: 'draft' }, onClick: () => {}, action: { icon: 'pencil', label: t('reading.resume'), onClick: () => {} },
});

/** A reply sent that has not left yet, under the email it answers: it counts the seconds left, and who sent it may take it back or have it leave at once. Send now shows it hurried, then gone, as a move of its thread does. */
function leaving(): HTMLElement {
  const { state, line, hurried, gone } = ThreadLeaving({ until: Date.now() + 5000, whole: 7000, words: (seconds) => (seconds > 0 ? t('reading.leavingIn', { seconds }) : t('reading.leavingNow')), due: () => {} });
  const decisions = [Button(t('reading.undoSend'), { size: 'small', icon: 'undo' }), Button(t('reading.sendNow'), { variant: 'ghost', size: 'small', icon: 'send', onClick: () => (hurried(t('reading.leavingNow')), setTimeout(() => void gone(t('reading.sent')), 1000)) })];
  return ThreadMessage({ who: US.name, snippet: t('styleguide.sample.reply'), when: '', sent: true, glyph: 'timer', leaving: true, way: t('reading.leaving'), state, line, control: decisions });
}

/** The emails of a thread on their sheet: where a reply is written, then where a thread is sorted. */
export const messagesCard = (): HTMLDivElement =>
  Card({ title: t('styleguide.messages') },
    ThreadMessages(
      ThreadMessage(row(FIRST, false, reply(false))),
      ThreadFold(4, t('reading.folded'), t('reading.unfold', { count: 4 }), () => {}),
      ThreadMessage(row(SECOND, false, reply(true)), unfolded(SECOND, false, Chip(t('styleguide.sample.file'), { icon: 'paperclip' }))),
      writing(),
      ThreadMessage(row(OURS, true)),
      ThreadMessage(row(OURS, true), unfolded(OURS, true)),
      ThreadMessage(row(SECOND, false, reply(false))),
      waiting(),
      ThreadMessage(row(FIRST, false)),
      leaving(),
      ThreadFoot(Button(t('reading.reply'), { icon: 'reply' }), Button(t('reading.replyAll'), { icon: 'reply-all' })),
    ),
    CardSection(t('styleguide.messagesToSort'), ThreadMessages(
      ThreadMessage(row(FIRST, false, ignore())),
      ThreadMessage(row(SECOND, false, ignore()), unfolded(SECOND, false)),
    )),
  );
