# 0121 — A kanban on a phone has the head of a list and a column per screen

## Context

On a phone the process is a list ([decision 0110](0110-the-process-is-shown-as-a-kanban-or-a-list.md)), but a board a member kept as a kanban stayed one: the head of a wide screen, since when beside the title and *Filters* in words after a hairline, and columns of a wide screen, side by side, the next one cut at the edge. A list on a phone has a head of its own ([decision 0118](0118-a-member-s-filters-follow-them-from-board-to-board.md)). The product owner found that the head of a wide screen had no place on a phone, and asked that a kanban seen there show each column on the whole screen, a swipe going to the next or the previous one.

## Decision

**On a phone, a board shown as a kanban has the head of a list, and shows one column at a time.**

- **Its head is a list's**: its title, on two lines at most; since when, which the menu ⋯ offers until a moment is chosen; then the glyph of the filters, the loop of the search and the menu ⋯, which holds fetching too.
- **Each column takes the width of the screen**, still drawn as a column of a kanban, on its ground and with its corners, its name larger at its head: a swipe goes to the next one, or back, and stops there (CSS scroll snapping, no code of ours); each column scrolls its own cards.
- **A dot per column, under the head**, the one in view filled, says that there are others, and where one is; a tap on a dot shows its column.
- The cross that closes a thread opened over it is level with the step at the other end of the line, as the way back of a thread beside a list is.

## Alternatives

- **Show a kept kanban as a list on a phone, as the process is.** Rejected: who keeps a board as a kanban wants its columns, and the product owner asked for them.
- **The names of the steps as tabs, under the head.** Not taken now: five names do not fit the width of a phone without scrolling themselves, and the head of each column already says its name.
- **The next column peeking at the edge.** Rejected: asked for the whole screen; the dots say there is more.

## Consequences

- A card is not dragged from a column to another on a phone, which a finger did not do before either: it is moved from the thread, by its steps.
- The dots are drawn on every kanban, and shown on a small screen only.

## What would reverse it

Members who lose their way among the columns with dots alone: the names of the steps would then come under the head, as tabs.
