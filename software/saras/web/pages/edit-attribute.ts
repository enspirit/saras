// Making an attribute, or changing one: what it is, its values and their colours. Members give
// an email its values, by hand.

import { ATTRIBUTE_KINDS, VALUE_COLORS } from '../../shared/attribute.ts';
import type { Attribute, AttributeGiven, AttributeKind, ValueColor } from '../../shared/attribute.ts';
import { createAttribute, deleteAttribute, editAttribute, readAttributes } from '../api/attributes.ts';
import { t } from '../i18n.ts';
import { ActionButton, confirmAction, guard, SubmitForm, notify } from './actions.ts';
import { attributeName, valueLabel } from './attribute-names.ts';
import { shell } from './shell.ts';
import { Button, ButtonLink } from '../ui/atoms/button.ts';
import type { Child } from '../ui/dom.ts';
import { Input, Select } from '../ui/atoms/input.ts';
import { Card } from '../ui/molecules/card.ts';
import { Field } from '../ui/molecules/field.ts';
import { Actions } from '../ui/molecules/form.ts';
import { PageHeader } from '../ui/molecules/page-header.ts';
import { ValueEditor } from '../ui/molecules/value-editor.ts';
import type { ValueEditorHandle } from '../ui/molecules/value-editor.ts';
import { Page } from '../ui/organisms/page.ts';
import { run } from '../operation.ts';
import { me } from '../session.ts';
import { workflowChoice } from './workflow-choice.ts';

const KIND_LABEL: Record<AttributeKind, string> = { choice: 'attributes.kindChoice', member: 'attributes.kindMember' };

const COLOR_NAME: Record<ValueColor, string> = { grey: 'attributes.color.grey', red: 'attributes.color.red', orange: 'attributes.color.orange', yellow: 'attributes.color.yellow', green: 'attributes.color.green', blue: 'attributes.color.blue', purple: 'attributes.color.purple', sky: 'attributes.color.sky', teal: 'attributes.color.teal', brown: 'attributes.color.brown' };

interface AttributeFields {
  name: HTMLInputElement;
  kind: HTMLSelectElement;
  values: ValueEditorHandle;
}

/** The values of a choice, to type and colour; those of the pre-configured attribute only change colour. */
const valuesField = (attribute: Attribute | null): ValueEditorHandle => ValueEditor({
  values: attribute?.kind === 'choice' ? attribute.values.map((value) => ({ key: value.key, label: valueLabel(attribute, value), color: value.color ?? 'grey' })) : [],
  colors: VALUE_COLORS,
  fixed: attribute?.system,
  placeholder: t('attributes.addValue'),
  colorLabel: (label) => t('attributes.colorOf', { label }),
  colorName: (color) => t(COLOR_NAME[color]),
  removeLabel: (label) => t('attributes.removeValue', { label }),
});

/** Shows `parts` only while `when` holds, looked at again each time `control` changes. */
function shownWhile(control: HTMLElement, when: () => boolean, parts: HTMLElement[]): void {
  const show = (): void => parts.forEach((part) => (part.hidden = !when()));
  control.addEventListener('change', show);
  show();
}

/** The fields. Of the pre-configured attribute only the colours of its values can be changed. */
const attributeFields = (attribute: Attribute | null): AttributeFields => ({
  name: Input({ required: true, maxLength: 60, value: attribute ? attributeName(attribute) : '', disabled: attribute?.system }),
  kind: Select(ATTRIBUTE_KINDS.map((kind) => ({ value: kind, label: t(KIND_LABEL[kind]), selected: attribute?.kind === kind })), { disabled: attribute?.system }),
  values: valuesField(attribute),
});

const written = (f: AttributeFields): AttributeGiven => ({ name: f.name.value, kind: f.kind.value as AttributeKind, values: f.values.values() });

/** DeleteAttribute, once confirmed. */
const deleteButton = (attribute: Attribute): HTMLButtonElement => ActionButton(t('attributes.delete'), '…', async () => {
  if (!(await confirmAction(t('attributes.confirmDelete', { name: attribute.name }), t('attributes.delete')))) return;
  await run(deleteAttribute, attribute.key);
  location.hash = '#/attributes';
}, { variant: 'danger' });

/** What is asked of an attribute, in the order of the form. The values of a "member" attribute are the members: nothing to type. */
function askedOf(attribute: Attribute | null, f: AttributeFields): Child[] {
  const values = Field(t('attributes.values'), f.values.element, { group: true, hint: t(attribute?.system ? 'attributes.colorsHint' : 'attributes.valuesHint') });
  shownWhile(f.kind, () => f.kind.value !== 'member', [values]);
  return [Field(t('attributes.name'), f.name, { hint: attribute?.system && t('attributes.fixed') }), Field(t('attributes.kind'), f.kind), values];
}

/** CreateAttribute or EditAttribute, then back to the list. */
function attributeForm(attribute: Attribute | null): HTMLFormElement {
  const f = attributeFields(attribute);
  const save = Button(attribute ? t('common.save') : t('attributes.create'), { variant: 'primary', type: 'submit' });
  return SubmitForm(save, '…', async () => {
    await (attribute ? run(editAttribute, attribute.key, written(f)) : run(createAttribute, written(f)));
    notify(t('attributes.saved'));
    location.hash = '#/attributes';
  },
    Card({ form: true }, askedOf(attribute, f)),
    Actions(save, ButtonLink(t('common.cancel'), { href: '#/attributes' }), attribute && !attribute.system && deleteButton(attribute)),
  );
}

/** The form for a new attribute, or with `key` for one of the organisation's. "Stands in" is said in the words of the workflow, chosen above its form (decision 0129). */
export const editAttributePage = guard(async (key: string | null) => {
  const attribute = (await readAttributes()).find((a) => a.key === key) ?? null;
  shell(Page(
    PageHeader({ title: attribute ? t('attributes.editTitle', { name: attributeName(attribute) }) : t('attributes.newTitle'), crumbs: [{ label: t('attributes.title'), href: '#/attributes' }] }),
    attribute?.system && Card({ title: t('workflow.choose'), form: true }, workflowChoice(me().organization)),
    attributeForm(attribute),
  ));
});
