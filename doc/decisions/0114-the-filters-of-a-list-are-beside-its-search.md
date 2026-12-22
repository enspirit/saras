# 0114 — The filters of a list are beside its search, at the end of its head

> *The kanban stands as it is* is superseded by [0140](0140-every-board-head-ends-with-the-same-icons.md): a kanban's head is a list's.

> **Partly supersedes [0087](0087-a-board-header-says-the-board-above-what-narrows-it-below.md)**: a list has no second line of controls under its head. The kanban stands as it is.

## Context

The head of a list said the board on its first line, and what narrows it on a second: who wrote last, then the button of the filters at its end (0087). Since who wrote last went into the menu of the filters ([0113](0113-who-wrote-last-is-a-filter-of-the-menu.md)), that second line held one small funnel at its right, under the icons of the first, and a whole line of height for it. The product owner asked that the filters move right of the loop of the search.

## Decision

**On a list, the button of the filters is in the head, right of the loop of the search, then Fetch and the menu ⋯.** It is a glyph and its count, as tall as the icons beside it (medium, [decision 0069](0069-a-control-has-one-height-one-radius-one-padding.md)), pressed with its cross once something is filtered. The line under the head is gone; the search still opens its field on a line of its own.

## Alternatives

- **Keep the second line** for what may narrow a list later. Today it holds one button, and the space a list gives its threads is what it is for.
- **The filters left of the loop.** What narrows comes before what is searched in the kanban, but there the button carries its word; on a list, the loop opens the field under the head and the funnel opens a menu under itself, and the product owner named the right.

## Consequences

- The browser alone: no operation, no specification, no migration. `MailboxView` loses `controls` and puts `filters` in its end; `FilterButton` takes `iconOnly` in place of `small`.
- With something filtered, the head holds a joined button and its cross among the icons: the title gives way first, cut, as it already does.

## What would reverse it

A second control that narrows a list and belongs in sight: then a line under the head again, the filters with it.
