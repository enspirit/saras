// The workflow of the organisation, chosen on the attribute "Stands in" (decisions 0066, 0129): the workflows saras offers, each under
// its name with its steps in its own words. The steps are the same under each; those that put a thread away are said last, in parentheses.
import { chooseWorkflow } from '../api/settings.ts';
import { t, tIn } from '../i18n.ts';
import { showPage } from '../navigation.ts';
import { run } from '../operation.ts';
import { dialectOf, refreshMe } from '../session.ts';
import type { Organization } from '../../shared/organization.ts';
import { SINKS, STEPS, WORKFLOWS, onPath } from '../../shared/workflow.ts';
import type { Step, WorkflowKey } from '../../shared/workflow.ts';
import { Choices } from '../ui/molecules/choices.ts';
import { messageOf, notify } from './actions.ts';

/** The steps of a workflow, as it names them: those the path of a thread shows, then, in parentheses, those that put a thread away. */
export function stepsIn(workflow: WorkflowKey): string {
  const named = (steps: Step[]): string => steps.map((step) => tIn(dialectOf(workflow), `box.${step.key}.label`)).join(' · ');
  return t('workflow.stepsAndAway', { path: named(STEPS.filter(onPath)), away: named(SINKS) });
}

/** ChooseWorkflow: who is signed in is read again, which says the workflow, and the page is shown in its words. Refused, it is said. */
async function choose(workflow: WorkflowKey): Promise<void> {
  try {
    await run(chooseWorkflow, workflow);
    await refreshMe();
    notify(t('settings.saved'));
  } catch (e) {
    notify(messageOf(e), true);
  }
  showPage();
}

/** The workflows, one chosen, one under another: choosing another applies it at once. */
export const workflowChoice = (org: Organization): HTMLFieldSetElement => Choices({
  legend: t('workflow.chooseAbout'),
  name: 'workflow',
  rows: true,
  value: org.workflow,
  options: WORKFLOWS.map(({ key, label }) => ({ value: key, title: t(label), hint: stepsIn(key) })),
  onChange: (key) => void choose(key as WorkflowKey),
}).element;
