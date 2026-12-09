// The emails of a thread in the style guide, as its card says them: folded and unfolded, received
// and sent, with Reply where a reply is written, pressed on the email the reply area answers;
// then where a thread is sorted, with Ignore sender, which no page offers yet.
import { t } from '../i18n.ts';
import { fmtDate, fmtWhen } from '../i18n/dates.ts';
import { Chip } from '../ui/atoms/chip.ts';
import type { Child } from '../ui/dom.ts';
import { Card, CardSection } from '../ui/molecules/card.ts';
import { MessageText } from '../ui/molecules/message-text.ts';
import { ThreadMessage, ThreadMessages } from '../ui/molecules/thread-message.ts';
import type { ThreadMessageAction, ThreadMessageRow, ThreadMessageUnfolded } from '../ui/molecules/thread-message.ts';

/** When the sample emails were written: two received, then our reply. */
const [FIRST, SECOND, OURS] = ['2026-12-04T09:30:00', '2026-12-07T11:08:00', '2026-12-08T14:05:00'];
const [THEM, US] = [{ name: 'Claire Martin', address: 'claire.martin@client.example' }, { name: 'Saras Support', address: 'support@saras.example' }];

const row = (date: string, sent: boolean, action?: ThreadMessageAction): ThreadMessageRow => ({
  who: (sent ? US : THEM).name, snippet: t(sent ? 'styleguide.sample.reply' : 'styleguide.sample.snippet'), when: fmtDate(date),
  sent, way: t(sent ? 'reading.sent' : 'reading.received'), onClick: () => {}, action,
});

const unfolded = (date: string, sent: boolean, files?: Child): ThreadMessageUnfolded => ({
  address: (sent ? US : THEM).address, when: fmtWhen(date), to: t('reading.to', { to: (sent ? THEM : US).address }), files,
  body: MessageText(t(sent ? 'styleguide.sample.reply' : 'styleguide.sample.body'), t('reading.earlier')),
});

const reply = (pressed: boolean): ThreadMessageAction => ({ icon: 'reply', label: t('reading.reply'), pressed, onClick: () => {} });
const ignore = (): ThreadMessageAction => ({ icon: 'ban', label: t('styleguide.ignoreSender'), onClick: () => {} });

/** The emails of a thread on their sheet: where a reply is written, then where a thread is sorted. */
export const messagesCard = (): HTMLDivElement =>
  Card({ title: t('styleguide.messages') },
    ThreadMessages(
      ThreadMessage(row(FIRST, false, reply(false))),
      ThreadMessage(row(SECOND, false, reply(true)), unfolded(SECOND, false, Chip(t('styleguide.sample.file'), { icon: 'paperclip' }))),
      ThreadMessage(row(OURS, true)),
      ThreadMessage(row(OURS, true), unfolded(OURS, true)),
    ),
    CardSection(t('styleguide.messagesToSort'), ThreadMessages(
      ThreadMessage(row(FIRST, false, ignore())),
      ThreadMessage(row(SECOND, false, ignore()), unfolded(SECOND, false)),
    )),
  );
