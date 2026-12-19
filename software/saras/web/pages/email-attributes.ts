// The attributes of an email being read, or of a new email being written (decision 0075): the value each has, and a way to set it by hand.

import { STATUS, VALUE_COLORS } from '../../shared/attribute.ts';
import type { Attribute, ValueColor, ValueOfEmail } from '../../shared/attribute.ts';
import type { EmailWithItsReply } from '../../shared/email.ts';
import { editAttribute, setEmailAttribute } from '../api/attributes.ts';
import { t } from '../i18n.ts';
import { isAdmin } from '../session.ts';
import { messageOf, notify } from './actions.ts';
import { attributeName } from './attribute-names.ts';
import { chipFor, chipOf } from './attribute-values.ts';
import type { Child } from '../ui/dom.ts';
import { AttributeBar } from '../ui/molecules/attribute-bar.ts';
import type { AttributeEntry } from '../ui/molecules/attribute-bar.ts';
import { run } from '../operation.ts';
import { smallScreen } from '../navigation.ts';

/** What has values a member gives by hand: an email being read, whose thread they are; a new email being written, whose thread will begin with them. */
export interface Valued {
  attributes: Record<string, ValueOfEmail>;
  /** Gives it a value for an attribute, none when blank: what is asked of the server, when something is. */
  give: (attribute: Attribute, value: string) => Promise<unknown>;
  /** What follows once it has it. */
  after: (attribute: Attribute) => void;
}

/** The value it has for an attribute, if any. */
const valueOf = (email: Valued, attribute: Attribute): ValueOfEmail | undefined => email.attributes[attribute.key];

/** A value given by hand: what is on screen is brought up to date. */
async function setByHand(email: Valued, attribute: Attribute, value: string, shown: () => void): Promise<void> {
  try {
    await email.give(attribute, value);
    if (value) email.attributes[attribute.key] = { value };
    else delete email.attributes[attribute.key];
    shown();
    email.after(attribute);
  } catch (e) {
    notify(messageOf(e), true);
  }
}

/** The colour a new value takes: the first no value has yet, grey once all are taken. */
const nextColor = ({ values }: Attribute): ValueColor => VALUE_COLORS.find((c) => c !== 'grey' && !values.some((v) => v.color === c)) ?? 'grey';

/** EditAttribute, then SetEmailAttribute: a value typed in the menu joins the end of the attribute's values, and this email has it. One it has already is just chosen. */
async function addValue(email: Valued, attribute: Attribute, label: string, shown: () => void): Promise<void> {
  const known = attribute.values.find((v) => v.label.toLowerCase() === label.toLowerCase());
  if (known) return setByHand(email, attribute, known.key, shown);
  try {
    const values = [...attribute.values.map((v) => ({ label: v.label, color: v.color ?? 'grey' })), { label, color: nextColor(attribute) }];
    Object.assign(attribute, await run(editAttribute, attribute.key, { name: attribute.name, kind: attribute.kind, values }));
    // The server keeps so many values and no more: the one typed may not be among those it answers.
    const added = attribute.values.find((v) => v.label === label);
    if (!added) return notify(t('attributes.valueNotAdded', { name: attributeName(attribute) }), true);
    await setByHand(email, attribute, added.key, shown);
  } catch (e) {
    notify(messageOf(e), true);
  }
}

/** Only an administrator adds a value, and only to a choice of the organisation's own. */
const canAddTo = (attribute: Attribute): boolean => isAdmin() && attribute.kind === 'choice' && !attribute.system;

/** One attribute: its value, and its values to choose from. Clearing it is a cross in the menu, which then opens again. */
function entryOf(email: Valued, attribute: Attribute, shown: (open?: string) => void, open?: string): AttributeEntry {
  const has = valueOf(email, attribute);
  const name = attributeName(attribute);
  return {
    name,
    value: has ? chipFor(attribute, has.value) : null,
    clearLabel: t('attributes.clearValue', { name }),
    choices: attribute.values.map((v) => ({ key: v.key, label: chipOf(attribute, v), chosen: has?.value === v.key, tone: attribute.kind === 'member' ? undefined : v.color })),
    onPick: (key) => void setByHand(email, attribute, key, shown),
    onClear: () => void setByHand(email, attribute, '', () => shown(attribute.key)),
    open: open === attribute.key,
    onAdd: canAddTo(attribute) ? (label) => void addValue(email, attribute, label, shown) : undefined,
    addLabel: t('attributes.addValue'),
  };
}

/**
 * Every attribute but where the email stands, which is changed by acting on it; many without a value fold behind one button, which
 * stays as it was pressed while the bar is drawn again. The bar is drawn
 * again after each value set, with the menu of the attribute named open. Whatever answer comes
 * back, and from whichever drawing its menu was, it is the bar on screen that is replaced: a
 * value chosen while a clearing was under way is not shown on a bar that is gone.
 */
export function attributesOf(email: Valued, attributes: Attribute[], aside?: Child): Child {
  const others = attributes.filter((a) => a.key !== STATUS);
  if (!others.length && !aside) return null;
  const fold = { unfolded: false, moreLabel: (hidden: number) => t('attributes.more', { count: hidden }), fewerLabel: t('attributes.fewer'), from: smallScreen() ? 1 : undefined, toggle: () => ((fold.unfolded = !fold.unfolded), shown()) };
  const draw = (open?: string): HTMLElement => AttributeBar(others.map((attribute) => entryOf(email, attribute, shown, open)), t('attributes.ofConversation'), fold, aside);
  const shown = (reopen?: string): void => {
    const next = draw(reopen);
    bar.replaceWith(next);
    bar = next;
  };
  let bar = draw();
  return bar;
}

/** The attributes of an email being read, and what is said of them at the end of the bar. SetEmailAttribute: each value given is its thread's at once, and said. */
export const attributesOfEmail = (email: EmailWithItsReply, attributes: Attribute[], aside?: Child): Child => attributesOf({
  attributes: email.attributes,
  give: (attribute, value) => run(setEmailAttribute, email.id, attribute.key, value || null),
  after: (attribute) => notify(t('attributes.valueSet', { name: attributeName(attribute) })),
}, attributes, aside);
