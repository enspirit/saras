// The controls side by side, at each height: what is pressed or typed in shares one height, one radius and one padding, and this card
// is where it is seen. Then what is built from them and nothing else: the filters of a kanban, the attributes of a thread, a menu.

import { t } from '../i18n.ts';
import { Button, ClearButton } from '../ui/atoms/button.ts';
import { Text } from '../ui/atoms/text.ts';
import { ValueChip } from '../ui/atoms/value-chip.ts';
import type { Tone } from '../ui/atoms/value-chip.ts';
import { AttributeBar } from '../ui/molecules/attribute-bar.ts';
import { Card, CardSection } from '../ui/molecules/card.ts';
import { Block } from '../ui/molecules/field.ts';
import { FilterBar, FilterButton } from '../ui/molecules/filter-bar.ts';
import { Actions } from '../ui/molecules/form.ts';
import { Joined } from '../ui/molecules/joined.ts';
import { ActionsMenu, GroupedMenu, Menu, MenuGroup, MenuItem } from '../ui/molecules/menu.ts';
import { FoldedSearchField, SearchField } from '../ui/molecules/search-field.ts';
import { SinceControl } from '../ui/molecules/since-control.ts';
import { Segmented } from '../ui/molecules/segmented.ts';
import { ValuePairs } from '../ui/molecules/value-pairs.ts';

interface Sample { key: string; name: string; tone: Tone }
/** Read when the card is made: the words are loaded by then. */
const values = (): Sample[] => [{ key: 'high', name: t('styleguide.control.high'), tone: 'red' }, { key: 'normal', name: t('styleguide.control.normal'), tone: 'grey' }, { key: 'low', name: t('styleguide.control.low'), tone: 'blue' }];
const chip = (value: Sample, small = false): HTMLElement => ValueChip(value.name, { color: value.tone, small });
const nothing = (): void => {};

const sampleSwitch = (small: boolean): HTMLElement =>
  Segmented([{ value: 'all', label: t('styleguide.control.all') }, { value: 'theirs', label: t('styleguide.control.theirs') }, { value: 'ours', label: t('styleguide.control.ours') }], { current: 'theirs', label: t('styleguide.control.switch'), small, onChoose: nothing });

const sampleMenu = (size: 'small' | 'medium'): HTMLElement =>
  GroupedMenu(t('styleguide.control.menu'), [{ title: t('styleguide.control.priority'), choices: values().map((value) => ({ label: chip(value), onPick: nothing })) }], { variant: 'ghost', size });

/** Every control at one height, on one line: they are as tall as each other, and round alike. */
const lineOf = (size: 'small' | 'medium'): HTMLElement => Actions(
  Button(t('styleguide.control.button'), { size }),
  Button(t('styleguide.control.quiet'), { variant: 'ghost', size }),
  sampleSwitch(size === 'small'),
  Joined([Button(t('styleguide.control.priority'), { variant: 'ghost', size, flush: true, trailing: chip(values()[0]!, true) }), ClearButton(t('styleguide.control.clear'), nothing, { flush: true })], { small: size === 'small' }),
  sampleMenu(size),
  Button(t('styleguide.control.glyph'), { variant: 'ghost', size, icon: 'settings', iconOnly: true }),
  ActionsMenu(t('styleguide.control.menu'), [{ label: t('nav.newEmail'), icon: 'pen-line', onPick: nothing }, { label: t('styleguide.control.clear'), icon: 'x', onPick: nothing }], { size }),
  size === 'small' && SearchField({ label: t('styleguide.control.search'), clearLabel: t('styleguide.control.clear'), value: t('styleguide.control.typed'), onSearch: nothing }),
  sampleSince(size),
  size === 'medium' && FoldedSearchField({ label: t('styleguide.control.search'), clearLabel: t('styleguide.control.clear'), onSearch: nothing }).button,
);

