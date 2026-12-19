# 0084 — A board is filtered by one button, wherever it is shown

> Who wrote last as a switch is superseded by [0113](0113-who-wrote-last-is-a-filter-of-the-menu.md): it is a section of the menu of the filters.

> **Partly superseded by [0087](0087-a-board-header-says-the-board-above-what-narrows-it-below.md)**: the button of a list ends the line of its switch, not beside its search. The rest stands.
>
> Partly supersedes [0063](0063-the-process-is-a-kanban-and-the-first-thing-seen.md): its line of filters, one button per thing filtered on, and the conditions of a board kept said as a reminder.

## Context

The kanban of the process was filtered by a line of buttons beside its title: one per thing set, each with the values chosen and its own cross, then *More filters* for the rest ([0063](0063-the-process-is-a-kanban-and-the-first-thing-seen.md)). A board a member kept said its conditions in a line of its own instead, and could not be filtered further. The list of a step had only the switch of whose turn it is. Three heads for one question, and a line that grew with every value chosen, in French above all.

## Decision

**Every board, a kanban or a list, the process, a step or one kept, is filtered by one button that says how many things are filtered on, and opens a menu of them all.**

- **The menu is an accordion with a search**: a section per thing filtered on (where a thread stands, the mailboxes, each attribute with values, and who wrote last where no switch says it), folded, saying what is chosen; several values of several of them can be chosen without closing it. Its search finds a value in any section.
- **The button says a count, not values**: how many things are filtered on, those only the form of a board says included; its cross clears them all, or brings back the filter of a board kept.
- **A board kept has the head of the process.** Filtered otherwise on screen, the menu offers to save that to the board, for who manages it, or to keep it as a new one.
- **A list has the same button, small, beside its search**, and the switch of whose turn it is under its title, on every list. The list of a step leaves out where a thread stands, which its address says. A list filtered on more than whose turn it is is read as the process is read (ReadProcess, which now takes a search).
- **Drafts is dimmed where no reply waits.** ListThreads and ReadProcess say how many of the threads asked for, whoever wrote last, hold one, and a new email being written counts too; at none, the switch dims *Drafts*, unless it is what is shown. It keeps its place: left out, it moved the button of the filters, and its open menu, under the pointer.
- **The menu keeps its width**, whatever is ticked, and a value has a box in front, ticked when it is chosen.
- **The head of a list says when mail was last fetched on the hover of its fetch button**, to leave room for the button of the filters.

## Alternatives

Four menus were drawn side by side, and B was chosen:

- **A: two panes**, the things filtered on to the left, their values to the right. Clear, but wide: too wide beside a list.
- **B: an accordion with a search.** Taken: as narrow as a list, and as long as an organisation has attributes without a line growing.
- **C: every value of every thing at once, in columns.** Fast with three attributes, a wall with ten.
- **D: a query typed, `topic:sales`.** For who knows the names; nobody else.
- **Keep the line of buttons and the chips of the values chosen.** What [0063](0063-the-process-is-a-kanban-and-the-first-thing-seen.md) did: it took the height of a line of its own on every board, and a kept board said its conditions a second way.

## Consequences

- The specification: ReadProcess takes `search`; ListThreads and ReadProcess answer `drafts`. Nothing is kept, no migration.
- A list filtered on screen ticks only the threads it shows: a selection names a box and a search, not a filter.
- Every board is read by ReadProcess, a board kept as a list too, which has Since as every list has. ReadThreadsOfBoard, which read a board kept as a list since before the process was a kanban ([0063](0063-the-process-is-a-kanban-and-the-first-thing-seen.md)), and knew no moment, is gone with its route, `GET /api/boards/:id/threads`. A list of a board kept tells the hundred most recent threads of each step, where it told the two hundred most recent: merged, ordered as a list is, by when somebody else last wrote, and stopped at the last thread told of any step told in part, so that it shows no gap (`web/pages/in-one-list.ts`).
- The words of a filter beside the title, and of a value set, are gone from `public/i18n/`.

## What would reverse it

Members who filter often on one thing and find it two presses away: that thing then earns a place of its own on the line, as who wrote last has.
