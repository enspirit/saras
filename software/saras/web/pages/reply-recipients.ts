// To whom a reply goes: its recipients, a line each, and the switch that says whether it answers
// the sender alone or everyone the email went to (decision 0056). The switch is for the head of
// the reply's row, where the thread says what is being written.

import { t } from '../i18n.ts';
import { addressedAs, addressedTo } from './reply-addressed.ts';
import type { Named } from './reply-addressed.ts';
import type { ReplyInProgress } from './reply-in-progress.ts';
import type { Child } from '../ui/dom.ts';
import { RecipientLines } from '../ui/molecules/recipient-lines.ts';
import { SegmentedChoice } from '../ui/molecules/segmented.ts';

export interface Addressing {
  /** The lines of the recipients, for the reply area. */
  lines: HTMLElement;
  /** Reply or Reply all, for the head of the reply's row; none when the email went to nobody else. */
  choice: Child;
}

/** The people the email went to besides whom a reply answers. */
const othersOf = (reply: ReplyInProgress): string[] => reply.email.recipientsAll.cc;

const namedIn = (reply: ReplyInProgress): Named => ({ to: reply.to.getValues(), cc: reply.cc.getValues() });

/** Reply, or Reply all, as the member asks for it on the switch: the blind copies stay as they are. */
function address(reply: ReplyInProgress, toAll: boolean): void {
  const { to, cc } = addressedAs(toAll, othersOf(reply), namedIn(reply));
  reply.to.setValues(to);
  reply.cc.setValues(cc);
}

/** The lines of a reply's recipients, as it stands, and its switch, which follows them: it never says what they do not. */
export function addressing(reply: ReplyInProgress): Addressing {
  const lines = RecipientLines(reply.to, [
    { field: reply.cc, offer: t('composer.cc'), title: t('composer.addCc') },
    { field: reply.bcc, offer: t('composer.bcc'), title: t('composer.addBcc') },
  ]);
  if (!othersOf(reply).length) return { lines: lines.element, choice: null };
  const options = [{ value: 'one', label: t('reading.reply') }, { value: 'all', label: t('reading.replyAll') }];
  const follow = (): void => choice.press(addressedTo(othersOf(reply), namedIn(reply)));
  const choose = (to: string): void => (address(reply, to === 'all'), lines.settle(), follow(), reply.changed());
  const choice = SegmentedChoice(options, { label: t('composer.addressed'), small: true, onChoose: choose });
  for (const field of [reply.to, reply.cc]) field.onChange(follow);
  follow();
  return { lines: lines.element, choice: choice.element };
}
