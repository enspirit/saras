# 0117 — A board may split into sub-boards, one per value of an attribute

> **Added to by [0151](0151-a-board-may-split-per-mailbox.md)**: a board may also split per mailbox.
>
> Amended by [0145](0145-a-split-board-has-a-sub-board-for-what-has-no-value.md): a sub-board comes first for the threads that have no value, while there are some.
>
> Third of the changes of [the proposal of the board folders](https://claude.ai/artifact/7wiG7v84kyc4uhULpxMgQw), after [0115](0115-a-board-filters-as-its-filters-menu-does.md) and [0116](0116-the-menu-counts-with-the-threads-alone.md).

## Context

All conversations has an entry per step under it, each a list of the conversations that stand there. The boards a member keeps have nothing of the kind: the product owner asked that any board be a folder of the kind, with optional sub-boards per attribute, each keeping its board's filter and its own value, shown as the board says.

## Decision

**A board may split into sub-boards, one per value of an attribute of the organisation; it does not until its form says so.**

- A board says how it splits, when it does (`split`: the key of the attribute, and how its sub-boards are shown, a list or a kanban). Split by where a thread stands, its sub-boards are lists: a kanban of one step would be one column.
- **A sub-board is no row.** It is its board's filter with its value for that attribute (`partFilter`), at the address of its board with that value (`#/boards/3?part=2`). The values are those of the attribute its board's filter keeps, every one when it keeps none, in the order of the attribute. ListBoards, CreateBoard and EditBoard tell them (`parts`), each with its count, in the statement that counts the boards ([0116](0116-the-menu-counts-with-the-threads-alone.md)).
- **In the menu, a board that splits has its sub-boards set in under it** along a line, smaller, each with one number, with no frame. A chevron in the place of its icon, under the pointer, closes it; which ones are closed is kept in the browser. A sub-board of a step shows the icon of the step; one of a value, the colour of that value.
- A filter changed on a sub-board is not kept on its board: the filter of the sub-board is not the board's. It may still be kept as a new board.

## Alternatives

- **Generalise the steps of All conversations** is what this does, the other way round: the boards a member keeps gain what All conversations had. All conversations itself becomes a board that splits by where a thread stands in the next change, and its steps sub-boards of it.
- **A sub-board as a row of `boards`, with a parent.** Each would have to be made, kept in step with the values of the attribute and with its board's filter, and arranged; a value added would have no sub-board until somebody made it. A split said once, on the board, follows the attribute.
- **A table of the values of a split.** The values are the attribute's already.

## Consequences

- Migration 0049 adds `boards.split_json`, empty for every board there is: a server of the version before neither reads nor writes it, and a board it changes keeps its split.
- CreateBoard and EditBoard refuse a split by an attribute the organisation does not have (`boards.splitUnknown`), and by where a thread stands shown as kanbans (`boards.splitKanbanByStep`).
- An attribute deleted leaves the split of a board on it with no sub-board: the board is shown as before, a single entry with its count.
- What sweeps the boards sweeps a split with them, a column of their row: the end of a membership, the deletion of an organisation, the seeds (the demo and the Background say none).

## What would reverse it

Members who want a sub-board that no value names (a "No value" sub-board is the next step of the proposal), or sub-boards of their own choosing: then a sub-board becomes a row.
