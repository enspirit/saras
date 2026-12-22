import { ValueChip } from '../atoms/value-chip.ts';
import type { Tone } from '../atoms/value-chip.ts';
import { h } from '../dom.ts';

/** A value as a sketch shows it: its word, in its colour. */
export interface SketchValue { label: string; color?: Tone }

/** A row of a sketch: under its name when the board splits, and for each column the cards drawn there, each with the values it bears. */
export interface SketchLane { label?: string; cells: SketchValue[][][] }

/** A card of a sketch: two lines that stand for a conversation, and its values. */
const card = (values: SketchValue[]): HTMLElement =>
  h('div', { class: 'board-sketch__card' }, h('span', { class: 'board-sketch__line' }), h('span', { class: 'board-sketch__line board-sketch__line--soft' }),
    values.map(({ label, color }) => h('span', { class: 'board-sketch__value' }, ValueChip(label, { color, small: true, plain: true }))));

/**
 * A board drawn small, to show what one is about to get: its columns under their names, a row per value it splits by, and
 * cards that say nothing but the values they bear. A picture: `label` says it to who cannot see it.
 */
export const BoardSketch = ({ label, columns, lanes }: { label: string; columns: SketchValue[]; lanes: SketchLane[] }): HTMLElement =>
  h('div', { class: 'board-sketch', role: 'img', 'aria-label': label },
    h('div', { class: 'board-sketch__row', 'aria-hidden': 'true' }, columns.map(({ label: name, color }) => h('div', { class: 'board-sketch__head' }, ValueChip(name, { color })))),
    lanes.map((lane) => h('div', { class: 'board-sketch__lane', 'aria-hidden': 'true' },
      lane.label && h('div', { class: 'board-sketch__name' }, lane.label),
      h('div', { class: 'board-sketch__row' }, lane.cells.map((cards) => h('div', { class: 'board-sketch__cell' }, cards.map(card)))))),
  );
