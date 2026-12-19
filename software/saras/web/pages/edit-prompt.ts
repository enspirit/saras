// Writing a prompt, a ready reply, new or existing: its name, when to use it, its text, its instructions, the emails it suits.

import type { Attribute } from '../../shared/attribute.ts';
import type { Prompt } from '../../shared/prompt.ts';
import { readAttributes } from '../api/attributes.ts';
import { createPrompt, editPrompt } from '../api/prompts.ts';
import type { PromptContent } from '../api/prompts.ts';
import { t } from '../i18n.ts';
import { showPage } from '../navigation.ts';
import { SubmitForm, notify } from './actions.ts';
import { attributeConditions } from './attribute-conditions.ts';
import { blanksGuide } from './blanks-guide.ts';
import { shell } from './shell.ts';
import { Button } from '../ui/atoms/button.ts';
import { Input, Textarea } from '../ui/atoms/input.ts';
import { Text } from '../ui/atoms/text.ts';
import type { Child } from '../ui/dom.ts';
import { CardSection } from '../ui/molecules/card.ts';
import { Block, Field } from '../ui/molecules/field.ts';
import { Actions } from '../ui/molecules/form.ts';
import { PageHeader } from '../ui/molecules/page-header.ts';
import { SplitPanel } from '../ui/molecules/split-panel.ts';
import { Page } from '../ui/organisms/page.ts';
import { run } from '../operation.ts';
import { me } from '../session.ts';

export interface PromptFields {
  name: HTMLInputElement;
  /** The text of the reply, where a blank is put from beside the form. */
  text: HTMLTextAreaElement;
  /** The fields under their labels, in the order of the form. */
  fields: Child[];
  /** What was written, as the server expects it. */
  content(): PromptContent;
}

/**
 * The fields of a prompt, filled with `prompt` when there is one. `rows` is the height of the
 * instructions. With the organisation's `attributes`, the emails the prompt suits can be said;
 * without, what it had is kept.
 */
export function promptFields(prompt: Prompt | null | undefined, rows: number, attributes?: Attribute[]): PromptFields {
  const suits = attributes && attributeConditions(prompt?.affinity ?? {}, attributes, t('prompts.suitsAny'));
  const name = Input({ required: true, value: prompt?.name || '' });
  const description = Input({ value: prompt?.description || '' });
  const text = Textarea({ rows, value: prompt?.text || '' });
  const system = Textarea({ rows: Math.ceil(rows / 2), value: prompt?.systemPrompt || '' });
  return {
    name,
    text,
    fields: [
      Field(t('prompts.name'), name),
      Field(t('prompts.when'), description, { hint: t('prompts.whenHint') }),
      Field(t('prompts.text'), text, { hint: t('prompts.textHint') }),
      Field(t('prompts.instructions'), system, { hint: me().organization.writing === 'never' ? t('prompts.instructionsUnused') : t('prompts.instructionsHint') }),
      suits && CardSection(t('prompts.suits'), Block(Text({ muted: true, small: true }, t('prompts.suitsHint'))), suits.element),
    ],
    content: () => ({ name: name.value, description: description.value, text: text.value, systemPrompt: system.value, affinity: suits ? suits.values() : (prompt?.affinity ?? {}) }),
  };
}

/** Back to the list of prompts. */
const backToPrompts = (): void => void (location.hash === '#/prompts' ? showPage() : (location.hash = '#/prompts'));

/** CreatePrompt or EditPrompt, then back to the list. */
function promptForm(prompt: Prompt | null, { fields, content }: PromptFields): HTMLFormElement {
  const save = Button(prompt ? t('common.save') : t('prompts.create'), { variant: 'primary', type: 'submit' });
  return SubmitForm(save, '…', async () => {
    await (prompt ? run(editPrompt, prompt.id, content()) : run(createPrompt, content()));
    notify(t('prompts.saved'));
    backToPrompts();
  },
    fields,
    Actions(save, Button(t('common.cancel'), { onClick: backToPrompts })),
  );
}

/** The page of one prompt being written: `prompt` is the existing one, or null for a new one. */
export async function editPromptPage(prompt: Prompt | null): Promise<void> {
  const written = promptFields(prompt, 9, await readAttributes());
  const form = promptForm(prompt, written);
  shell(Page(
    PageHeader({ title: prompt ? t('prompts.edit') : t('prompts.new'), crumbs: [{ label: t('prompts.title'), href: '#/prompts' }] }),
    SplitPanel(form, blanksGuide(written.text)),
  ));
  written.name.focus();
}