/** What a board highlights, a moment chosen: its time, its menu, its cross; beside the title of a list, short, how many changed in place of its time. */
const sampleSince = (size: 'small' | 'medium'): HTMLElement => SinceControl({
  label: t('since.label'), said: '09:12', small: size === 'small', short: size === 'medium', changed: size === 'medium' ? 3 : undefined, clearLabel: t('since.clear'), onClear: nothing,
  moments: { title: t('since.moments'), choices: [{ label: t('since.m15'), hint: '09:12', current: true, onPick: nothing }, { label: t('since.h1'), hint: '08:27', current: false, onPick: nothing }] },
  shows: { title: t('since.shows'), choices: [{ label: t('since.fade'), current: true, onPick: nothing }, { label: t('since.only'), current: false, onPick: nothing }] },
  note: t('since.visit'), foot: Button(t('since.seen'), { size: 'small', onClick: nothing }),
});

const sampleFilters = (): HTMLElement => FilterBar({
  label: t('styleguide.control.filters'),
  first: sampleSwitch(false),
  filters: FilterButton({
    label: t('styleguide.control.filters'), count: 1, clearLabel: t('styleguide.control.clear'), onClear: nothing, searchLabel: t('styleguide.control.search'), searchClearLabel: t('mailbox.searchClear'),
    resetLabel: t('boards.filterReset'), applyLabel: t('boards.filterApply'), kept: { open: false, unfolded: new Map(), search: '' },
    sections: [{ key: 'priority', name: t('styleguide.control.priority'), choices: values().map((value, place) => ({ label: chip(value), words: value.key, chosen: place === 0, onToggle: nothing })) }],
  }),
});

const sampleAttributes = (): HTMLElement => AttributeBar([
  { name: t('styleguide.control.priority'), value: chip(values()[0]!), clearLabel: t('styleguide.control.clear'), addLabel: t('styleguide.control.add'), onPick: nothing, onClear: nothing, onAdd: nothing, choices: values().map((value, place) => ({ key: value.key, label: chip(value), chosen: place === 0, tone: value.tone })) },
  { name: t('styleguide.control.who'), value: null, clearLabel: t('styleguide.control.clear'), addLabel: t('styleguide.control.add'), onPick: nothing, onClear: nothing, choices: [] },
], t('styleguide.control.attributes'));

/** Values given one at a time: a pair given, and Add a value for the other attribute; side by side, then one under another. */
const samplePairs = (layout: 'horizontal' | 'vertical'): HTMLElement => ValuePairs({
  attributes: [t('styleguide.control.priority'), t('styleguide.control.who')].map((name, place) => ({ key: String(place), name, values: values().map((value) => ({ key: value.key, chip: () => chip(value) })), add: () => Promise.resolve({ key: 'high', chip: () => chip(values()[0]!) }) })),
  given: { 0: 'high' }, layout,
  words: { add: t('styleguide.control.add'), find: t('styleguide.control.search'), back: t('styleguide.control.back'), addValue: t('styleguide.control.add'), remove: () => t('styleguide.control.clear') },
}).element;

/** A menu as it stands once open: the name of a group, a choice in force that can be taken back, one that is ticked, one that says more, a move. */
const sampleOpenMenu = (): HTMLElement => Menu([
  MenuGroup(t('styleguide.control.priority')),
  MenuItem({ label: chip(values()[0]!), current: true, tone: 'red', clearLabel: t('styleguide.control.clear'), onClear: nothing, onPick: nothing }),
  MenuItem({ label: chip(values()[1]!), onPick: nothing }),
  MenuGroup(t('styleguide.control.menu')),
  MenuItem({ label: t('styleguide.control.button'), hint: t('styleguide.control.hint'), current: true, onPick: nothing }),
  MenuItem({ label: t('styleguide.control.quiet'), icon: 'archive', weight: 'quiet', onPick: nothing }),
  MenuItem({ label: t('styleguide.control.move'), icon: 'send', weight: 'strong', mark: 'arrow-right', onPick: nothing }),
]);

export const controlsCard = (): HTMLDivElement =>
  Card({ title: t('styleguide.controlsAlike') },
    Block(Text({ muted: true }, t('styleguide.control.rule'))),
    CardSection(t('styleguide.control.medium'), lineOf('medium')),
    CardSection(t('styleguide.control.small'), lineOf('small')),
    CardSection(t('styleguide.control.filters'), sampleFilters()),
    CardSection(t('styleguide.control.attributes'), sampleAttributes()),
    CardSection(t('styleguide.control.pairs'), [samplePairs('horizontal'), samplePairs('vertical')]),
    CardSection(t('styleguide.control.openMenu'), sampleOpenMenu()),
  );
