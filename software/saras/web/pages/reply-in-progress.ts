// The reply in progress: what the member writes, what the AI last proposed for it, and what
// surrounds the text to say so. It lives in the page, and whoever keeps it as a draft is told each
// time it changes (keeping-a-draft.ts): the reply area then opens on it as it was left.

import type { EmailWithItsReply } from '../../shared/email.ts';
import type { Proposal, Reply } from '../../shared/reply.ts';
import { knownAddresses } from '../api/emails.ts';
import type { ReplyToHandOver } from '../api/replying.ts';
import { t } from '../i18n.ts';
import { Button } from '../ui/atoms/button.ts';
import { AiNote } from '../ui/molecules/ai-note.ts';
import { Caution } from '../ui/molecules/caution.ts';
import { RecipientField } from '../ui/molecules/recipient-field.ts';
import type { RecipientFieldHandle } from '../ui/molecules/recipient-field.ts';
import { RichEditor } from '../ui/molecules/rich-editor.ts';
import { knownFor } from './blanks.ts';
import { fillButton } from './ready-replies.ts';
import type { Blanks } from './ready-replies.ts';
import type { RichEditorHandle } from '../ui/molecules/rich-editor.ts';

/** A passage in square brackets: what a prompt leaves for the user to complete. */
const TO_COMPLETE = /\[[^[\]\n]{2,80}\]/;

export interface ReplyInProgress {
  email: EmailWithItsReply;
  editor: RichEditorHandle;
  to: RecipientFieldHandle;
  cc: RecipientFieldHandle;
  bcc: RecipientFieldHandle;
  /** What is left to complete, shown next to the actions; replaced each time it changes. */
  caution: HTMLElement;
  /** Puts back what the AI replaced. */
  undo: HTMLButtonElement;
  /** The last thing the AI proposed, to tell whether the user changed it since, and how to say it. */
  proposal: { id: number; action: Proposal['action']; text: string; said: string } | null;
  /** What the editor held before the AI last replaced it, for the user to get it back. */
  before: string | null;
  /** Whether the note above the text already says that the proposal was edited. */
  notedEdited: boolean | null;
  /** Told each time the reply changed, whoever changed it: the member, the AI, or what puts a text back. */
  changed: () => void;
  /** How many files wait to be sent with it: with one, a reply emptied of its text is a draft still. */
  files: () => number;
}

/** What a reply holds besides to whom: its text, and what the AI last did to it. */
export type Held = Pick<ReplyInProgress, 'proposal' | 'before'> & { html: string };

export const heldBy = (reply: ReplyInProgress): Held => ({ html: reply.editor.getHtml(), proposal: reply.proposal, before: reply.before });

/** Puts a reply back as it was held; with nothing held, empties it. */
export function putBack(reply: ReplyInProgress, held: Held = { html: '', proposal: null, before: null }): void {
  Object.assign(reply, { proposal: held.proposal, before: held.before, notedEdited: null });
  reply.editor.setHtml(held.html);
  syncReply(reply);
}

const norm = (s: string): string => s.replace(/\s+/g, ' ').trim();

/** The one editor of the reply area, with the wording of its toolbar; a new email is written in the same, under its own first words. */
export const replyEditor = (placeholder = t('composer.placeholder')): RichEditorHandle => RichEditor({
  placeholder,
  highlight: TO_COMPLETE,
  labels: {
    bold: t('editor.bold'),
    italic: t('editor.italic'),
    underline: t('editor.underline'),
    bullets: t('editor.bullets'),
    numbers: t('editor.numbers'),
    link: t('editor.link'),
    linkPrompt: t('editor.linkPrompt'),
    linkInsert: t('editor.linkInsert'),
    cancel: t('common.cancel'),
    clear: t('editor.clear'),
  },
});

/** Nothing to complete yet: the place where it will be said. */
const quietCaution = (): HTMLElement => {
  const caution = Caution('');
  caution.hidden = true;
  return caution;
};

