// The workflow of the organisation, chosen on the attribute "Stands in" (decisions 0066, 0129): the workflows saras offers, each under
// its name with its steps in its own words. The steps and the moves are the same under each.
import { chooseWorkflow } from '../api/settings.ts';
import { t, tIn } from '../i18n.ts';
import { showPage } from '../navigation.ts';
import { run } from '../operation.ts';
import { dialectOf, refreshMe } from '../session.ts';
import type { Organization } from '../../shared/organization.ts';
import { STEPS, WORKFLOWS, onPath } from '../../shared/workflow.ts';
import type { WorkflowKey } from '../../shared/workflow.ts';
import { Choices } from '../ui/molecules/choices.ts';
import { messageOf, notify } from './actions.ts';

/** The steps the path of a thread shows, as a workflow names them. */
const stepsIn = (workflow: WorkflowKey): string => STEPS.filter(onPath).map((step) => tIn(dialectOf(workflow), `box.${step.key}.label`)).join(' · ');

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
