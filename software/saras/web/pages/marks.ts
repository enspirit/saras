// The workflow of the organisation, as the server gives it with "Stands in": its steps, whether a reply can be written in each, and the
// moves a member makes from each (decision 0041, shared/workflow.ts). The interface adapts to it: it does not know the steps itself.
import { STATUS } from '../../shared/attribute.ts';
import type { Attribute, AttributeValue } from '../../shared/attribute.ts';
import type { IconName } from '../ui/atoms/icon.ts';
import { t } from '../i18n.ts';
import { session } from '../session.ts';
import { valueLabel } from './attribute-names.ts';

/** "Stands in", as the session has it: the workflow. */
export const standsIn = (): Attribute | undefined => session.attributes.find((attribute) => attribute.key === STATUS);

/** The step a key names, as the workflow gives it. */
export const stepOf = (key: string): AttributeValue | undefined => standsIn()?.values.find((value) => value.key === key);

/** The steps one may mark a thread as: every step but the one a reply says, which is no step of a member's choosing. */
export const markableValues = (): AttributeValue[] => (standsIn()?.values ?? []).filter((value) => value.key !== 'sent');

/** The name a step is shown with, in the reader's language. */
export const nameOf = (value: AttributeValue): string => (standsIn() ? valueLabel(standsIn()!, value) : value.label);

/** Whether a reply can be written while a thread stands in this step. */
export const replyableAt = (key: string): boolean => stepOf(key)?.replyable ?? false;

/** The glyph of a step, as the workflow declares it: the interface's own icon names. */
export const iconOf = (key: string): IconName | undefined => stepOf(key)?.icon as IconName | undefined;

/** The moves a step offers, as buttons: where each leads, what the button says in the reader's language, and the glyph of the step it leads to. */
export const movesOf = (key: string): { to: string; label: string; icon?: IconName }[] => (stepOf(key)?.moves ?? []).map(({ to, label }) => ({ to, label: t(label), icon: iconOf(to) }));
