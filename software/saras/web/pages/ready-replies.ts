// Ready replies in the editor (decision 0087): the texts of the organisation's prompts, inserted where
// the cursor is, and the passages in square brackets a reply holds, whoever wrote them, filled in one
// dialog. Nothing of it asks the AI.

import type { Prompt } from '../../shared/prompt.ts';
import { t } from '../i18n.ts';
import { me } from '../session.ts';
import { Button } from '../ui/atoms/button.ts';
import { Icon } from '../ui/atoms/icon.ts';
import { Input } from '../ui/atoms/input.ts';
import { Text } from '../ui/atoms/text.ts';
import { formDialog } from '../ui/molecules/dialog.ts';
import { Block, Field } from '../ui/molecules/field.ts';
import { Menu, MenuAnchor, MenuItem, opening } from '../ui/molecules/menu.ts';
import type { RichEditorHandle } from '../ui/molecules/rich-editor.ts';

const escaped = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** A text as it is kept, as the editor's HTML: a paragraph by blank line, a line break by line. */
export const textAsHtml = (text: string): string =>
  text.trim().split(/\n\s*\n/).map((paragraph) => `<p>${escaped(paragraph.trim()).replace(/\n/g, '<br>')}</p>`).join('');

/** What saras knows without asking: the first name of who wrote, and the member's own name. */
export interface Known {
  sender: string;
  me: string;
}

/** The blanks saras fills by itself, by the words they say in each language. */
const FILLED_BY_ITSELF: Record<string, keyof Known> = { 'first name': 'sender', prénom: 'sender', 'my name': 'me', 'mon nom': 'me' };

/** What a blank is given at once: what saras knows of it, else nothing. */
export const knownValue = (blank: string, known: Known): string => {
  const which = FILLED_BY_ITSELF[blank.slice(1, -1).trim().toLowerCase()];
  return which ? known[which] : '';
};

/** The first word of a name as an email gives it: the first name, as far as saras can tell. */
export const firstNameOf = (name: string): string => name.trim().split(/[\s,]+/)[0] ?? '';

/** The HTML, each blank given its value: one left empty stays as it is. */
export const filled = (html: string, values: Record<string, string>): string =>
  Object.entries(values).filter(([, value]) => value.trim()).reduce((done, [blank, value]) => done.split(escaped(blank)).join(escaped(value.trim())), html);

/** What the dialog of the blanks is told: where they are, what saras knows, and whom to tell once they are filled. */
export interface Blanks {
  editor: RichEditorHandle;
  known: Known;
  changed: () => void;
}

/** Asks for each blank of the text once, those saras knows given already; the text then holds what was typed. */
export async function fillBlanks({ editor, known, changed }: Blanks): Promise<void> {
  const fields = editor.highlights().map((blank) => ({ blank, input: Input({ value: knownValue(blank, known) }) }));
  if (!fields.length) return;
  await formDialog({
    title: t('composer.fillTitle'),
    confirmLabel: t('composer.fill'),
    cancelLabel: t('common.cancel'),
    fields: [Block(Text({ muted: true, small: true }, t('composer.fillHint'))), fields.map(({ blank, input }) => Field(blank, input))],
    submit: async () => {
      editor.setHtml(filled(editor.getHtml(), Object.fromEntries(fields.map(({ blank, input }) => [blank, input.value]))));
      changed();
      return null;
    },
  });
}

/** The button that fills the blanks, beside what says how many are left. */
export const fillButton = (blanks: Blanks): HTMLButtonElement => Button(t('composer.fillIn'), { variant: 'ghost', size: 'small', onClick: () => void fillBlanks(blanks) });

/** Puts the text of a ready reply where the cursor is, then asks for its blanks. */
function insert(prompt: Prompt, blanks: Blanks): void {
  blanks.editor.insertHtml(textAsHtml(prompt.text));
  blanks.editor.focus();
  void fillBlanks(blanks);
}

/** The ready replies that have a text, the one that suits the email first. */
const insertable = (prompts: Prompt[], suggested: number | null | undefined): Prompt[] => {
  const withText = prompts.filter((prompt) => prompt.text.trim());
  return [...withText.filter((p) => p.id === suggested), ...withText.filter((p) => p.id !== suggested)];
};

/** The menu of the toolbar that inserts a ready reply; none when no ready reply has a text. */
export function readyReplies(prompts: Prompt[], blanks: Blanks, suggested?: number | null): HTMLElement | null {
  const offered = insertable(prompts, suggested);
  if (!offered.length) return null;
  const button = Button(t('composer.readyReplies'), { variant: 'tool', icon: 'file-text', trailing: Icon('chevron-down', { size: 'small' }) });
  const rows = (close: () => void): HTMLElement[] => offered.map((prompt) => MenuItem({
    label: prompt.name, hint: prompt.id === suggested ? t('composer.suggestedTag') : undefined, title: prompt.description,
    onPick: () => (close(), insert(prompt, blanks)),
  }));
  return opening(MenuAnchor(button), button, (close) => Menu(rows(close), { label: t('composer.readyReplies') }), 'start');
}

/** What saras knows of a reply to someone, or of a new email, which answers nobody yet. */
export const knownFor = (fromName = ''): Known => ({ sender: firstNameOf(fromName), me: me().name });
