// What the style guide shows its components with: sample emails, a sample reply area, and
// the toast its buttons answer through.

import { locale, t } from '../i18n.ts';
import { samplePath } from './workflow.ts';
import { fmtWhen } from '../i18n/dates.ts';
import { Badge } from '../ui/atoms/badge.ts';
import { Button, setBusy } from '../ui/atoms/button.ts';
import { AiHelp } from '../ui/molecules/ai-help.ts';
import { AiNote } from '../ui/molecules/ai-note.ts';
import { AttachedFiles, sizeSaid } from '../ui/molecules/attached-files.ts';
import type { AttachedFilesHandle } from '../ui/molecules/attached-files.ts';
import { Caution } from '../ui/molecules/caution.ts';
import { DraftStatus } from '../ui/molecules/draft-status.ts';
import { PromptPick } from '../ui/molecules/prompt-pick.ts';
import { RecipientField } from '../ui/molecules/recipient-field.ts';
import { RecipientLines } from '../ui/molecules/recipient-lines.ts';
import type { EditorLabels } from '../ui/molecules/rich-editor-toolbar.ts';
import { RichEditor } from '../ui/molecules/rich-editor.ts';
import { createToast } from '../ui/molecules/toast.ts';
import { ReadingHeader } from '../ui/organisms/reading.ts';
import { ReplyArea } from '../ui/organisms/reply-area.ts';

export const showToast = createToast(document.getElementById('toast') as HTMLElement);

/** The wording of the editor's toolbar, as the application gives it. */
export const editorLabels = (): EditorLabels => ({ bold: t('editor.bold'), italic: t('editor.italic'), underline: t('editor.underline'), bullets: t('editor.bullets'), numbers: t('editor.numbers'), link: t('editor.link'), linkPrompt: t('editor.linkPrompt'), linkInsert: t('editor.linkInsert'), cancel: t('common.cancel'), clear: t('editor.clear') });

/** A button shown in its busy state. */
export const busyButton = (): HTMLButtonElement => {
  const button = Button(t('styleguide.busy'), { variant: 'primary', icon: 'send' });
  setBusy(button, true);
  return button;
};

/** An editor holding a proposal of the AI, with its note. */
export const proposedEditor = (): HTMLElement => {
  const editor = RichEditor({ labels: editorLabels() });
  editor.setHtml(t('styleguide.sample.rich'));
  editor.setProposal(AiNote(t('styleguide.aiNote'), Button(t('styleguide.undo'), { variant: 'ghost', size: 'small', icon: 'undo', onClick: () => editor.setProposal(null) })));
  return editor.element;
};

/** The head of an open email, with the path of the workflow: where its thread stands, and the way to every other step. */
export const sampleHeader = (): HTMLElement => ReadingHeader({
  subject: t('styleguide.sample.subject'),
  actions: samplePath(),
  sender: { name: 'Claire Martin', address: 'claire@client.example' },
  to: t('reading.to', { to: 'alex@brightwater.example' }),
  attachments: [{ name: 'requirements.pdf', href: '#' }, { name: 'logo.png' }],
  date: new Date(2026, 10, 19, 9, 30).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' }),
});

/** The recipients of a reply, a line each: To, the copies it holds, and Bcc offered at the end of the first line. */
export const sampleRecipients = (): HTMLElement => {
  const removeLabel = (address: string): string => t('composer.removeRecipient', { address });
  const to = RecipientField({ label: t('composer.to'), values: ['claire@client.example'], removeLabel });
  const cc = RecipientField({ label: t('composer.cc'), values: ['paul.novak@client.example'], removeLabel });
  const bcc = RecipientField({ label: t('composer.bcc'), removeLabel });
  return RecipientLines(to, [{ field: cc, offer: t('composer.cc'), title: t('composer.addCc') }, { field: bcc, offer: t('composer.bcc'), title: t('composer.addBcc') }]).element;
};

/** Two files that wait to be sent, with how much they weigh of what a message carries. */
const sampleFiles = (): AttachedFilesHandle => {
  const most = sizeSaid(25 * 1024 * 1024, locale());
  const files = [{ id: 1, name: 'quote-2026.pdf', size: 2_400_000 }, { id: 2, name: 'plan.png', size: 480_000 }];
  return AttachedFiles({ label: t('files.attach'), language: locale(), files, hint: t('files.attachTitle', { most }), total: (bytes) => t('files.total', { size: sizeSaid(bytes, locale()), most }), removeLabel: (name) => t('files.remove', { name }), onPick: () => {}, onRemove: () => {} });
};

/** The reply area with every part showing: recipients, a proposal, the help, the files attached, the actions, how its draft stands and what drops it. */
export const sampleReplyArea = (): HTMLElement => {
  const editor = RichEditor({ labels: editorLabels(), placeholder: t('composer.placeholder'), highlight: /\[[^[\]\n]{2,80}\]/ });
  editor.setHtml(t('styleguide.sample.rich'));
  editor.setProposal(AiNote([t('composer.done.prompt'), ' ', t('composer.editedByYou')], Button(t('composer.undo'), { variant: 'ghost', size: 'small', icon: 'undo' })), false);
  const pick = PromptPick({ label: t('composer.applyPrompt'), selectLabel: t('composer.prompt'), options: [{ value: 1, label: t('styleguide.firstOption'), selected: true }, { value: 2, label: t('styleguide.secondOption') }], suggested: { value: 1, label: t('composer.suggestedTag') } });
  const [status, files] = [DraftStatus(), sampleFiles()];
  status.say('saved', t('composer.draftSaved', { when: fmtWhen(new Date().toISOString()) }));
  return ReplyArea({
    label: t('composer.title'),
    recipients: sampleRecipients(),
    write: editor.element,
    files: files.element,
    help: AiHelp({ label: t('composer.help'), note: t('composer.helpNote') }, Button(t('composer.typos'), { variant: 'ai', size: 'small', icon: 'spell-check' }), Button(t('composer.style'), { variant: 'ai', size: 'small', icon: 'pen-line' }), pick.element),
    actions: [Button(t('composer.send'), { variant: 'primary', icon: 'send' }), files.button, Caution(t('composer.toComplete', { count: 1 })), status.element],
    aside: Button(t('composer.discardDraft'), { variant: 'ghost', icon: 'trash' }),
  });
};
