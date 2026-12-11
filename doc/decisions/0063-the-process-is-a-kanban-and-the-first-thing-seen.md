# 0063 — The process is a kanban, and the first thing seen

> **Amends [0057](0057-every-list-of-threads-is-a-board-said-by-its-definition.md)**: the board of every step at once was a list, in no menu, where a search went beyond its step. It is now the process: a kanban, the first entry of the menu.

## Context

A newcomer who connected a mailbox landed in a list, *In our camp*, which was empty: everything they had stood in *To sort*, another entry of the menu. That threads move between five steps, by their hand, was said by five entries under a heading and by the path in the header of a thread, once one was open. Nothing showed the workflow as a whole, and the screen that does, a kanban, was only reached by making a board and choosing its mode.

The board of every step at once existed already ([0057](0057-every-list-of-threads-is-a-board-said-by-its-definition.md)), as the list a search leads to.

## Decision

- **The board of every step is the process, and it is a kanban**: a column per step, the cards dragged from one to another. Its definition says so (`definitionOfEveryStep`), and no screen was written for it.
- **It is the first entry of the menu, named *Your process*, and where one starts**: an address that names no page leads to it (`home`, `web/navigation.ts`). It is at `#/process`.
- **The steps are its children**: set in under it along a line, always shown, each with its count. The heading they stood under is gone: the entry says it.
- **Searched, it is a list.** A kanban is not searched; the search that goes beyond a step still leads to every step at once, at the same address with what is searched. `#/search`, where it was, still leads there.
- **A small screen keeps the steps.** Below 860 px the bar at the bottom holds the five steps without the process, and one starts in *In our camp*.

## Alternatives

- **A tree that folds.** Rejected: five children do not need hiding, a chevron is one more thing to learn, and folded, the counts that say where work waits are gone.
- **Keep the heading, and add the kanban as a sixth entry.** Rejected: it reads as one more list among six, where it is the whole of which the five are parts.
- **A tour that explains the workflow.** Rejected for what a screen can show by itself: fourteen cards in *To sort* and four empty columns say what is to be done.
- **The kanban on a small screen too.** Rejected: one column fits, and a column alone is the list of a step, which the bar already leads to.

## Consequences

- The kanban of the process reads the 200 most recent threads of every step at once, as a kanban a member kept does: in a mailbox with a long past, what is solved and archived takes room that older threads to sort would need. Each column read for itself is the answer; it is not done.
- The getting-started path still ends in the first email to sort, not on the kanban.
- The addresses of the steps do not change.

## What would reverse it

Members who work from one step all day and find the kanban in their way each morning: then where one starts would be theirs to say, and the process would stay the first entry.
