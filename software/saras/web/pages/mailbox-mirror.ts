// What a mailbox does when a thread moves (decision 0091), on the page of the mailbox: three switches, said with the names of the
// steps of the organisation's workflow, and for an IMAP mailbox the folder it archives in. A Gmail mailbox connected before saras
// asked to change it, or whose manager unticked that at Google, has its switches once signed in again there; Outlook archives in its own Archive folder, Gmail takes the folder watched off.

import type { MailFolder, Mailbox } from '../../shared/mailbox.ts';
import { STEPS } from '../../shared/workflow.ts';
import type { StepKind } from '../../shared/workflow.ts';
import { chooseMailboxMirror, hostSignInAddress, readFolders } from '../api/mailboxes.ts';
import { t } from '../i18n.ts';
import { run } from '../operation.ts';
import { SubmitForm, toast } from './actions.ts';
import { nameOfStep } from './marks.ts';
import { Button, ButtonLink } from '../ui/atoms/button.ts';
import { Select, Toggle } from '../ui/atoms/input.ts';
import { Text } from '../ui/atoms/text.ts';
import { Card } from '../ui/molecules/card.ts';
import { Block, CheckField, Field } from '../ui/molecules/field.ts';
import { Actions } from '../ui/molecules/form.ts';

/** The names of the steps of these kinds, as the organisation's workflow says them. */
const namesOf = (...kinds: StepKind[]): string => STEPS.filter((step) => kinds.includes(step.kind)).map((step) => nameOfStep(step.key)).join(t('mailboxes.mirrorOr'));

/** The folders an IMAP mailbox may archive in: all but the one watched, the one it archives in first, else one called so. */
function archiveChoices(mailbox: Mailbox, folders: MailFolder[]): HTMLSelectElement {
  const others = folders.filter((folder) => folder.id !== mailbox.folder);
  const chosen = mailbox.mirror.archiveFolder ?? others.find((folder) => /archiv/i.test(folder.name))?.id;
  return Select(others.map((folder) => ({ value: folder.id, label: folder.name, selected: folder.id === chosen })));
}

/** The switches, and what saves them. */
function switchesForm(mailbox: Mailbox, folders: MailFolder[] | null): HTMLFormElement {
  const [read, archive, back] = [Toggle({ checked: mailbox.mirror.read }), Toggle({ checked: mailbox.mirror.archive }), Toggle({ checked: mailbox.mirror.back })];
  const folder = folders && archiveChoices(mailbox, folders);
  const save = Button(t('common.save'), { variant: 'primary', type: 'submit' });
  const away = namesOf('done', 'sink');
  return SubmitForm(save, '…', async () => {
    await run(chooseMailboxMirror, mailbox.id, { read: read.checked, archive: archive.checked, back: back.checked, archiveFolder: folder?.value || null });
    toast(t('mailboxes.mirrorSaved'));
  },
    CheckField(t('mailboxes.mirrorRead', { step: namesOf('source') }), read),
    CheckField(t('mailboxes.mirrorArchive', { steps: away }), archive),
    CheckField(t('mailboxes.mirrorBack', { steps: away }), back),
    folder ? Field(t('mailboxes.mirrorArchiveFolder'), folder, { hint: t('mailboxes.mirrorArchiveFolderHint') }) : Block(Text({ muted: true, small: true }, t(mailbox.kind === 'google' ? 'mailboxes.mirrorGmailArchive' : 'mailboxes.mirrorOwnArchive'))),
    Actions(save));
}

/** What a mailbox saras may not change shows: what letting it would do, and where the member lets it, at Google. */
const notAllowed = (mailbox: Mailbox): HTMLDivElement =>
  Card({ title: t('mailboxes.mirrorTitle'), form: true },
    Block(Text({ muted: true }, t('mailboxes.mirrorIntro'))),
    Block(Text({}, t('mailboxes.mirrorAllowGmail'))),
    Actions(ButtonLink(t('mailboxes.mirrorAllow'), { href: hostSignInAddress(mailbox.kind, `?renew=${mailbox.id}`), variant: 'primary' })));

/** The card: the switches, or where saras is let change the mailbox first. */
export async function mirrorCard(mailbox: Mailbox): Promise<HTMLDivElement> {
  if (!mailbox.mayChange) return notAllowed(mailbox);
  const folders = mailbox.kind === 'imap' ? await readFolders(mailbox.id).catch(() => []) : null;
  return Card({ title: t('mailboxes.mirrorTitle'), form: true }, Block(Text({ muted: true }, t('mailboxes.mirrorIntro'))), switchesForm(mailbox, folders));
}
