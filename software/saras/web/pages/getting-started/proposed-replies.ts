// The ready replies of the board proposed: one sentence to tick, offered when emails have a category, which gives a reply per
// category (shared/furnishing.ts). What the administrator chose stays so when the category is unticked and ticked again.

import { t } from '../../i18n.ts';
import { repliesOf } from '../../../shared/furnishing.ts';
import type { FurnishedAttribute, FurnishedReply } from '../../../shared/furnishing.ts';
import { Slot } from '../../ui/atoms/slot.ts';
import { CheckGroup } from '../../ui/molecules/check-group.ts';
import type { CheckGroupHandle } from '../../ui/molecules/check-group.ts';

export interface ProposedRepliesHandle {
  element: HTMLElement;
  /** Offers the replies these attributes allow, or nothing. */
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
    group = offered.length ? CheckGroup({ legend: t('welcome.proposalReplies'), name: 'replies', stacked: true, options: [{ value: 'categories', label: t('welcome.replyPerCategory'), checked: wanted }] }) : undefined;
    slot.show(group?.element ?? null);
  };
  return { element: slot.element, show, values: () => (wanted ? offered : []) };
}
