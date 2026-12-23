# 0150 — A card names its mailbox where the member sees several

> **Superseded in part by [0151](0151-a-board-may-split-per-mailbox.md)**: a board may split per mailbox, the alternative set aside here, so that the mailbox of an email is said by the sub-board it is on.

> **Partly supersedes [0049](0049-a-thread-is-one-card-in-a-list-and-on-a-kanban.md)**, which named a shared mailbox alone, when the member saw several shared ones. **Adds to [0139](0139-a-card-leaves-out-what-its-board-says-of-every-card.md)** one more thing a card leaves out.

## Context

A card named the mailbox of its conversation only for a shared mailbox, and only when the member saw two shared ones or more ([0049](0049-a-thread-is-one-card-in-a-list-and-on-a-kanban.md)). Somebody who works alone and connected three mailboxes of their own saw no mailbox on any card, on boards that mix the three: what they came for, *I juggle several mailboxes*, was the one thing the board did not say. A member with a mailbox of their own beside one shared mailbox saw none either. The product owner asked for screens of the product that show several mailboxes on one board, and the product had none to show.

## Decision

**A card names the mailbox of its conversation wherever that tells conversations apart: when its board may show conversations of several mailboxes, shared or the member's own.**

- **Several, among those the member sees and the board keeps.** A member who sees one mailbox reads no name. A board whose filter keeps one mailbox says none on its cards, which would all say it alike ([0139](0139-a-card-leaves-out-what-its-board-says-of-every-card.md)); one that keeps two names each among those two. `mailboxesOnCards`, in `shared/board-definition.ts`.
- **By the name before its domain**, as before, with the whole address where the pointer rests; **by its whole address when another of those mailboxes has that name**, `ann@corp.example` beside `ann@club.example`, which is how one person's mailboxes are often named. `mailboxOnCard`, in `web/pages/mailbox-on-card.ts`.
- **Its glyph says whose it is**: several people for a mailbox every member uses, an envelope for one's own, as the page of the mailboxes says them.

## Alternatives

- **Keep naming shared mailboxes alone.** A card of one's own mailbox then says nothing, which reads as *mine*; true for a member with one mailbox of their own, and silent for whoever has several, alone or in a team.
- **Name a mailbox of one's own only when the member has several of their own.** Two rules for one line of a card, and a member with one of each kind would read a name on some cards and none on the others.
- **A split of the board by mailbox.** A board per mailbox is one more thing to keep, and what was asked is to see them together; the filter *Arrived in* already narrows a board to one.
- **The name the mailbox was given, or its domain when two names are alike.** A mailbox has no name of its own but its address ([0030](0030-a-mailbox-is-connected-once-on-the-installation.md)), and a domain alone names no mailbox where two of them share it.

## Consequences

- The browser alone: no operation, no specification, no migration. `ThreadCardEntry` says `mailbox`, with whether it is shared, where it said `shared`; the class of the style sheet is `thread-card__mailbox`.
- A member who sees one shared mailbox beside their own now reads a name on every card of a board that mixes them, where they read none.
- [US-40](../1-user-stories.md#us-40--share-a-mailbox-without-stepping-on-each-other) and [US-91](../1-user-stories.md#us-91--work-from-a-board) say it.

## What would reverse it

Members who see several mailboxes and find the name on every card to be noise, on boards where the mailbox is not what they sort by; or names before the domain that are alike so often that most cards carry a whole address and the last line of a card no longer fits.
