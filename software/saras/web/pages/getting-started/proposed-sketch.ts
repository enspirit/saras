// The board proposed, drawn small: its columns in the words of the workflow chosen, a row per value of what it splits by, and
// cards that bear a value of each attribute ticked. What is put aside when it arrives is drawn where a conversation ends, and
// says what it is. The cards are made up: how many stand where says nothing of anybody's mail.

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

/** The step where a conversation ends: what is put aside is drawn there. */
const ENDS = STEPS.findIndex(({ key }) => key === 'closed');

/** How many cards each column holds: for each row when the board splits, by the type or by anything else; and for the one row when it does not, with the type or without. */
const BY_TYPE = [[2, 2, 2, 1, 0], [0, 0, 0, 2, 0], [0, 0, 0, 1, 0], [0, 0, 0, 2, 0]];
const BY_VALUE = [[0, 2, 1, 1, 0], [1, 1, 1, 0, 0], [2, 0, 0, 1, 0]];
const ONE_ROW = { typed: [3, 2, 2, 3, 0], plain: [3, 2, 2, 1, 1] };

/** The values the nth card of a column bears: one of each attribute but the type, which only what is put aside says; there, nothing else. */
function borne(tagged: FurnishedAttribute[], column: number, nth: number): SketchValue[] {
  const aside = column === ENDS && tagged.includes('type');
  return tagged.filter((attribute, place) => (attribute === 'type' ? aside : !aside && (nth + place) % 3 !== 0)).map((attribute, place) => {
    const values = attribute === 'type' ? valuesOf('type').slice(1) : attribute === 'who' ? valuesOf('who').slice(0, 2) : valuesOf(attribute);
    return values[(nth + place * 2) % values.length]!;
  });
}

/** The rows of the sketch: one per value of what the board splits by, or one, with no name. */
function lanesOf(attributes: FurnishedAttribute[], split: FurnishedAttribute | null): SketchLane[] {
  const tagged = attributes.filter((attribute) => attribute !== split);
  let nth = 0;
  const lane = (counts: number[], label?: string): SketchLane =>
    ({ label, cells: counts.map((count, column) => Array.from({ length: count }, () => borne(tagged, column, ++nth))) });
  if (!split) return [lane(attributes.includes('type') ? ONE_ROW.typed : ONE_ROW.plain)];
  const counts = split === 'type' ? BY_TYPE : BY_VALUE;
  return valuesOf(split).slice(0, counts.length).map(({ label }, row) => lane(counts[row]!, label));
}

/** The sketch of the board a furnishing gives. */
export const sketchOf = (workflow: WorkflowKey, attributes: FurnishedAttribute[], split: FurnishedAttribute | null): HTMLElement =>
  BoardSketch({ label: t('welcome.sketch.label'), columns: STEPS.map(({ key, color }) => ({ label: tIn(dialectOf(workflow), `box.${key}.label`), color })), lanes: lanesOf(attributes, split) });
