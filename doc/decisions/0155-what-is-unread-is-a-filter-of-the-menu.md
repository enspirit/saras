# 0155 — What is unread, or read, is a filter of the menu, and of a board

> **Adds to [0113](0113-who-wrote-last-is-a-filter-of-the-menu.md) and [0115](0115-a-board-filters-as-its-filters-menu-does.md)** one condition: only what is unread, or only what is read. The rest stands.

## Context

Since [0112](0112-a-member-reads-an-email-and-its-mailbox-is-told.md) a card says how many of its emails are unread, but a member could not look at those conversations alone. The product owner asked to see unread emails only, by a filter or by the menu of what the boards highlight since a moment; then for both values, *Unread* alone in its section looking unfinished.

## Decision

**The section *Reading* of the menu of the filters, under who wrote last, offers *Unread* and *Read*, one at a time: a board then shows only the conversations that are so.**

- **A conversation is unread while one of its emails is, and read otherwise**: the two share every conversation between them. Choosing neither is everything, so choosing one takes the place of the other.
- **It is a condition of a filter as the others are**, `unread`, a boolean: true, false, or not said. It combines with them and with a moment highlighted, is said in the address, follows the member from board to board ([0118](0118-a-member-s-filters-follow-them-from-board-to-board.md)), and may be kept as a board.
- **The thread open stays in a list of what is unread once it is read**, in its place, no longer bold, until another is opened or none is. Reading it takes a second, and its line would otherwise go from under the reader. Renamed, merged or given a value, it stays too: it gives way to the next one only when it would leave the list unread as well. On a kanban, whose cards are not read again under an open thread, it goes when the thread is closed.
- **A new email being written** is on a board of what is read, if the rest of the filter keeps it, and on none of what is unread: nothing of it is unread.

## Alternatives

- **A choice of the Since menu.** 0112 released it once and took it back: that menu says since when something changed, for one member; unread is a fact of an email, for everyone who may use its mailbox. There, it could not be combined with a moment, nor kept as a board.
- **A button of its own on the head of a board.** One click less, on a head 0113 and [0140](0140-every-board-head-has-the-same-icons.md) emptied on purpose.
- **Generalise `lastWord` and `drafting`**, whose turn it is, chosen one at a time: a conversation may be unread and theirs, and a member wants both at once.
- ***Unread* alone, with nothing for what is read.** Built first: a section of one value looked unfinished.
- **Both ticked at once**, as two values of an attribute. It would say everything, which is what choosing neither says.
- **Count a board of what is unread in the menu.** It would read the emails, which [0116](0116-the-menu-counts-with-the-threads-alone.md) does not: such a board says no number, as one that filters on who wrote last. One of what is read says none either.

## Consequences

- `BoardFilter` has `unread`, in `shared/` and in the specification: `ReadProcess`, `CreateBoard`, `EditBoard`, `TryFilter`. ListBoards tells no number of a board that says it. No migration: a server of the previous version shows such a board without that condition.
- [US-90, US-91 and US-98](../1-user-stories.md) say it.

## What would reverse it

Members who go to the menu for it many times a day: then it earns a button of the head. Or who miss how many conversations are unread in the menu: then a thread keeps whether it is unread, and the menu counts it with the threads alone.