/** An empty reply to this email, addressed to whoever wrote it. */
export function startReply(email: EmailWithItsReply): ReplyInProgress {
  const removeLabel = (address: string): string => t('composer.removeRecipient', { address });
  const reply: ReplyInProgress = {
    email,
    editor: replyEditor(),
    to: RecipientField({ label: t('composer.to'), values: email.recipients.to, removeLabel, suggest: knownAddresses }),
    cc: RecipientField({ label: t('composer.cc'), removeLabel, suggest: knownAddresses }),
    bcc: RecipientField({ label: t('composer.bcc'), removeLabel, suggest: knownAddresses }),
    caution: quietCaution(),
    undo: Button(t('composer.undo'), { variant: 'ghost', size: 'small', icon: 'undo', onClick: () => putMyTextBack(reply) }),
    proposal: null,
    before: null,
    notedEdited: null,
    changed: () => {},
    files: () => 0,
  };
  reply.editor.onChange(() => syncReply(reply));
  for (const field of [reply.to, reply.cc, reply.bcc]) field.onChange(() => reply.changed());
  return reply;
}

/** PutMyTextBack: the text the AI replaced comes back, and its proposal is forgotten. */
const putMyTextBack = (reply: ReplyInProgress): void => (reply.before === null ? undefined : putBack(reply, { html: reply.before, proposal: null, before: null }));

/** Says above the text what the AI did, and whether it was changed since. */
function noteProposal(reply: ReplyInProgress, edited: boolean): void {
  if (!reply.proposal) {
    reply.editor.setProposal(null);
    reply.notedEdited = null;
  } else if (reply.notedEdited !== edited) {
    reply.notedEdited = edited;
    reply.editor.setProposal(AiNote([reply.proposal.said, edited && ` ${t('composer.editedByYou')}`], reply.before !== null && reply.undo), !edited);
  }
}

/** The blanks of a reply: in its editor, what saras knows of who it answers, and the reply told once they are filled. */
export const blanksOf = (reply: ReplyInProgress): Blanks => ({ editor: reply.editor, known: knownFor(reply.email), changed: () => syncReply(reply) });

/** Brings what surrounds the text in line with it: the AI's note, what is left to complete. */
export function syncReply(reply: ReplyInProgress): void {
  const edited = reply.proposal !== null && norm(reply.editor.getText()) !== norm(reply.proposal.text);
  noteProposal(reply, edited);
  const open = reply.editor.countHighlights();
  const next = Caution(open ? t('composer.toComplete', { count: open }) : '', open > 0 && fillButton(blanksOf(reply)));
  next.hidden = !open;
  reply.caution.replaceWith(next);
  reply.caution = next;
  reply.changed();
}

/** What was done, and by which model: said under a reply, and once a new email was changed. */
export const doneBy = (proposal: Proposal): string => {
  const by = proposal.provider ? t('composer.generatedVia', { model: proposal.model, provider: proposal.provider }) : t('composer.generatedBy', { model: proposal.model });
  return `${{ typos: t('composer.done.typos'), style: t('composer.done.style'), prompt: t('composer.done.prompt') }[proposal.action]} ${by}`;
};

/** Shows a proposal in the editor and remembers it. `replaced` is what it took the place of. */
export function showProposal(reply: ReplyInProgress, proposal: Proposal, replaced: string | null): void {
  reply.before = replaced;
  reply.editor.setHtml(proposal.html);
  reply.proposal = { id: proposal.id, action: proposal.action, text: reply.editor.getText(), said: doneBy(proposal) };
  reply.notedEdited = null;
  syncReply(reply);
}

/** The draft kept for an email: a reply saved and not sent, whose text is still kept. */
export const draftOf = (email: EmailWithItsReply): Reply | null => (email.reply?.mode === 'draft' && (email.reply.finalHtml || email.filesToSend.length) ? email.reply : null);

/** Opens the reply on its draft, as it was left: its text, to whom, and the proposal it started from. */
export function resumeDraft(reply: ReplyInProgress, draft: Reply): void {
  // The proposal first: what it said is what tells whether the draft changed it.
  if (reply.email.proposal) showProposal(reply, reply.email.proposal, null);
  reply.editor.setHtml(draft.finalHtml);
  reply.to.setValues(draft.to);
  reply.cc.setValues(draft.cc);
  reply.bcc.setValues(draft.bcc);
  syncReply(reply);
}

/** The reply as it stands, as the server expects it. */
export const replyToHandOver = (reply: ReplyInProgress): ReplyToHandOver => ({
  proposalId: reply.proposal?.id,
  html: reply.editor.getHtml(),
  to: reply.to.getValues(),
  cc: reply.cc.getValues(),
  bcc: reply.bcc.getValues(),
});
