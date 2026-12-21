# 0115 — A board filters as its menu of the filters does, and on nothing else

> **Changed by [0127](0127-a-board-s-form-changes-its-filter.md):** the form of a board changes its filter, with that menu.

> First of the changes of [the proposal of the board folders](https://claude.ai/artifact/7wiG7v84kyc4uhULpxMgQw), which the product owner decided on 19 December 2026: every entry of the menu becomes a board, and a board may open into sub-boards, one per value of an attribute.

## Context

A board was said two ways. Its form listed conditions ([US-90](../1-user-stories.md#us-90--make-a-board)): the attributes, the mailboxes, who wrote last and whether a reply waits, and the facts of an email (its sender, words of its subject or text, how recent, whether it came with files), each of the first four said the other way round as well. The menu of the filters on the head of every board ([0084](0084-a-board-is-filtered-by-one-button-wherever-it-is-shown.md), [0113](0113-who-wrote-last-is-a-filter-of-the-menu.md), [0114](0114-the-filters-of-a-list-are-beside-its-search.md)) said less: where a thread stands, who wrote last, the mailboxes, the values of the attributes. A board kept from that menu could not be changed in it once its form had said more ("2 conditions only its form says").

The board folders need a board to be counted cheaply, a sub-board per value at a time: a condition on what an email says is met email by email, a condition on the thread is met once.

## Decision

**A board's filter is what its menu of the filters says: where a thread stands and its values for the attributes, its mailbox, who wrote last or that a reply is being drafted.**

- `BoardFilter` keeps `attributes`, `mailbox`, `lastWord` and `drafting`. A filter that says anything else is refused, as any input that is not of its type ([0021](0021-an-input-is-refused-when-it-is-not-of-its-type.md)).
- The form of a board says its name, whether it is shared and how it is shown, beside what it shows now. It lists no conditions: a board is made by *Keep as a board* from the menu, which carries the filter, and a board one manages is changed in that menu, which offers to keep what it shows.
- What an email says is for a sorting rule to read: a rule speaks of the sender, the subject and newsletters, and gives the conversation a value ([0081](0081-a-line-of-the-senders-gives-values-and-is-written-from-any-email.md), [0089](0089-a-sorting-line-may-speak-of-the-subject.md), [0090](0090-a-sorting-line-may-speak-of-newsletters.md)), which a board then filters on. *Klaro Cards* is a rule that gives Topic Klaro to what klaro.cards writes, and a board on Topic Klaro.

## Alternatives

- **Keep the conditions of the form, and count the boards as today.** What the measure of [0086](0086-a-last-visit-is-of-a-board.md) says costs 1.1 s a board on 100,000 emails: a menu of boards split by an attribute would multiply it.
- **Keep them, unseen, for the boards that have them.** A condition nobody can see or change is worse than a board that shows a little more; the product owner chose to drop them.
- **Give the menu of the filters the conditions of the form.** A sender, words and dates are what a search and the control of a moment already say on every board; the menu would grow a second search.

## Consequences

- Migration 0047 drops `from`, `keywords`, `received`, `attachment` and `except` from the filters kept: those boards show more, until who manages them says the same with an attribute. A server of the version before reads the filters as they are left, and its form may write those conditions again: this one does not read them. Before it is applied to a database that holds real boards, `SELECT id, name FROM boards WHERE filter_json::jsonb ?| ARRAY['from','keywords','received','attachment','except']` says which change.
- The specification of CreateBoard, EditBoard, ListBoards and TryBoardFilter says it; the Background's board *From customers* (`from: example`) is *Our mailbox*, on the mailbox 1001.
- `web/pages/board-conditions.ts` is gone, and the words of its conditions with it. [US-90](../1-user-stories.md#us-90--make-a-board) says it.

## What would reverse it

Members who ask a board to keep what a sender writes and find a rule one step too many: then the menu of the filters gains a sender, and a board counts it as the threads remember their senders, not by reading emails.
