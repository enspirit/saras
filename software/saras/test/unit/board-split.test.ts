// How a board splits into sub-boards (decisions 0117, 0151): by which attribute it may, or by mailbox, which sub-boards it has, and what each shows.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { partFilter } from '../../shared/board.ts';
import type { BoardFilter, BoardSplit } from '../../shared/board.ts';
import { definitionOfPart } from '../../shared/board-definition.ts';
import { maySplit, partValues, partsTold } from '../../src/domain/boards/computations/split.ts';

const ATTRIBUTES = [
  { key: 'status', values: ['sort', 'ours', 'waiting', 'closed', 'dropped'].map((key) => ({ key, label: key })) },
  { key: '7', values: ['1', '2', '3'].map((key) => ({ key, label: key })) },
];

const AMONG = { attributes: ATTRIBUTES, mailboxes: [5, 2, 9] };

test('a board splits by an attribute of the organisation; by where a thread stands, into lists', () => {
  const cases: [string, BoardSplit | undefined, string | null][] = [
    ['no split', undefined, null],
    ['by a step, as lists', { attribute: 'status', mode: 'list' }, null],
    ['by a value, as kanbans', { attribute: '7', mode: 'kanban' }, null],
    ['by an attribute it does not have', { attribute: '8', mode: 'list' }, 'boards.splitUnknown'],
    ['by a step, as kanbans', { attribute: 'status', mode: 'kanban' }, 'boards.splitKanbanByStep'],
    ['by mailbox, as kanbans', { attribute: 'mailbox', mode: 'kanban' }, null],
  ];
  for (const [name, split, refused] of cases) {
    const verdict = maySplit(split, ATTRIBUTES);
    assert.equal(verdict.ok ? null : verdict.refusal.problem.code, refused, name);
  }
});

test('a board has a sub-board per value its filter keeps, in the order of the attribute', () => {
  const by7: BoardSplit = { attribute: '7', mode: 'list' };
  const cases: [string, BoardSplit, BoardFilter, string[]][] = [
    ['a filter that says nothing of it: no value first', by7, { mailbox: [3] }, ['none', '1', '2', '3']],
    ['a filter that keeps what has no value too', by7, { attributes: { 7: ['2', 'none'] } }, ['none', '2']],
    ['a filter that keeps some of its values', by7, { attributes: { 7: ['3', '1'] } }, ['1', '3']],
    ['by where a thread stands, two steps kept', { attribute: 'status', mode: 'list' }, { attributes: { status: ['ours', 'sort'] } }, ['sort', 'ours']],
    ['an attribute it does not know', { attribute: '8', mode: 'list' }, {}, []],
    ['by mailbox, every one the member may use, in their order', { attribute: 'mailbox', mode: 'list' }, {}, ['5', '2', '9']],
    ['by mailbox, those the filter keeps, one the member may not use left out', { attribute: 'mailbox', mode: 'list' }, { mailbox: [9, 5, 4] }, ['5', '9']],
  ];
  for (const [name, split, filter, values] of cases) assert.deepEqual(partValues(split, filter, AMONG), values, name);
});

test('the sub-board of no value is told only while it keeps a thread', () => {
  const told = (...parts: [string, number?][]): string[] => partsTold(parts.map(([value, count]) => ({ value, count }))).map(({ value }) => value);
  assert.deepEqual(told(['none', 0], ['1', 0], ['2', 4]), ['1', '2'], 'a value with no thread stays');
  assert.deepEqual(told(['none', 2], ['1', 0]), ['none', '1']);
  assert.deepEqual(told(['none'], ['1']), ['none', '1'], 'not counted, it is told');
});

test('a sub-board keeps its board\'s filter with its value, and is shown as the board says of its sub-boards', () => {
  const split: BoardSplit = { attribute: '7', mode: 'kanban' };
  const filter: BoardFilter = { mailbox: [3], attributes: { 7: ['1', '2'], status: ['ours'] } };
  assert.deepEqual(partFilter(filter, split, '2'), { mailbox: [3], attributes: { 7: ['2'], status: ['ours'] } });
  const definition = definitionOfPart({ id: 4, filter, split }, '2');
  assert.deepEqual([definition.origin, definition.filter, definition.mode], [{ board: 4, part: '2' }, partFilter(filter, split, '2'), 'kanban']);
  assert.deepEqual(definitionOfPart({ id: 4, filter }, '2').filter, filter, 'a board that no longer splits: its own filter');
});

test('a sub-board of a mailbox keeps its board\'s filter with that mailbox alone', () => {
  const filter: BoardFilter = { mailbox: [3, 5], attributes: { 7: ['1'] } };
  assert.deepEqual(partFilter(filter, { attribute: 'mailbox' }, '5'), { mailbox: [5], attributes: { 7: ['1'] } });
  assert.deepEqual(partFilter({}, { attribute: 'mailbox' }, '3'), { mailbox: [3] });
});
