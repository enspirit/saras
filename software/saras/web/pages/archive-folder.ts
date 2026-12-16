// What the mailbox rules do in a mailbox (decision 0098), on the page of the mailbox: they are written with the rules, and here is
// what they need of the mailbox. An IMAP mailbox names the folder it archives in; Outlook archives in its own Archive folder, Gmail
// takes the folder watched off. A Gmail mailbox connected before saras asked to change it, or whose manager unticked that at
// Google, is asked nothing until its manager signs in again there.

import type { MailFolder, Mailbox } from '../../shared/mailbox.ts';
import { chooseArchiveFolder, hostSignInAddress, readFolders } from '../api/mailboxes.ts';
import { t } from '../i18n.ts';
import { run } from '../operation.ts';
import { SubmitForm, toast } from './actions.ts';
import { Button, ButtonLink } from '../ui/atoms/button.ts';
import { Select } from '../ui/atoms/input.ts';
import { Link, Text } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { Card } from '../ui/molecules/card.ts';
import { Block, Field } from '../ui/molecules/field.ts';
import { Actions } from '../ui/molecules/form.ts';

/** The folders an IMAP mailbox may archive in: none, or any but the one watched; the one it archives in is chosen. */
const archiveChoices = (mailbox: Mailbox, folders: MailFolder[]): HTMLSelectElement => Select([
  { value: '', label: t('mailboxes.archiveNowhere'), selected: mailbox.archiveFolder === null },
  ...folders.filter((folder) => folder.id !== mailbox.folder).map((folder) => ({ value: folder.id, label: folder.name, selected: folder.id === mailbox.archiveFolder })),
]);

/** ChooseArchiveFolder, of an IMAP mailbox. */
function folderForm(mailbox: Mailbox, folders: MailFolder[]): HTMLFormElement {
  const folder = archiveChoices(mailbox, folders);
  const save = Button(t('common.save'), { variant: 'primary', type: 'submit' });
  return SubmitForm(save, '…', async () => {
    await run(chooseArchiveFolder, mailbox.id, folder.value || null);
    toast(t('mailboxes.archiveFolderSaved'));
  }, Field(t('mailboxes.archiveFolder'), folder, { hint: t('mailboxes.archiveFolderHint') }), Actions(save));
}

/** The card, with what it says first: that the rules are written elsewhere, and where. */
const card = (...children: Child[]): HTMLDivElement =>
  Card({ title: t('mailboxes.rulesTitle'), form: true }, Block(Text({ muted: true }, t('mailboxes.rulesIntro'), ' ', Link(t('mailboxes.rulesWhere'), '#/rules'))), ...children);

/** What a mailbox saras may not change shows: what letting it would do, and where the member lets it, at Google. */
const notAllowed = (mailbox: Mailbox): HTMLDivElement =>
  card(Block(Text({}, t('mailboxes.allowGmail'))), Actions(ButtonLink(t('mailboxes.allow'), { href: hostSignInAddress(mailbox.kind, `?renew=${mailbox.id}`), variant: 'primary' })));

/** The card: where an IMAP mailbox archives, how a host does, or where saras is let change the mailbox first. */
export async function mailboxRulesCard(mailbox: Mailbox): Promise<HTMLDivElement> {
  if (!mailbox.mayChange) return notAllowed(mailbox);
  if (mailbox.kind !== 'imap') return card(Block(Text({ muted: true, small: true }, t(mailbox.kind === 'google' ? 'mailboxes.gmailArchive' : 'mailboxes.ownArchive'))));
  return card(folderForm(mailbox, await readFolders(mailbox.id).catch(() => [])));
}
