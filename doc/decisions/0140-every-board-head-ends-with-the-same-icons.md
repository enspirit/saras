# 0140 — Every board's head ends with the same icons, in the same order

> **Partly supersedes** [0087](0087-a-board-header-says-the-board-above-what-narrows-it-below.md) (the head of a kanban on one line, its filters by name after a hairline, when mail was fetched said at its end), [0110](0110-the-process-is-shown-as-a-kanban-or-a-list.md) (the button that shows the process the other way), [0114](0114-the-filters-of-a-list-are-beside-its-search.md) (the kanban standing as it was) and [0118](0118-a-member-s-filters-follow-them-from-board-to-board.md) (on a phone, the filters before the loop).

## Context

Each of those records decided one head, and the heads drifted apart. A list put its icons at the end of its line; a kanban put them right after its title, then its filters as a word after a hairline, then when mail was fetched. All conversations had one more icon, list or kanban, before Fetch, and no ⋯; a board kept had ⋯. On a phone the funnel came before the loop, on a wide screen after it. The product owner asked for a few simple rules, held everywhere.

## Decision

**The head of every board is its title, then at the end of its line the same icons in the same order: Search, Filters, Fetch, ⋯.** A list or a kanban, a board, a sub-board, a step or All conversations, wide or on a phone.

- **Icons only.** The filters are the funnel and their count, pressed with their cross once something is filtered, as on a list ([0114](0114-the-filters-of-a-list-are-beside-its-search.md)). When mail was last fetched is the tooltip of Fetch, on a kanban as on a list.
- **What is done to the board now and then is in ⋯**: *Show as a list* or *Show as a kanban* on All conversations, *Change this board* for who manages a board kept; on a phone, Fetch and *Since when* first, as before.
- **An icon is missing only where it cannot apply**: Fetch on a phone, which has it in ⋯; ⋯ on a wide screen where it holds nothing (a step, or a board the member does not manage).

## Alternatives

- **Keep the kanban's head on one line with its filters by name.** It said *Filters* in words, but a kanban and a list then read as two products, and the word is what made the head of each differ.
- **Fetch in ⋯ everywhere**, so that ⋯ is always there. Three icons, but fetching is what a member does most in a head, and it leaves sight.
- **The list or kanban button kept in the head.** It is chosen once and kept by the browser; in the head it is the icon that made All conversations unlike every other board.
- **On a phone, the filters before the loop**, so that the loop keeps its place as they grow. One order everywhere is the rule asked for; the loop moves by the width of a count.

## Consequences

- The browser alone: no operation, no specification, no migration. `KanbanView` takes its filters at the end of its head, as `MailboxView` does, and no longer measures them to put them under its title, nor says `meta`; `processFilters` and the key `boards.filters` are gone; `processToggle` is a choice of the menu ⋯.

## What would reverse it

Members who miss the word *Filters* on a kanban and do not find the funnel; or members who switch All conversations between a list and a kanban often enough that one more click counts.
