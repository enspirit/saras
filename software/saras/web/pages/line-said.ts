// How a line of the rules is said in a table, whichever list it is in (sorting-rules.ts, mailbox-cases.ts): who it speaks of, the
// words of the subject, the mailbox it holds for, the steps it names and the values it asks, each as its chip.

import type { Mailbox } from '../../shared/mailbox.ts';
import type { SortingLine, StepNamed } from '../../shared/rule.ts';
import { STEPS, STEP_KINDS, isStep } from '../../shared/workflow.ts';
import { t } from '../i18n.ts';
import { session } from '../session.ts';
import { chipFor } from './attribute-values.ts';
import { nameOfStep, steps } from './marks.ts';
import { Code, Muted } from '../ui/atoms/text.ts';
import { ValueChip, ValueChips } from '../ui/atoms/value-chip.ts';
import type { Child } from '../ui/dom.ts';

/** The mailbox a line holds for, by its address; every mailbox, when it names none. */
export const heldFor = (line: SortingLine, mailboxes: Mailbox[]): Child => (line.mailbox === null ? Muted(t('rules.everyMailbox')) : mailboxes.find((mailbox) => mailbox.id === line.mailbox)?.email ?? '');

/** Who a line speaks of, and what of the email: anyone, and any email, where it names none; newsletters only, or only what a machine sent, where it says so. */
export const who = (line: SortingLine): Child => (line.pattern === null ? Muted(t('rules.anyone')) : Code(line.pattern));
/** Who a line says an email was sent to, named so that it is not read as who wrote. */
export const sentTo = (line: SortingLine): Child => line.sentTo !== null && [Muted(t('rules.sentTo')), ' ', Code(line.sentTo)];
const subjectOf = (line: SortingLine): Child => (line.subject === null ? !line.newsletter && !line.machine && !line.person && !line.files && Muted(t('rules.anySubject')) : line.subject);
export const words = (line: SortingLine): Child => [line.newsletter && ValueChip(t('rules.newsletters'), { small: true }), line.machine && ValueChip(t('rules.machine'), { small: true }), line.person && ValueChip(t('rules.person'), { small: true }), line.files && ValueChip(t('rules.files'), { small: true }), subjectOf(line)];

/** Where a line forwards the email that starts a conversation, in words, which a narrow column wraps; nothing, where it forwards none (decision 0154). */
export const forwards = (line: SortingLine): Child => line.forwardTo && Muted(t('rules.forwardsTo', { address: line.forwardTo }));

/** The steps a line names, in the order of the workflow, then the kinds. */
export const inOrder = (named: StepNamed[]): StepNamed[] => [...STEPS.map(({ key }) => key), ...STEP_KINDS].filter((name) => named.includes(name));

export const nameOf = (named: StepNamed): string => (isStep(named) ? nameOfStep(named) : t('rules.everyStepOfKind', { kind: named }));
const stepChip = (named: StepNamed): Child => ValueChip(nameOf(named), isStep(named) ? { color: steps().find((step) => step.key === named)?.color, small: true } : { plain: true, small: true });
export const stepChips = (named: StepNamed[] | null): Child => inOrder(named ?? []).map(stepChip);

/** The values a line on a stay, or a case, asks its conversation to have, each as its chip; nothing, where it asks none. */
export const having = (line: SortingLine): Child => ValueChips(session.attributes.flatMap((attribute) => (line.having?.[attribute.key] ?? []).map((value) => chipFor(attribute, value))));
