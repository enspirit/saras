# 0087 — A board's head says the board above, and what narrows it below

> The head of a kanban, its filters by name after a hairline and when mail was fetched at its end, are superseded by [0140](0140-every-board-head-ends-with-the-same-icons.md): every head ends with Search, Filters, Fetch, ⋯.

> The second line of a list is superseded by [0114](0114-the-filters-of-a-list-are-beside-its-search.md): its filters are beside its search, on the first.

> Who wrote last as a switch is superseded by [0113](0113-who-wrote-last-is-a-filter-of-the-menu.md): it is a section of the menu of the filters.

> The entry *I have seen everything here* of its menu ⋯ is superseded by [0108](0108-i-have-seen-everything-is-said-in-one-place.md).

> Partly supersedes [0084](0084-a-board-is-filtered-by-one-button-wherever-it-is-shown.md): the button of the filters of a list beside its search, and [0082](0082-a-board-highlights-what-changed-since-a-moment.md): the control of a moment on the line of the switch.

## Context

The head of a list held, on its first line, the title, the loop of the search, the button of the filters, Fetch and the pencil of the form of a board kept; on its second, the switch of who wrote last and the control of a moment, a lone glyph until one was chosen. Three kinds of things shared two lines with no rule: what is seen (search, filters, switch, moment), what is done to the board (fetch, edit), and its name. The button of the filters, pressed once something was filtered, read as the main action; the glyph of the moment said neither what it was nor that it was on. The kanban said the same things in yet another order.

## Decision

**The first line of a board's head is the board: its title, what changed in it since a moment, then at its end the search, Fetch and a menu ⋯ of what is done to it now and then. The second line narrows what is seen: who wrote last, then the filters at its end.**

- **The control of a moment sits beside the title**, and says how many conversations changed since, in a badge: the number the menu says beside the board. On a list, where room is short, it has no chevron, the badge takes the place of the time once something changed, and its cross is the last row of its menu.
- **A menu ⋯ ends the head**: the form of a board kept, for who manages it, and *I have seen everything here*. The pencil is gone from the line.
- **The search is at the end of the head, as tall as Fetch beside it**, and still opens its field on a line of its own.
- **On a kanban wide enough the two lines are one**, in the same order: title, moment, a hairline, switch, filters; then Fetch and ⋯. Where the filters do not fit they go under the title and the moment stays beside it; on a phone the moment goes with them, and when mail was fetched is the tooltip of Fetch alone.

## Alternatives

Four heads were drawn, each as a kanban, a list and on a phone, in English and French, and A was chosen:

- **A: the board above, what narrows it below.** Taken: each control sits with its kind, the switch stays in sight, a list, a kanban and a phone read alike.
- **B: a search field, always open, with the filters inside its end.** As a mail client does; a third line on a list, and a list no longer like a kanban.
- **C: one View button** that says who wrote last, the moment and the filters, and opens them. The shortest head, but the switch a click away, and the switch is what makes Them and Us a habit.
- **D: who wrote last as tabs**, each with how many changed. The strongest sign of where one is, but tabs read as places, not as a filter, and the title line kept five icons.
- **Leave the head as it was.** The member who asked found it only half convincing.

## Consequences

- No operation, no specification, no migration: the browser alone. `MailboxView` and `KanbanView` take what a board highlights (`highlight`); the filters of a list end the line of its controls.
- `SinceControl` takes how many changed and says it in a badge; short, it has no chevron and no cross.
- A long title gives way, cut, before the controls of its line: on a phone, in French, *Dans notre camp* loses its last letters beside a moment said by its time.

## What would reverse it

Members who edit the boards they manage often and miss the pencil; or members who never turn the moment off and find its place beside the title noisy.
