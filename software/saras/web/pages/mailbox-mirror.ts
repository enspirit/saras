// What a mailbox does when a thread moves (decision 0091), on the page of the mailbox: three switches, said with the names of the
// steps of the organisation's workflow, and for an IMAP mailbox the folder it archives in. Gmail's switches wait for saras to be
// allowed to change it; Outlook archives in its own Archive folder.

import type { MailFolder, Mailbox } from '../../shared/mailbox.ts';
import { STEPS } from '../../shared/workflow.ts';
import type { StepKind } from '../../shared/workflow.ts';
import { chooseMailboxMirror, readFolders } from '../api/mailboxes.ts';
import { t } from '../i18n.ts';
import { run } from '../operation.ts';
import { SubmitForm, toast } from './actions.ts';
import { nameOfStep } from './marks.ts';
import { Button } from '../ui/atoms/button.ts';
import { Checkbox, Select } from '../ui/atoms/input.ts';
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
  const [read, archive, back] = [Checkbox({ checked: mailbox.mirror.read }), Checkbox({ checked: mailbox.mirror.archive }), Checkbox({ checked: mailbox.mirror.back })];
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
    folder ? Field(t('mailboxes.mirrorArchiveFolder'), folder, { hint: t('mailboxes.mirrorArchiveFolderHint') }) : Block(Text({ muted: true, small: true }, t('mailboxes.mirrorOwnArchive'))),
    Actions(save));
}

/** The card: the switches, or for Gmail why there are none yet. */
export async function mirrorCard(mailbox: Mailbox): Promise<HTMLDivElement> {
  if (mailbox.kind === 'google') return Card({ title: t('mailboxes.mirrorTitle'), form: true }, Block(Text({ muted: true }, t('mailboxes.mirrorGmailLater'))));
  const folders = mailbox.kind === 'imap' ? await readFolders(mailbox.id).catch(() => []) : null;
  return Card({ title: t('mailboxes.mirrorTitle'), form: true }, Block(Text({ muted: true }, t('mailboxes.mirrorIntro'))), switchesForm(mailbox, folders));
}
