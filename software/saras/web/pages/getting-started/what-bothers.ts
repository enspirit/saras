// The first step of getting started, for who administers the organisation: what bothers them about email, alone or as a team.
// Several problems may be ticked; nothing goes on while none is. The answers are kept in this tab (./answers.ts).

import { t } from '../../i18n.ts';
import { BOTHERS } from '../../../shared/furnishing.ts';
import type { Bother, Who } from '../../../shared/furnishing.ts';
import { answers, keepAnswers } from './answers.ts';
import { plain } from './plain.ts';
import { Button } from '../../ui/atoms/button.ts';
import { Slot } from '../../ui/atoms/slot.ts';
import { CheckGroup } from '../../ui/molecules/check-group.ts';
import type { CheckGroupHandle } from '../../ui/molecules/check-group.ts';
import { Actions } from '../../ui/molecules/form.ts';
import { SegmentedChoice } from '../../ui/molecules/segmented.ts';

/** The words of each problem. */
const LABEL: Record<Who, Record<string, string>> = {
  alone: { inbox: 'welcome.bother.alone.inbox', noise: 'welcome.bother.alone.noise', mailboxes: 'welcome.bother.alone.mailboxes', turn: 'welcome.bother.alone.turn', chase: 'welcome.bother.alone.chase', todos: 'welcome.bother.alone.todos' },
  team: { person: 'welcome.bother.team.person', repeat: 'welcome.bother.team.repeat', noise: 'welcome.bother.team.noise', turn: 'welcome.bother.team.turn', chase: 'welcome.bother.team.chase', todos: 'welcome.bother.team.todos' },
};

/** The problems offered to who answers alone, or as a team: those answered before are ticked. */
const bothersOf = (who: Who, ticked: string[]): CheckGroupHandle =>
  CheckGroup({ legend: t('welcome.botherLegend'), name: 'bothers', stacked: true, tiles: true, untitled: true, options: BOTHERS[who].map((value) => ({ value, label: t(LABEL[who][value]), checked: ticked.includes(value) })) });

/** Asks what bothers them, and goes on to what is proposed for it once something is ticked. */
export function whatBothersPage(): void {
  const before = answers();
  let who: Who = before?.who ?? 'alone';
  let group = bothersOf(who, before?.bothers ?? []);
  const list = Slot(group.element);
  const next = Button(t('welcome.botherNext'), { variant: 'primary', size: 'large', block: true, onClick: () => (keepAnswers({ who, bothers: group.values() as Bother[] }), (location.hash = '#/welcome/proposal')) });
  const follow = (): void => void (next.disabled = group.values().length === 0);
  const whose = SegmentedChoice([{ value: 'alone', label: t('welcome.botherAlone') }, { value: 'team', label: t('welcome.botherTeam') }], { label: t('welcome.botherWho'), onChoose: (value) => {
    who = value as Who;
    group = bothersOf(who, []);
    list.show(group.element);
    whose.press(who);
    follow();
  } });
  whose.press(who);
  list.element.addEventListener('change', follow);
  follow();
  plain('bother', { title: t('welcome.botherTitle'), intro: t('welcome.botherIntro') }, whose.element, list.element, Actions(next));
}
