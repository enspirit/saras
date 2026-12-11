// The workflow of the organisation, chosen beside the process (decision 0066): a cog, for an administrator, that opens the
// workflows saras offers, each under its name with its steps in its own words. The steps and the moves are the same under each.
import { chooseWorkflow } from '../api/settings.ts';
import { t, tIn } from '../i18n.ts';
import { showPage } from '../navigation.ts';
import { run } from '../operation.ts';
import { dialectOf, isAdmin, me, refreshMe } from '../session.ts';
import { STEPS, WORKFLOWS } from '../../shared/workflow.ts';
import type { WorkflowKey } from '../../shared/workflow.ts';
import type { Child } from '../ui/dom.ts';
import { GroupedMenu } from '../ui/molecules/selection-bar.ts';
import { messageOf, toast } from './actions.ts';

/** The steps the path of a thread shows, as a workflow names them. */
const stepsIn = (workflow: WorkflowKey): string => STEPS.filter((step) => step.shown).map((step) => tIn(dialectOf(workflow), `box.${step.key}.label`)).join(' · ');

/** ChooseWorkflow: who is signed in is read again, which says the workflow, and the page is shown in its words. Refused, it is said. */
async function choose(workflow: WorkflowKey): Promise<void> {
  try {
    await run(chooseWorkflow, workflow);
    await refreshMe();
  } catch (e) {
    toast(messageOf(e), true);
  }
  showPage();
}

/** The cog beside the process: nothing for who is no administrator. */
export function workflowChoice(): Child {
  if (!isAdmin()) return null;
  const current = me().organization.workflow;
  const choices = WORKFLOWS.map(({ key, label }) => ({ label: t(label), hint: stepsIn(key), current: key === current, onPick: () => void choose(key) }));
  return GroupedMenu(t('workflow.choose'), [{ title: t('workflow.chooseAbout'), choices }], { variant: 'ghost', icon: 'settings' });
}
