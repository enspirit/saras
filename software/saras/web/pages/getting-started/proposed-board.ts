// The board proposed, as an administrator changes it: the workflow, the attributes, the rules and the ready replies, around a
// sketch of the board they give (./proposed-sketch.ts). What the board splits by is not asked: it follows from the attributes
// ticked (shared/furnishing.ts), as do the rules and the replies offered; the rules are said in the words of the workflow chosen.

import { t } from '../../i18n.ts';
import { FURNISHED_ATTRIBUTES, rulesOf, splitFor } from '../../../shared/furnishing.ts';
import type { FurnishedAttribute, Furnishing } from '../../../shared/furnishing.ts';
import { WORKFLOWS } from '../../../shared/workflow.ts';
import type { WorkflowKey } from '../../../shared/workflow.ts';
import { ProposedReplies } from './proposed-replies.ts';
import { ProposedRules } from './proposed-rules.ts';
import { sketchOf } from './proposed-sketch.ts';
import { Slot } from '../../ui/atoms/slot.ts';
import { CheckGroup } from '../../ui/molecules/check-group.ts';
import { Choices } from '../../ui/molecules/choices.ts';

/** What of a furnishing is applied today. */
export type Applied = Pick<Furnishing, 'workflow' | 'attributes' | 'rules' | 'split' | 'replies'>;

/** The name of each attribute offered. */
const NAME: Record<FurnishedAttribute, string> = {
  type: 'welcome.furnished.type',
  who: 'welcome.furnished.who',
  priority: 'welcome.furnished.priority',
  relationship: 'welcome.furnished.relationship',
  category: 'welcome.furnished.category',
};

/** The workflows in the order they are offered here: the one most know first, the one saras was made around last. */
const ORDER: WorkflowKey[] = ['inbox', 'tasks', 'desk', 'camps'];

export interface ProposedBoardHandle {
  element: HTMLElement;
  /** The furnishing as it stands. */
  chosen(): Applied;
}

/** The proposal, set as `proposed` says, and theirs to change. */
export function ProposedBoard(proposed: Furnishing): ProposedBoardHandle {
  const stands = Choices({ legend: t('welcome.proposalStands'), name: 'workflow', pills: true, value: proposed.workflow, options: ORDER.map((key) => ({ value: key, title: t(WORKFLOWS.find((workflow) => workflow.key === key)!.label) })) });
  const attributes = CheckGroup({ legend: t('welcome.proposalAttributes'), name: 'attributes', options: FURNISHED_ATTRIBUTES.map((value) => ({ value, label: t(NAME[value]), checked: proposed.attributes.includes(value) })) });
  const sketch = Slot();
  const rules = ProposedRules();
  const replies = ProposedReplies(proposed.replies);
  const ticked = (): FurnishedAttribute[] => attributes.values() as FurnishedAttribute[];
  const draw = (): void => sketch.show(sketchOf(stands.value() as WorkflowKey, ticked(), splitFor(ticked()), rules.values().includes('aside')));
  const follow = (): void => {
    rules.show(stands.value() as WorkflowKey, rulesOf(ticked()));
    replies.show(stands.value() as WorkflowKey, ticked());
    draw();
  };
  const { element } = Slot(stands.element, attributes.element, sketch.element, rules.element, replies.element);
  element.addEventListener('change', (event) => void (replies.element.contains(event.target as Node) || (rules.element.contains(event.target as Node) ? draw() : follow())));
  follow();
  return { element, chosen: () => ({ workflow: stands.value() as WorkflowKey, attributes: ticked(), split: splitFor(ticked()), rules: rules.values(), replies: replies.values() }) };
}
