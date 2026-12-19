# 0113 — Who wrote last is a filter of the menu, among those of the process

> **Partly supersedes [0063](0063-the-process-is-a-kanban-and-the-first-thing-seen.md), [0084](0084-a-board-is-filtered-by-one-button-wherever-it-is-shown.md) and [0087](0087-a-board-header-says-the-board-above-what-narrows-it-below.md)**: who wrote last is no longer a switch beside the filters, on a kanban or a list. The rest stands.

## Context

Who wrote last was a switch beside the button of the filters: *All*, *They wrote*, *We wrote*, *Drafts* on a wide kanban, in shorter words on a list, and a section of the menu only where the kanban had no room for it (0063, 0084). It was kept in sight so that Them and Us became a habit (0087). The head of a board has filled since: since when, the search, the list or the kanban, Fetch, the menu ⋯. The menu of the filters set its sections one after the other with no order but the one they were found in: where a thread stands, the mailboxes, then each attribute. The product owner asked that the switch go, that who wrote last be in the menu, and that the menu be ordered: where a thread stands and who wrote last are the process; attributes are another thing.

## Decision

**Who wrote last is a section of the menu of the filters, everywhere, and the menu sets its sections under two titles.**

- **Process**: where a thread stands (but on the list of a step, whose address says it), who wrote last, the mailboxes where there are several.
- **Your attributes**: the values of each attribute of the organisation, as the form of a board already titles them.
- **Who wrote last** offers *They wrote last*, *We wrote last* and *We are drafting*, in the words of a card, one at a time; *We are drafting* is left out where no reply waits, unless it is what is chosen. Choosing nothing is *All*.
- **The cross of the button** takes every filter away, who wrote last too: no switch keeps it apart any more.

## Alternatives

- **Keep the switch on a wide kanban** and put it in the menu only elsewhere, as before. One question asked two ways depending on the width of a screen, and the head stays full.
- **Three titles**, the mailboxes under one of their own. The mailboxes are neither where a thread stands nor an attribute; a title for one section, often absent, says little. They go with the process, which they belong to more than to what an organisation describes.

## Consequences

- The browser alone: no operation, no specification, no migration. The filter in the address (`lastWord`, `drafting`) is the same, so a link of before opens the same board.
- `FilterSection` has a `group`, drawn as the title of a menu (`MenuGroup`) before the first section of it the search leaves.
- US-98 and [the design](../4-design.md) say so.

## What would reverse it

Members who filter on who wrote last many times a day and find a menu too far: then a switch comes back, or the button says the turn chosen beside its count.
