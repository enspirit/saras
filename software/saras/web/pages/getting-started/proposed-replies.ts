// The email templates proposed, each a sentence to switch on: an acknowledgement, on with the support desk until the administrator
// says otherwise, and a reply prepared per category (shared/furnishing.ts), which cannot be switched on while emails have no
// category. What the administrator chose stays so when the workflow or the attributes change.

import { t } from '../../i18n.ts';
import { CATEGORY_REPLIES, acknowledges } from '../../../shared/furnishing.ts';
import type { FurnishedAttribute, FurnishedReply } from '../../../shared/furnishing.ts';
import type { WorkflowKey } from '../../../shared/workflow.ts';
import { Slot } from '../../ui/atoms/slot.ts';
import { CheckGroup } from '../../ui/molecules/check-group.ts';

export interface ProposedRepliesHandle {
  element: HTMLElement;
  /** Offers the templates this workflow and these attributes allow. */
  show(workflow: WorkflowKey, attributes: FurnishedAttribute[]): void;
  /** The replies asked for, of those offered: none for the general one, which every organisation has. */
  values(): FurnishedReply[];
}

/** The templates, switched as `proposed` and the workflow say until the administrator says otherwise. */
export function ProposedReplies(proposed: FurnishedReply[]): ProposedRepliesHandle {
  const said: { acknowledge?: boolean; categories: boolean } = { categories: proposed.some((reply) => CATEGORY_REPLIES.some((one) => one === reply)) };
  let now = { acknowledge: false, categories: false };
  const slot = Slot();
  slot.element.addEventListener('change', ({ target }) => {
    const { value, checked } = target as HTMLInputElement;
    if (value === 'acknowledge' || value === 'categories') said[value] = checked;
    now = { ...now, [value]: checked };
  });
  const show = (workflow: WorkflowKey, attributes: FurnishedAttribute[]): void => {
    const can = attributes.includes('category');
    now = { acknowledge: said.acknowledge ?? acknowledges(workflow), categories: can && said.categories };
    slot.show(CheckGroup({ legend: t('welcome.proposalReplies'), name: 'replies', stacked: true, toggles: true, options: [
      { value: 'acknowledge', label: t('welcome.replyAcknowledge'), checked: now.acknowledge },
      { value: 'categories', label: t('welcome.replyPerCategory'), checked: now.categories, disabled: !can },
    ] }).element);
  };
  return { element: slot.element, show, values: () => [...(now.acknowledge ? (['acknowledge'] as const) : []), ...(now.categories ? CATEGORY_REPLIES : [])] };
}
