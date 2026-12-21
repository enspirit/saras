// The workflow, as the interface shows it: its steps
// are the software's (shared/workflow.ts, decision 0041); the colours of the steps are the organisation's, which "Stands in" gives.
import { STATUS } from '../../shared/attribute.ts';
import type { Attribute, AttributeValue } from '../../shared/attribute.ts';
import { STEPS, isStep, pathFrom, stepOf } from '../../shared/workflow.ts';
import type { IconName } from '../ui/atoms/icon.ts';
import type { PathEntry } from '../ui/molecules/workflow-path.ts';
import { session } from '../session.ts';
import { valueLabel } from './attribute-names.ts';

/** "Stands in", as the session has it: the steps, in the organisation's colours. */
export const standsIn = (): Attribute | undefined => session.attributes.find((attribute) => attribute.key === STATUS);

/** Every step, as a value of "Stands in": where a member may put a thread. */
export const steps = (): AttributeValue[] => standsIn()?.values ?? STEPS.map(({ key, label, color }) => ({ key, label, color }));

/** The name a step is shown with, in the reader's language. */
export const nameOf = (value: AttributeValue): string => (standsIn() ? valueLabel(standsIn()!, value) : value.label);

/** The name of the step a key names. */
export const nameOfStep = (key: string): string => nameOf(steps().find((value) => value.key === key) ?? { key, label: key });

/** The glyph of a step. */
export const iconOf = (key: string): IconName | undefined => (isStep(key) ? (stepOf(key).icon as IconName) : undefined);

/** The path of a thread that stands in a step: every step of the workflow, under its name and in the organisation's colour. Empty for what is no step. */
export const pathOf = (key: string): PathEntry[] =>
  (isStep(key) ? pathFrom(key) : []).map((step) => ({ ...step, name: nameOfStep(step.key), icon: iconOf(step.key), tone: steps().find((value) => value.key === step.key)?.color }));
