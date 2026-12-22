# 0110 — The process is shown as a kanban or as a list, as the member chooses

> The button that shows the process the other way is superseded by [0140](0140-every-board-head-has-the-same-icons.md): it is a choice of the menu ⋯.

> Amended by [0144](0144-a-furnishing-gives-the-work-and-what-is-set-aside.md): the process is a list until a member chooses the kanban.

> **Amends [0063](0063-the-process-is-a-kanban-and-the-first-thing-seen.md)**: the process is still a kanban until a member says otherwise.

## Context

*All conversations* was a kanban, a column per step (0063), and a list only when searched from a step. A board a member keeps is a list or a kanban as its form says; the process has no form. A member who works through their mail one thread after another, with the one read beside the others, had no way to see every step in one list but to search for nothing in particular. The product owner asked that it be easy to change.

## Decision

**A button at the end of the head of *All conversations*, before Fetch, shows it the other way: a kanban as a list, a list as a kanban.** The choice is kept in this browser, and the process opens so until the member changes it.

- **As a list**, the process is the list a search beyond a step already gave: every step, newest first, filtered as the kanban was, the one read beside it. Searched, it is a list either way.
- **A kanban has a search too**, its loop before the button, as a list has: what is typed there leads to the list, as searched, the keyboard still in its field; searched no more, it is a kanban again. A kanban is still not searched in its columns.
- **Its entry in the menu** takes the glyph of how it is shown.
- **The steps and the boards a member keeps** do not have the button: a step is a list, and a kept board says how it is shown in its form.

## Alternatives

- **In the address** (`?as=list`), as a filter is. Shared with the link, but forgotten as soon as the member opens the process from the menu, which is how it is opened.
- **Kept by the server, for the member.** Followed from one browser to another, but an operation, a column and a migration for what the browser can keep, as it keeps the moment a board highlights.
- **A `Segmented` of two glyphs** in the head. Says both at once, but takes the room of two buttons in a head already full, beside the switch of who wrote last.
- **Keep a board of every step as a list.** It works today, but it is a second *All conversations* in the menu, with its own name.

## Consequences

- No operation, no specification, no migration: the browser alone. The list reads the threads of every step as the search beyond a step did.
- US-23 and [the design](../4-design.md) say so.

## What would reverse this

Members who want the list on one computer and the kanban on another, and are surprised it does not follow them: then it is kept by the server. Or nobody pressing it.
