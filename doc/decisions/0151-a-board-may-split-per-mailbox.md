# 0151 — A board may split per mailbox

> **Partly supersedes [0150](0150-a-card-names-its-mailbox-where-the-member-sees-several.md)**, which set aside a split of the board by mailbox. **Adds to [0117](0117-a-board-may-split-into-sub-boards.md)** one more thing a board splits by.

## Context

A card names its mailbox where its board may show several ([0150](0150-a-card-names-its-mailbox-where-the-member-sees-several.md)): a short name in grey at the foot of a card, which a screen of the product, at the size of a page of a website, does not make read. The product owner asked for screens that say at once which mailbox an email belongs to, and named the way: a board split per mailbox, each sub-board named after its mailbox. A board splits already, into a sub-board per value of an attribute ([0117](0117-a-board-may-split-into-sub-boards.md)); the filter *Arrived in* already narrows a board to some mailboxes ([0115](0115-a-board-filters-as-its-filters-menu-does.md)).

## Decision

**A board may split into a sub-board per mailbox, as it splits per value of an attribute: its form offers *Mailbox* among what it splits by.**

- **The split says `mailbox` where it says the key of an attribute**: no key of an attribute is a word but `status` (`BY_MAILBOX`, `shared/board.ts`). Its sub-boards are lists or kanbans, as the member chooses.
- **A sub-board per mailbox its filter keeps, among those the member may use**, shared ones first, as the page of the mailboxes lists them; by its number (`#/boards/3?part=1001`). Its filter is its board's with that mailbox alone (`partFilter`), so its cards name none ([0150](0150-a-card-names-its-mailbox-where-the-member-sees-several.md)).
- **A shared board split so shows each member their own sub-boards**: the shared mailboxes, and theirs. A mailbox disconnected, or one a member may no longer use, leaves no sub-board, as a value deleted does.
- **In the menu, a sub-board is named as a card names its mailbox**: by the name before its domain, by its whole address when another has that name, with the glyph that says whose it is.

## Alternatives

- **Generalise the attributes: a mailbox as a value of an attribute, given by a sorting rule.** The mailbox of a conversation is a fact of where it arrived, not something given and changed by hand; an attribute would be kept in step with every mailbox connected and disconnected, and could be wrong.
- **Generalise 0117 into sub-boards of any condition of the filter**, who wrote last among them. Those are facts of the emails, which the menu does not count ([0116](0116-the-menu-counts-with-the-threads-alone.md)); the mailbox is a fact of the thread, counted as an attribute is.
- **A tooltip on cards, or the mailbox said louder on each card.** It is said on cards already; a tooltip shows on no screenshot.
- **A board per mailbox, each with its filter *Arrived in*.** Possible already, and one board more to keep per mailbox; a split follows the mailboxes connected.

## Consequences

- No migration, and no operation: CreateBoard and EditBoard accept a split by `mailbox` (it is not refused as `boards.splitUnknown`), and ListBoards, CreateBoard and EditBoard tell its sub-boards, counted in the same statement as every board. A server of the version before shows such a board as one with no sub-board, as it does a split by an attribute deleted.
- The specification of the boards says it: the condition *a board splits by an attribute of the organisation, or by mailbox*, and an example of CreateBoard.
- What sweeps the boards sweeps the split, a column of their row; the mailboxes are not touched.
- The browser keeps the mailboxes beside the boards when a board splits by them, to name its sub-boards in the menu.
- [US-90](../1-user-stories.md#us-90--make-a-board) says it.

## What would reverse it

Members who split by mailbox and then filter each sub-board the same way, who want the mailboxes as columns of one kanban rather than sub-boards; or a mailbox that becomes something given by hand, which would make it an attribute.
