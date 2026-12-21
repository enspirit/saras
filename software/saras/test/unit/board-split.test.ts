// How a board splits into sub-boards (decision 0117): by which attribute it may, which sub-boards it has, and what each shows.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BoardFilter, BoardSplit } from '../../shared/board.ts';
import { definitionOfPart } from '../../shared/board-definition.ts';
import { maySplit, partFilter, partValues } from '../../src/domain/boards/computations/split.ts';

const ATTRIBUTES = [
  { key: 'status', values: ['sort', 'ours', 'waiting', 'closed', 'dropped'].map((key) => ({ key, label: key })) },
  { key: '7', values: ['1', '2', '3'].map((key) => ({ key, label: key })) },
];

test('a board splits by an attribute of the organisation; by where a thread stands, into lists', () => {
  const cases: [string, BoardSplit | undefined, string | null][] = [
    ['no split', undefined, null],
    ['by a step, as lists', { attribute: 'status', mode: 'list' }, null],
    ['by a value, as kanbans', { attribute: '7', mode: 'kanban' }, null],
    ['by an attribute it does not have', { attribute: '8', mode: 'list' }, 'boards.splitUnknown'],
    ['by a step, as kanbans', { attribute: 'status', mode: 'kanban' }, 'boards.splitKanbanByStep'],
  ];
  for (const [name, split, refused] of cases) {
    const verdict = maySplit(split, ATTRIBUTES);
    assert.equal(verdict.ok ? null : verdict.refusal.problem.code, refused, name);
  }
});

test('a board has a sub-board per value its filter keeps, in the order of the attribute', () => {
  const by7: BoardSplit = { attribute: '7', mode: 'list' };
  const cases: [string, BoardSplit, BoardFilter, string[]][] = [
    ['a filter that says nothing of it', by7, { mailbox: [3] }, ['1', '2', '3']],
    ['a filter that keeps some of its values', by7, { attributes: { 7: ['3', '1'] } }, ['1', '3']],
    ['by where a thread stands, two steps kept', { attribute: 'status', mode: 'list' }, { attributes: { status: ['ours', 'sort'] } }, ['sort', 'ours']],
    ['an attribute it does not know', { attribute: '8', mode: 'list' }, {}, []],
  ];
  for (const [name, split, filter, values] of cases) assert.deepEqual(partValues(split, filter, ATTRIBUTES), values, name);
});

test('a sub-board keeps its board\'s filter with its value, and is shown as the board says of its sub-boards', () => {
  const split: BoardSplit = { attribute: '7', mode: 'kanban' };
  const filter: BoardFilter = { mailbox: [3], attributes: { 7: ['1', '2'], status: ['ours'] } };
  assert.deepEqual(partFilter(filter, split, '2'), { mailbox: [3], attributes: { 7: ['2'], status: ['ours'] } });
  const definition = definitionOfPart({ id: 4, filter, split }, '2');
  assert.deepEqual([definition.origin, definition.filter, definition.mode], [{ board: 4, part: '2' }, partFilter(filter, split, '2'), 'kanban']);
  assert.deepEqual(definitionOfPart({ id: 4, filter }, '2').filter, filter, 'a board that no longer splits: its own filter');
});
