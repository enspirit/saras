// Several emails of a list at once: the bar that says which are ticked (./ticks.ts) above the list, and
// what can be done to them all. "All" is said by the view the list is of, never email by email.

import { STATUS } from '../../shared/attribute.ts';
import type { EmailStatus, Selection, SelectionDone } from '../../shared/email.ts';
import { correctSelection, setOnSelection } from '../api/emails.ts';
import { t } from '../i18n.ts';
import { mergeThreads } from '../api/sorting.ts';
import { showPage } from '../navigation.ts';
import { session } from '../session.ts';
import { messageOf, notify, undoing } from './actions.ts';
import { mergeSaid } from './merging.ts';
import { anyTicked, ticksOf } from './ticks.ts';
import type { Listed } from './ticks.ts';
import { iconOf, nameOf, steps } from './marks.ts';
import { attributeName } from './attribute-names.ts';
import { chipOf, noValueChip } from './attribute-values.ts';
import { Button } from '../ui/atoms/button.ts';
import type { IconName } from '../ui/atoms/icon.ts';
import type { Child } from '../ui/dom.ts';
import { GroupedMenu } from '../ui/molecules/menu.ts';
import type { GroupedMenuOptions } from '../ui/molecules/menu.ts';
import { SelectionBar } from '../ui/molecules/selection-bar.ts';
import type { Ticked } from '../ui/molecules/selection-bar.ts';
import { run } from '../operation.ts';

const tickedOf = (listed: Listed): Ticked => {
  const own = ticksOf(listed.view);
  if (own.all || (listed.ids.length > 0 && listed.ids.every((id) => own.ids.has(id)))) return 'all';
  return own.ids.size ? 'some' : 'none';
};

/** The selection as the server takes it: the ids ticked, or the view itself. */
const selectionOf = (listed: Listed): Selection => (ticksOf(listed.view).all ? { all: listed.view } : { ids: [...ticksOf(listed.view).ids] });

/** Whether there are more emails to select than those shown: then "all" is offered, as the view. */
const moreThanShown = ({ ids, total }: Listed): boolean => (total === null ? ids.length >= 200 : total > ids.length);

function clear(listed: Listed): void {
  Object.assign(ticksOf(listed.view), { ids: new Set(), all: false, last: null });
  listed.redraw();
}

/** Does it to the selection, says how many changed, and shows the list again, nothing ticked. */
async function apply(listed: Listed, run: (selection: Selection) => Promise<SelectionDone>): Promise<void> {
  const { changed } = await run(selectionOf(listed));
  clear(listed);
  notify(t('mailbox.selection.done', { count: changed }));
  showPage();
}

/** How what is done to a selection is shown: in words, in the reading pane; by its glyph alone, in the place of the head of the list, whose glyphs it follows. */
type Shown = 'words' | 'glyphs';
const menuAs = (shown: Shown, icon: IconName): GroupedMenuOptions => (shown === 'glyphs' ? { variant: 'ghost', size: 'medium', icon, align: 'end' } : {});

/** Every step, to move all of them to one (decision 0130). */
const moveMenu = (listed: Listed, shown: Shown): HTMLElement =>
  GroupedMenu(t('mailbox.selection.move'), [{ title: t('workflow.everyStep'), choices: steps().map((value) => ({ label: nameOf(value), icon: iconOf(value.key), onPick: () => void apply(listed, (s) => run(correctSelection, s, value.key as EmailStatus)) })) }], menuAs(shown, 'arrow-right'));

/** The values of every attribute but where an email stands, each to set on all, or to take away. */
const setMenu = (listed: Listed, shown: Shown): HTMLElement =>
  GroupedMenu(t('mailbox.selection.set'), session.attributes.filter((a) => a.key !== STATUS).map((attribute) => ({
    title: attributeName(attribute),
    choices: [
      ...attribute.values.map((value) => ({ label: chipOf(attribute, value, true), onPick: () => void apply(listed, (s) => run(setOnSelection, s, attribute.key, value.key)) })),
      { label: noValueChip(true), onPick: () => void apply(listed, (s) => run(setOnSelection, s, attribute.key, null)) },
    ],
  })), menuAs(shown, 'tag'));

/** The conversations ticked, in the order of the list: the first takes the others. None while every one of the view is, however many. */
const tickedInOrder = (listed: Listed): number[] => (ticksOf(listed.view).all ? [] : listed.ids.filter((id) => ticksOf(listed.view).ids.has(id)));

/** Merges the conversations ticked into the first of them (decision 0157), and says it, with the way to take it back. */
async function mergeTicked(listed: Listed): Promise<void> {
  const [into, ...others] = tickedInOrder(listed);
  const failed = (e: unknown): void => notify(messageOf(e), true);
  try {
    const { said, undo } = mergeSaid(await run(mergeThreads, into!, others), others.length + 1, into!);
    clear(listed);
    notify(said, false, undo && undoing(() => void undo().then(showPage, failed)));
    showPage();
  } catch (e) {
    failed(e);
  }
}

/** What can be done to the emails ticked: once two are, to merge their conversations; to move them; and to give them the values of the other attributes. */
export const selectionActions = (listed: Listed, shown: Shown = 'words'): Child[] => [
  tickedInOrder(listed).length > 1 && Button(t('reading.merge.selected'), { icon: 'merge', onClick: () => void mergeTicked(listed), ...(shown === 'glyphs' ? { variant: 'ghost', iconOnly: true } : { size: 'small' }) }),
  moveMenu(listed, shown),
  setMenu(listed, shown),
];

/** How many are selected, in words. */
export function selectedLabel(listed: Listed): string {
  const own = ticksOf(listed.view);
  if (!own.all) return t('mailbox.selection.count', { count: own.ids.size });
  return listed.total === null || listed.view.search ? t('mailbox.selection.allMatching') : t('mailbox.selection.all', { count: listed.total });
}

/** The way to select every email of the view, once all those shown are ticked and there are more. */
export function selectAllOffer(listed: Listed): Child {
  if (ticksOf(listed.view).all || tickedOf(listed) !== 'all' || !moreThanShown(listed)) return null;
  const label = listed.total === null || listed.view.search ? t('mailbox.selection.selectAllMatching') : t('mailbox.selection.selectAll', { count: listed.total });
  return Button(label, { variant: 'link', size: 'small', onClick: () => ((ticksOf(listed.view).all = true), listed.redraw()) });
}

/** Above the list, while any email is ticked. */
export function selectionBar(listed: Listed): Child {
  if (!anyTicked(listed.view)) return null;
  return SelectionBar({
    ticked: tickedOf(listed),
    toggleLabel: t('mailbox.selection.tickAll'),
    onToggle: () => (tickedOf(listed) === 'all' ? clear(listed) : (Object.assign(ticksOf(listed.view), { ids: new Set(listed.ids), all: false }), listed.redraw())),
    label: selectedLabel(listed),
    actions: selectionActions(listed, 'glyphs'),
    offer: selectAllOffer(listed),
    clearLabel: t('mailbox.selection.clear'),
    onClear: () => clear(listed),
  });
}
