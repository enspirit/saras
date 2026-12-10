// The path of the workflow in the style guide: the steps as the software names them, for a thread that stands in one of them.
import { pathFrom, stepOf } from '../../shared/workflow.ts';
import type { StepKey } from '../../shared/workflow.ts';
import { t } from '../i18n.ts';
import type { IconName } from '../ui/atoms/icon.ts';
import { WorkflowPath } from '../ui/molecules/workflow-path.ts';
import type { PathEntry } from '../ui/molecules/workflow-path.ts';

/** A step of the path as the style guide shows it: under the name and in the colour the workflow starts with. */
const entryOf = (step: ReturnType<typeof pathFrom>[number]): PathEntry =>
  ({ ...step, name: stepOf(step.key).label, icon: stepOf(step.key).icon as IconName, tone: stepOf(step.key).color, move: step.move && t(step.move) });

/** The path of a thread that stands in a step: a line where the page gives it room, the step alone otherwise. A move does nothing here. */
export const samplePath = (key: StepKey = 'sent'): HTMLDivElement => WorkflowPath({
  steps: pathFrom(key).map(entryOf),
  label: t('attributes.status'),
  menuLabel: t('workflow.everyStep'),
  groups: { back: t('workflow.goBack'), forward: t('workflow.moveForward'), other: t('workflow.otherSteps') },
  onMove: () => {},
});
