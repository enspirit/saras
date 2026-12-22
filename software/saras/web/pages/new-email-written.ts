// The new email being written, one that answers none (decision 0072): from which mailbox, to whom, its subject, what it says,
// and the step its thread will begin in. It lives in the page, and whoever keeps it as a draft is told each time it changes.

import type { Mailbox } from '../../shared/mailbox.ts';
import type { ValueOfEmail } from '../../shared/attribute.ts';
import type { NewEmail } from '../../shared/new-email.ts';
import type { NewEmailWritten } from '../api/composing.ts';
import { knownAddresses } from '../api/emails.ts';
import { t } from '../i18n.ts';
import type { BegunWith } from './new-email-context.ts';
import { numberFrom } from './new-email-number.ts';
import type { NumberOfNewEmail } from './new-email-number.ts';
import { replyEditor } from './reply-in-progress.ts';
import type { Child } from '../ui/dom.ts';
import { GroupedMenu } from '../ui/molecules/menu.ts';
import { HeadLine, RecipientField, SubjectInput } from '../ui/molecules/recipient-field.ts';
import type { RecipientFieldHandle } from '../ui/molecules/recipient-field.ts';
import { RecipientLines } from '../ui/molecules/recipient-lines.ts';
import type { RichEditorHandle } from '../ui/molecules/rich-editor.ts';
import { Slot } from '../ui/atoms/slot.ts';

export interface NewEmailWriting {
  /** Its number, once the server keeps something of it. */
  number: NumberOfNewEmail;
  mailboxes: Mailbox[];
  /** The mailbox it leaves from. */
  mailboxId: number;
  subject: HTMLInputElement;
  editor: RichEditorHandle;
  to: RecipientFieldHandle;
  cc: RecipientFieldHandle;
  bcc: RecipientFieldHandle;
  /** The step its thread begins in. */
  step: string;
  /** The values its thread begins with: those of the board it is written on. */
  attributes: Record<string, ValueOfEmail>;
  /** Told each time it changed. */
  changed: () => void;
  /** How many files wait to be sent with it: with one, it is a draft whatever is written of it. */
  files: () => number;
}

/** The new email as it stands, as the server expects it. */
export const writtenIn = (w: NewEmailWriting): NewEmailWritten => ({
  id: w.number.known(),
  mailboxId: w.mailboxId,
  subject: w.subject.value.trim(),
  html: w.editor.getHtml(),
  to: w.to.getValues(),
  cc: w.cc.getValues(),
  bcc: w.bcc.getValues(),
  step: w.step,
  attributes: w.attributes,
});

/** Whether nothing at all is written of it: no subject, no text, nobody. */
export const isBlank = ({ subject, html, to, cc, bcc }: Omit<NewEmailWritten, 'id'>): boolean => !subject && !html && ![...to, ...cc, ...bcc].length;

const recipients = (label: string, values: string[] = []): RecipientFieldHandle =>
  RecipientField({ label, values, removeLabel: (address) => t('composer.removeRecipient', { address }), suggest: knownAddresses });

/** A new email as it opens: on the draft the member kept, else empty, with what the board it is written on says of it (new-email-context.ts). `numbered` is told the number it gets. */
export function startWriting(draft: NewEmail | null, mailboxes: Mailbox[], { step, mailboxId, attributes }: BegunWith, numbered: (id: number | undefined) => void): NewEmailWriting {
  const w: NewEmailWriting = {
    number: numberFrom(draft?.id, numbered),
    mailboxes,
    mailboxId,
    attributes,
    subject: SubjectInput(t('newEmail.subject'), draft?.subject),
    editor: replyEditor(t('newEmail.placeholder')),
    to: recipients(t('composer.to'), draft?.to),
    cc: recipients(t('composer.cc'), draft?.cc),
    bcc: recipients(t('composer.bcc'), draft?.bcc),
    step,
    ...{ changed: () => {}, files: () => 0 },
  };
  if (draft) w.editor.setHtml(draft.html);
  w.editor.onChange(() => w.changed());
  w.subject.addEventListener('input', () => w.changed());
  for (const field of [w.to, w.cc, w.bcc]) field.onChange(() => w.changed());
  return w;
}

/** The mailbox it leaves from, on its line: its address alone when the member has one mailbox, else a menu of those they may use. */
function fromLine(w: NewEmailWriting): Child {
  const addressOf = (id: number): string => w.mailboxes.find((mailbox) => mailbox.id === id)?.email ?? '';
  if (w.mailboxes.length < 2) return HeadLine(t('newEmail.from'), addressOf(w.mailboxId));
  const slot = Slot();
  const choices = (): { label: string; current: boolean; onPick: () => void }[] => w.mailboxes.map(({ id, email }) => ({ label: email, current: id === w.mailboxId, onPick: () => pick(id) }));
  const show = (): void => slot.show(GroupedMenu(addressOf(w.mailboxId), [{ title: t('newEmail.fromWhich'), choices: choices() }], { variant: 'ghost' }));
  const pick = (id: number): void => ((w.mailboxId = id), show(), w.changed());
  show();
  return HeadLine(t('newEmail.from'), slot.element);
}

/** The head of a new email, a line each: the mailbox it leaves from, to whom, in copy and in blind copy when asked, then its subject. */
export const headOf = (w: NewEmailWriting): HTMLElement =>
  RecipientLines(w.to, [
    { field: w.cc, offer: t('composer.cc'), title: t('composer.addCc') },
    { field: w.bcc, offer: t('composer.bcc'), title: t('composer.addBcc') },
  ], { before: fromLine(w), after: HeadLine(t('newEmail.subject'), w.subject) }).element;
