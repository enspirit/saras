// The AI's help with a reply, always optional: check typos, improve the style, or write the
// reply with one of the organisation's prompts. A new email gets the first two: the prompts say how an email received is
// answered, and it answers none.

import type { EmailWithItsReply } from '../../shared/email.ts';
import type { Prompt } from '../../shared/prompt.ts';
import type { Proposal } from '../../shared/reply.ts';
import { checkTypos, improveStyle, writeWithPrompt } from '../api/replying.ts';
import { t, tRich } from '../i18n.ts';
import { ActionButton, busy } from './actions.ts';
import { doneBy, showProposal } from './reply-in-progress.ts';
import type { ReplyInProgress } from './reply-in-progress.ts';
import { isAdmin, me } from '../session.ts';
import { Button } from '../ui/atoms/button.ts';
import { Notice } from '../ui/atoms/notice.ts';
import { Link } from '../ui/atoms/text.ts';
import { AiHelp, AiHelpOff } from '../ui/molecules/ai-help.ts';
import { AiNote } from '../ui/molecules/ai-note.ts';
import { PromptPick } from '../ui/molecules/prompt-pick.ts';
import type { RichEditorHandle } from '../ui/molecules/rich-editor.ts';
import { run } from '../operation.ts';

/** A kind of help: what is written goes in, a proposal comes back. */
type Help = (emailId: number | null, html: string) => Promise<Proposal>;

/** The choice of the prompt to write with, on the one the AI suggested or last used; none without prompts. */
function promptPick(email: EmailWithItsReply, prompts: Prompt[]) {
  const suggested = email.suggestedPromptId;
  if (!prompts.length) return null;
  return PromptPick({
    label: t('composer.applyPrompt'),
    selectLabel: t('composer.prompt'),
    title: t('composer.applyPromptTitle'),
    options: prompts.map((p) => ({ value: p.id, label: p.name, selected: p.id === (email.proposal?.promptId ?? suggested) })),
    suggested: suggested ? { value: suggested, label: t('composer.suggestedTag') } : undefined,
  });
}

/** Asks for one kind of help with what is written, and shows the proposal in its place. */
const asking = (reply: ReplyInProgress, help: Help) => async (): Promise<void> => {
  const html = reply.editor.getHtml();
  showProposal(reply, await help(reply.email.id, html), html);
};

/** Said in place of the prompts when the organisation has none: where to add one, to who can. */
const noPrompt = (): HTMLElement =>
  Notice('warn', isAdmin() ? tRich('composer.noPromptAdmin', {}, { link: (label) => Link(label, '#/prompts') }) : t('composer.noPrompt'));

/** The organisation chose that the AI never writes: no help of it is offered, nor said to be missing (decision 0087). */
const noAi = (): boolean => me().organization.writing === 'never';

/** While the organisation has no AI key: what the AI will do, and who can set it up. */
const aiNotSetUp = (): HTMLDivElement => AiHelpOff({
  title: t('composer.noAiTitle'),
  text: [t('composer.noAiText'), ' ', isAdmin() ? tRich('composer.noAiSetUp', {}, { link: (label) => Link(label, '#/settings/ai') }) : t('composer.noAiAsk')],
});

/** What each says it sends: a reply's, that the email received is not sent; a new email's, that only its text is, since it answers none. */
const replySays = (): { typos: string; style: string } => ({ typos: t('composer.typosTitle'), style: t('composer.styleTitle') });
const newEmailSays = (): { typos: string; style: string } => ({ typos: t('newEmail.typosTitle'), style: t('newEmail.styleTitle') });

/** CheckTypos and ImproveStyle, a button each: `ask` says what asking for one does, `says` what each says it sends. */
const typosAndStyle = (ask: (help: Help) => () => Promise<void>, says = replySays()): HTMLElement[] => [
  ActionButton(t('composer.typos'), t('composer.working'), ask((emailId, html) => run(checkTypos, emailId, html)), { variant: 'ai', size: 'small', icon: 'spell-check', title: says.typos }),
  ActionButton(t('composer.style'), t('composer.working'), ask((emailId, html) => run(improveStyle, emailId, html)), { variant: 'ai', size: 'small', icon: 'pen-line', title: says.style }),
];

/** What is written of a new email, replaced: by what the AI answered, which a note says with the way back; or by what it was before. */
function replaced(editor: RichEditorHandle, html: string, changed: () => void, said?: string): void {
  const before = editor.getHtml();
  editor.setHtml(html);
  const undo = Button(t('composer.undo'), { variant: 'ghost', size: 'small', icon: 'undo', onClick: () => replaced(editor, before, changed) });
  editor.setProposal(said ? AiNote(said, undo) : null);
  changed();
}

/** The help with a new email: what is written is corrected or improved where it stands, what was done is said above it, and undone there. */
export function newEmailHelp(editor: RichEditorHandle, changed: () => void): HTMLDivElement | null {
  if (noAi()) return null;
  if (!me().hasKey) return aiNotSetUp();
  const ask = (help: Help) => async (): Promise<void> => {
    const proposal = await help(null, editor.getHtml());
    replaced(editor, proposal.html, changed, doneBy(proposal));
  };
  return AiHelp({ label: t('composer.help'), note: t('newEmail.helpNote') }, ...typosAndStyle(ask, newEmailSays()));
}

/** The three kinds of help, as equals, each asked for with what is written at that moment. */
export function replyHelp(reply: ReplyInProgress, prompts: Prompt[]): HTMLDivElement | null {
  if (noAi()) return null;
  if (!me().hasKey) return aiNotSetUp();
  const pick = promptPick(reply.email, prompts);
  const [typos, style] = typosAndStyle((help) => asking(reply, help));
  const withPrompt: Help = (_emailId, html) => run(writeWithPrompt, reply.email.id, html, Number(pick?.select.value));
  pick?.button.addEventListener('click', busy(pick.button, t('composer.working'), asking(reply, withPrompt)));
  return AiHelp({ label: t('composer.help'), note: t('composer.helpNote') }, typos, style, pick ? pick.element : noPrompt());
}
