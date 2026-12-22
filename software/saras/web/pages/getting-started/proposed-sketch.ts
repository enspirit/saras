// The board proposed, drawn small: its columns in the words of the workflow chosen, a row per value of what it splits by, and
// cards that bear a value of each attribute ticked. What is put aside when it arrives has a board of its own, which is not drawn. The cards are made up: how many stand where says nothing of anybody's mail.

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

/** The values the nth card bears: one of each attribute drawn, and now and then none. */
const borne = (tagged: FurnishedAttribute[], nth: number): SketchValue[] =>
  tagged.filter((_, place) => (nth + place) % 3 !== 0).map((attribute, place) => {
    const values = attribute === 'who' ? valuesOf('who').slice(0, 2) : valuesOf(attribute);
    return values[(nth + place * 2) % values.length]!;
  });

/** The rows of the sketch: one per value of what the board splits by, or one, with no name. The type is not drawn: the work is what a person wrote. */
function lanesOf(attributes: FurnishedAttribute[], split: FurnishedAttribute | null): SketchLane[] {
  const tagged = attributes.filter((attribute) => attribute !== split && attribute !== 'type');
  let nth = 0;
  const lane = (counts: number[], label?: string): SketchLane =>
    ({ label, cells: counts.map((count) => Array.from({ length: count }, () => borne(tagged, ++nth))) });
  if (!split) return [lane(ONE_ROW)];
  return valuesOf(split).slice(0, BY_VALUE.length).map(({ label }, row) => lane(BY_VALUE[row]!, label));
}

/** The sketch of the board a furnishing gives: the work, when it gives two (decision 0144). A picture of what it will look like, not of everything made. */
export const sketchOf = (workflow: WorkflowKey, attributes: FurnishedAttribute[], split: FurnishedAttribute | null): HTMLElement =>
  BoardSketch({ label: t('welcome.sketch.label'), columns: STEPS.map(({ key, color }) => ({ label: tIn(dialectOf(workflow), `box.${key}.label`), color })), lanes: lanesOf(attributes, split) });
