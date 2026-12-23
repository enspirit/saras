// The email templates proposed: one sentence to tick, which gives a reply prepared per category (shared/furnishing.ts). It is
// always shown, and cannot be ticked while emails have no category. What the administrator chose stays so when the category is unticked and ticked again.

import { t } from '../../i18n.ts';
import { repliesOf } from '../../../shared/furnishing.ts';
import type { FurnishedAttribute, FurnishedReply } from '../../../shared/furnishing.ts';
import { Slot } from '../../ui/atoms/slot.ts';
import { CheckGroup } from '../../ui/molecules/check-group.ts';
import type { CheckGroupHandle } from '../../ui/molecules/check-group.ts';

export interface ProposedRepliesHandle {
  element: HTMLElement;
  /** Offers the replies these attributes allow; none, and the sentence cannot be ticked. */
  show(attributes: FurnishedAttribute[]): void;
  /** The replies asked for: those of the categories when ticked, of those offered. */
  values(): FurnishedReply[];
}

/** The replies, ticked as `proposed` says until the administrator says otherwise. */
export function ProposedReplies(proposed: FurnishedReply[]): ProposedRepliesHandle {
  let wanted = proposed.some((reply) => reply !== 'general');
  let offered: FurnishedReply[] = [];
  let group: CheckGroupHandle | undefined;
  const slot = Slot();
  slot.element.addEventListener('change', () => (wanted = (group?.values().length ?? 0) > 0));
  const show = (attributes: FurnishedAttribute[]): void => {
    offered = repliesOf(attributes).filter((reply) => reply !== 'general');
    const can = offered.length > 0;
    group = CheckGroup({ legend: t('welcome.proposalReplies'), name: 'replies', stacked: true, options: [{ value: 'categories', label: t('welcome.replyPerCategory'), checked: can && wanted, disabled: !can }] });
    slot.show(group.element);
  };
  return { element: slot.element, show, values: () => (wanted ? offered : []) };
}
