// The board proposed, drawn small: its columns in the words of the workflow chosen, a row per value of what it splits by, and
// cards that bear a value of each attribute ticked. When the type is asked, a card in three is a newsletter, a receipt or a
// notification: spread over the steps, or all in the step that closes when the rule that puts them aside is on, so that the
// switch of the rule is seen at work. The cards are made up: how many stand where says nothing of anybody's mail.

import { t, tIn } from '../../i18n.ts';
import { dialectOf } from '../../session.ts';
import type { FurnishedAttribute } from '../../../shared/furnishing.ts';
import { STEPS } from '../../../shared/workflow.ts';
import type { WorkflowKey } from '../../../shared/workflow.ts';
import type { Tone } from '../../ui/atoms/value-chip.ts';
import { BoardSketch } from '../../ui/molecules/board-sketch.ts';
import type { SketchLane, SketchValue } from '../../ui/molecules/board-sketch.ts';

/** The values of each attribute, as the sketch names them, each in its colour: those an organisation is furnished with, and two members for who takes an email. */
const VALUES: Record<FurnishedAttribute, [key: string, color: Tone][]> = {
  type: [['welcome.sketch.person', 'grey'], ['welcome.sketch.newsletter', 'purple'], ['welcome.sketch.receipt', 'teal'], ['welcome.sketch.notification', 'sky']],
  who: [['welcome.sketch.member1', 'grey'], ['welcome.sketch.member2', 'grey'], ['welcome.sketch.nobody', 'grey']],
  priority: [['welcome.sketch.high', 'red'], ['welcome.sketch.normal', 'grey'], ['welcome.sketch.low', 'blue']],
  relationship: [['welcome.sketch.client', 'green'], ['welcome.sketch.prospect', 'yellow'], ['welcome.sketch.supplier', 'orange']],
  category: [['welcome.sketch.question', 'sky'], ['welcome.sketch.problem', 'red'], ['welcome.sketch.request', 'purple'], ['welcome.sketch.billing', 'teal']],
};
const valuesOf = (attribute: FurnishedAttribute): SketchValue[] => VALUES[attribute].map(([key, color]) => ({ label: t(key), color }));

/** How many cards each column holds: for each row when the board splits; for the one row when it does not. */
const BY_VALUE = [[0, 2, 1, 1, 0], [1, 1, 1, 0, 0], [2, 0, 0, 1, 0]];
const ONE_ROW = [3, 2, 2, 1, 0];

/** The step where what is put aside when it arrives goes. */
const CLOSED = STEPS.findIndex((step) => step.key === 'closed');

/** A card drawn: the values it bears, and whether a machine wrote it. */
interface Drawn { values: SketchValue[]; machine: boolean }

/** The type the nth card bears: a card in three is not from a person, each kind in turn. */
function typed(nth: number): { value: SketchValue; machine: boolean } {
  const [person, ...machines] = valuesOf('type');
  const machine = nth % 3 === 1;
  return { value: machine ? machines[Math.floor(nth / 3) % machines.length]! : person!, machine };
}

/** The values the nth card bears beside its type: one of each attribute drawn, and now and then none. */
const borne = (tagged: FurnishedAttribute[], nth: number): SketchValue[] =>
  tagged.filter((_, place) => (nth + place) % 3 !== 0).map((attribute, place) => {
    const values = attribute === 'who' ? valuesOf('who').slice(0, 2) : valuesOf(attribute);
    return values[(nth + place * 2) % values.length]!;
  });

/** The nth card: its type first when the type is asked, then the rest; what a machine wrote bears its type alone. */
function drawn(attributes: FurnishedAttribute[], tagged: FurnishedAttribute[], nth: number): Drawn {
  if (!attributes.includes('type')) return { values: borne(tagged, nth), machine: false };
  const { value, machine } = typed(nth);
  return { values: machine ? [value] : [value, ...borne(tagged, nth)], machine };
}

/** A row with what a machine wrote put in the step that closes, as the rule does when they arrive. */
const putAside = (cells: Drawn[][]): Drawn[][] =>
  cells.map((cards, column) => (column === CLOSED ? [...cards, ...cells.flatMap((others, at) => (at === CLOSED ? [] : others.filter((card) => card.machine)))] : cards.filter((card) => !card.machine)));

/** The rows of the sketch: one per value of what the board splits by, or one, with no name. */
function lanesOf(attributes: FurnishedAttribute[], split: FurnishedAttribute | null, aside: boolean): SketchLane[] {
  const tagged = attributes.filter((attribute) => attribute !== split && attribute !== 'type');
  let nth = 0;
  const lane = (counts: number[], label?: string): SketchLane => {
    const cells = counts.map((count) => Array.from({ length: count }, () => drawn(attributes, tagged, nth++)));
    return { label, cells: (aside ? putAside(cells) : cells).map((cards) => cards.map((card) => card.values)) };
  };
  if (!split) return [lane(ONE_ROW)];
  return valuesOf(split).slice(0, BY_VALUE.length).map(({ label }, row) => lane(BY_VALUE[row]!, label));
}

/** The sketch of the board a furnishing gives, with what is put aside when it arrives where the rule puts it when `aside` is on. A picture of what it will look like, not of everything made. */
export const sketchOf = (workflow: WorkflowKey, attributes: FurnishedAttribute[], split: FurnishedAttribute | null, aside: boolean): HTMLElement =>
  BoardSketch({ label: t('welcome.sketch.label'), columns: STEPS.map(({ key, color }) => ({ label: tIn(dialectOf(workflow), `box.${key}.label`), color })), lanes: lanesOf(attributes, split, aside) });
