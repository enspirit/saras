# 0140 — Every board's head has the same icons, in the same places

> **Partly supersedes** [0087](0087-a-board-header-says-the-board-above-what-narrows-it-below.md) (the head of a kanban on one line, its filters by name after a hairline, when mail was fetched said at its end), [0110](0110-the-process-is-shown-as-a-kanban-or-a-list.md) (the button that shows the process the other way), [0114](0114-the-filters-of-a-list-are-beside-its-search.md) (the kanban standing as it was) and [0118](0118-a-member-s-filters-follow-them-from-board-to-board.md) (on a phone, the filters before the loop).

## Context

Each of those records decided one head, and the heads drifted apart. A list put its icons at the end of its line; a kanban put them right after its title, then its filters as a word after a hairline, then when mail was fetched. All conversations had one more icon, list or kanban, before Fetch, and no ⋯; a board kept had ⋯. On a phone the funnel came before the loop, on a wide screen after it. The product owner asked for a few simple rules, held everywhere.

## Decision

**The head of every board is its title, then at the end of its line the same icons in the same order: Search, Filters, Fetch, ⋯.** A list or a kanban, a board, a sub-board, a step or All conversations, wide or on a phone. On a kanban on a wide screen the loop of the search stays beside the title, and becomes its field when pressed, on the same line, where the room is, until it is left empty: what is typed there leads to a list ([0110](0110-the-process-is-shown-as-a-kanban-or-a-list.md)).

- **Icons only.** The filters are the funnel and their count, pressed with their cross once something is filtered, as on a list ([0114](0114-the-filters-of-a-list-are-beside-its-search.md)). When mail was last fetched is the tooltip of Fetch, on a kanban as on a list.
- **What is done to the board now and then is in ⋯**: *Show as a list* or *Show as a kanban*, on every board, then *Change this board* for who manages a board kept; on a phone, Fetch and *Since when* first, as before.
- **Shown as a list or a kanban is the member's, in this browser, for each board**, as it was for the process alone ([0110](0110-the-process-is-shown-as-a-kanban-or-a-list.md)). What a board says is where it starts: the process a kanban, a step a list, a board kept or a sub-board as its form says. A step as a kanban is the process filtered on that step, the columns of the others folded. A phone, which has no ⋯ entry for it, shows the process and a step as lists and a board kept as its form says.
- **An icon is missing only where it cannot apply**: Fetch on a phone, which has it in ⋯.

## Alternatives

- **Keep the kanban's head on one line with its filters by name.** It said *Filters* in words, but a kanban and a list then read as two products, and the word is what made the head of each differ.
- **Fetch in ⋯ everywhere**, so that ⋯ is always there. Three icons, but fetching is what a member does most in a head, and it leaves sight.
- **The list or kanban button kept in the head.** It is chosen once and kept by the browser; in the head it is the icon that made All conversations unlike every other board.
- **Shown as a list or a kanban changes the board kept, for who manages it.** A shared board would look alike for everyone, but a member who does not manage it would have no such choice, and the menu would differ from board to board again.
- **On a phone, the filters before the loop**, so that the loop keeps its place as they grow. One order everywhere is the rule asked for; the loop moves by the width of a count.

## Consequences

- The browser alone: no operation, no specification, no migration. `KanbanView` takes its filters at the end of its head, as `MailboxView` does, and no longer measures them to put them under its title, nor says `meta`; `processFilters` and the key `boards.filters` are gone; `processToggle` is `shownToggle`, a choice of the menu ⋯ on every board, and `shownAs` says how a board is shown; this browser keeps the choice of a board other than the process under `saras.shown`. The mode in the form of a board is where it starts, and a member's choice wins over it, in their browser only.

## What would reverse it

Members who miss the word *Filters* on a kanban and do not find the funnel; or members who switch All conversations between a list and a kanban often enough that one more click counts.
