# 0145 — A split board has a sub-board for what has no value, while there is some

> **Amends [0117](0117-a-board-may-split-into-sub-boards.md)**: a thread of a board with no value of the attribute it splits by is no longer in none of its sub-boards.

## Context

A board split by an attribute has a sub-board per value (0117). A thread that has no value of it was on the board and in none of them. A board split by the category, as a furnishing may give ([0144](0144-a-furnishing-gives-the-work-and-what-is-set-aside.md)), starts with every sub-board empty, since nothing has a category yet, and nothing says where its conversations are.

The product owner asked for a first sub-board, undecided, present only when a conversation has no value.

## Decision

**A board split by an attribute of the organisation has, before the others, a sub-board of the threads that have no value of it, told while it keeps one.**

- **A filter may name no value.** Among the values of one of the organisation's attributes, `none` keeps the threads that have none of it (`NO_VALUE`, `shared/board.ts`). The sub-board is its board's filter with that, as every sub-board is its board's filter with its value.
- **It is told only while it keeps a thread**: counted and empty, it is not among the sub-boards. A sub-board of a value stays, empty or not: one drops a card there.
- **Where a thread stands is never lacking**: a board split by it has no such sub-board.
- **A board whose filter names values of the attribute it splits by** has the sub-boards its filter keeps, as before: this one only when the filter names `none`.
- It is called *Undecided* (*À définir*), whatever the attribute.

## Alternatives

- **Count them on the board alone.** What 0117 did: the count of the board was more than the sum of its sub-boards, and nobody found the difference.
- **Always show it**, as a value's. One line more in the menu of every split board, empty most of the time once the rules give the attribute.
- **A value of the attribute**, *Undecided*, given to every thread. A value nobody chose, kept on every thread and to be kept in step with each attribute's values.
- **Offer no value in the menu of the filters too.** It follows from this, and is not done here: a filter that names `none` is read, but the menu does not show or offer it yet.

## Consequences

- No table, no migration: one condition written otherwise. A server of the version before reads `none` as a value no thread has, and tells one sub-board fewer.
- The sub-boards of such a board now count every thread of it.
- A board that filters on whose turn it is is not counted (0116): its sub-board of no value is told always.

## What would reverse this

An attribute that most threads never get, whose *Undecided* is the whole board for ever: then a board says whether it wants it.
