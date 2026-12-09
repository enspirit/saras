# 0047 — A board says how it is shown

## Context

A board was a list, and a button on the screen showed it as a kanban ([0046](0046-a-board-shows-threads.md)): the choice was in the address (`?view=kanban`) and nowhere else. A board made to follow work through the steps opened as a list each time, for each member; the menu showed every board with the same icon, whatever it was for.

## Decision

- **How a board is shown is part of what it is**: a list or a kanban (`boards.mode`), given with its name and its filter when it is made or changed (CreateBoard, EditBoard), and told with it (ListBoards).
- **It is shown that way to everyone who sees it.** The address of a board is the same either way, and the switch on the screen is gone.
- **Its icon says which**, in the menu and on the board.

## Alternatives

- **A preference of each member**, kept beside the order they give their boards. Rejected: a kanban is what a board is made for, as its filter is, and a shared board is one way of looking at the mail that a team agrees on.
- **Keep the switch, and remember the last choice in the browser.** Rejected: it is kept nowhere a colleague or another browser finds it, and the menu could not say it.

## Consequences

- Migration `0022-a-board-says-how-it-is-shown` adds the column; the boards made so far are lists.
- A board is given whole: a client that does not say how it is shown is refused, as one that does not say whether it is shared.
- Who does not manage a shared board cannot see it the other way. They make a board of their own with the same filter.
- An address kept with `view=kanban` shows the board as its definition says.

## What would reverse it

Members who want a shared board each their own way, often enough to ask: that would be a preference of the member over what the board says, not the mode leaving the board.
