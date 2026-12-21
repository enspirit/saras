# 0128 — What is filtered is kept from the menu of the filters

> **Changes [0118](0118-a-member-s-filters-follow-them-from-board-to-board.md)** where it put *Save to this board* and *Keep as a board* in the menu ⋯ of a board.

## Context

Since [0118](0118-a-member-s-filters-follow-them-from-board-to-board.md), what a member filtered a board on was kept from the menu ⋯ of the board: *Save to this board* on one they manage, *Keep as a board* anywhere. Filtering is done in the menu of the filters, and keeping it was a second menu to find. The product owner asked for both in the menu of the filters.

## Decision

**Once a board is filtered otherwise than its own, the foot of the menu of the filters offers to keep it, between *Reset* and *Apply*: *Save to this board* on a board kept that the member manages and that is not a sub-board, *Create a board* on any other.**

- One of the two, never both: the foot of the menu has room for three buttons on a phone. Who wants a new board from a board they manage makes it from All conversations, or from the board's form.
- The menu ⋯ of a board keeps what is done to the board now and then: fetching, its form.
- *Keep as a board* is called *Create a board*, in the product owner's words.

## Alternatives

- **Keep them in the menu ⋯** ([0118](0118-a-member-s-filters-follow-them-from-board-to-board.md)): the product owner changed their mind on using it.
- **Both choices at the foot of the menu, on a board one manages.** Four buttons do not fit the foot of the menu on a phone.

## Consequences

- [US-90](../1-user-stories.md#us-90--make-a-board) and [the design](../4-design.md) say it. Nothing of the server changes.

## What would reverse it

Members who manage boards and look for a way to make a new board from one, and do not find it.
