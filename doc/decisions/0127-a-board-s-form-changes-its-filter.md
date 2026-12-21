# 0127 — A board's form changes its filter, with the menu of the filters

> **Changes [0115](0115-a-board-filters-as-its-filters-menu-does.md)** where it said that the form of a board lists no conditions: what a board filters on is unchanged.

## Context

Since [0115](0115-a-board-filters-as-its-filters-menu-does.md) the form of a board said its name, how it is shown and whether it is shared, and nothing of what it shows: its filter was changed on the board, with *Save to this board* in its menu ⋯, which a sentence of the form explained. The product owner found it unclear: who opens the settings of a board expects to see, and change, which conversations it keeps there, without an explanation.

## Decision

**The form of a board has the button of the filters of a board, and under it what the filter keeps, line by line.**

- The menu is the one of the head of a board ([`process-filters.ts`](../../software/saras/web/pages/process-filters.ts)): the same sections, in the same order, the same search, *Reset* and *Apply*. Its cross removes every filter.
- What is chosen is the form's until it is saved, and what the board shows now, beside it, follows each change.
- The form says nothing else of how a filter is changed: *Save to this board* stays on the board, for who filtered there.

## Alternatives

- **Show the filter, read only, with a link to the board.** Done first, the same morning: the product owner asked for it to be changed in place.
- **Give the form its own conditions, a line per thing, as before [0115](0115-a-board-filters-as-its-filters-menu-does.md).** A second way to say the same filter: the menu says it already, and a member knows it from the board.

## Consequences

- [US-90](../1-user-stories.md#us-90--make-a-board) says it. EditBoard and CreateBoard already take a filter: nothing of the server, the specification or the schema changes.

## What would reverse it

Members who change a board's filter on the board and never in its form, or who are confused by two places to change it.
