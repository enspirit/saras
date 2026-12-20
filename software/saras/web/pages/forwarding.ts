// Forwarding an email (decision 0092): Forward, on an email unfolded, begins a new email on the board it is read from, which
// says what its subject, its text (forwarded.ts) and its files are, then opens it, to say whom it goes to and a word above.
// Nothing is asked of the server that a new email does not ask: it is kept as a draft, and each file of the email is read
// again from its mailbox and attached to it, one after the other, as a member attaches theirs. A file that does not come
// is named, and the new email opens without it.

import type { Attachment, EmailWithItsReply } from '../../shared/email.ts';
import type { Mailbox } from '../../shared/mailbox.ts';
import { attachFileToNewEmail, saveNewEmailAsDraft } from '../api/composing.ts';
import type { NewEmailWritten } from '../api/composing.ts';
import { readAttachedFile } from '../api/emails.ts';
import { isSignedOut } from '../api.ts';
import { t } from '../i18n.ts';
import { fmtFull } from '../i18n/dates.ts';
import { run } from '../operation.ts';
import { ActionButton, messageOf, notify } from './actions.ts';
import type { MenuChoice } from '../ui/molecules/menu.ts';
import { forwardedHtml, forwardSubject } from './forwarded.ts';
import type { BegunWith } from './new-email-context.ts';
import { showAt } from './thread-shown.ts';
import { smallScreen } from '../navigation.ts';

/** Where a forward is written, which the board it is read from says: what a new email begins with there, its address, and the mailboxes the member may write from. */
export interface Forwarding {
  begins: BegunWith;
  at: (id: number) => string;
  mailboxes: Mailbox[];
}

const words = () => ({ line: t('forward.line'), from: t('forward.from'), date: t('forward.date'), subject: t('forward.subject'), to: t('forward.to'), cc: t('forward.cc') });

/** The mailbox a forward leaves from: the one the email is in, when the member may write from it; else the one the board says. */
const mailboxOf = (email: EmailWithItsReply, { begins, mailboxes }: Forwarding): number =>
  mailboxes.find((mailbox) => mailbox.email.toLowerCase() === email.mailbox.toLowerCase())?.id ?? begins.mailboxId;

/** The new email a forward begins with: nobody to write to yet. */
const writtenFor = (email: EmailWithItsReply, where: Forwarding): NewEmailWritten => ({
  mailboxId: mailboxOf(email, where),
  subject: forwardSubject(email.subject),
  html: forwardedHtml({ ...email, when: fmtFull(email.date) }, words()),
  ...{ to: [], cc: [], bcc: [] },
  step: where.begins.step,
  attributes: where.begins.attributes,
});

const nameOf = (file: Attachment): string => file.name || t('forward.unnamedFile');

/** Attaches the files of the email to the new email, one after the other. Returns the names of those that did not come. */
async function attachFiles(email: EmailWithItsReply, id: number, { mailboxId, step, attributes }: NewEmailWritten): Promise<string[]> {
  const where = { mailboxId, step, attributes };
  if (!email.attachmentsOpen) return email.attachments.map(nameOf);
  const left: string[] = [];
  for (const [place, file] of email.attachments.entries()) {
    try {
      await run(attachFileToNewEmail, { name: nameOf(file), type: file.type, content: await readAttachedFile(email.id, place) }, id, where);
    } catch (e) {
      if (isSignedOut(e)) throw e;
      left.push(nameOf(file));
    }
  }
  return left;
}

/** Forwards an email: its new email is kept, its files attached, and it opens; what did not come is said. */
async function forward(email: EmailWithItsReply, where: Forwarding): Promise<void> {
  const written = writtenFor(email, where);
  const { id } = await run(saveNewEmailAsDraft, written);
  const left = await attachFiles(email, id, written);
  showAt(where.at(id));
  if (left.length) notify(t('forward.filesLeft', { count: left.length, names: left.join(', ') }), true);
}

/** Forward, on an email unfolded, its icon alone on a phone, where the row has room for one word beside its name: Reply's; none where the member has no mailbox to write from. */
export const forwardButton = (email: EmailWithItsReply, where: Forwarding | undefined): HTMLButtonElement | null =>
  where ? ActionButton(t('reading.forward'), t('reading.forwarding'), () => forward(email, where), { variant: 'tool', icon: 'forward', iconOnly: smallScreen() }) : null;

/** Forward, at the foot of a thread on a phone, beside Reply: it forwards the email Reply answers (decision 0125). */
export const forwardBeside = (email: EmailWithItsReply, where: Forwarding | undefined): HTMLButtonElement | null =>
  where && smallScreen() ? ActionButton(t('reading.forward'), t('reading.forwarding'), () => forward(email, where), { icon: 'forward' }) : null;

/** Forward, as the menu of an email unfolded offers it on a phone, whose row keeps its date at its end (decision 0120). */
export const forwardChoice = (email: EmailWithItsReply, where: Forwarding | undefined): MenuChoice[] =>
  where ? [{ label: t('reading.forward'), icon: 'forward', onPick: () => void forward(email, where).catch((e: unknown) => notify(messageOf(e), true)) }] : [];
