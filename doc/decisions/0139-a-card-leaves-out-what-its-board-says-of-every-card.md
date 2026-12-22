# 0139 — A card leaves out what its board says of every card

> **Adds to [0119](0119-a-thread-card-reads-as-a-mail-app-s-line.md)** what the last line of a card leaves out.

## Context

The last line of a card says where a conversation stands, *They wrote last* or *We wrote last*, then its values for the organisation's own attributes ([0049](0049-a-thread-is-one-card-in-a-list-and-on-a-kanban.md)). On a board that keeps one value of an attribute, *Priority high*, every card says *high*; on a board that keeps who wrote last, every card says it too. The product owner asked for cards that say only what tells them apart; and, on a board that keeps only what nobody wrote by hand, newsletters and notifications, for no *They wrote last*: nobody answers those, and the badge says what the board is. It was to be read from what the filter means, and not from the attribute *Type* an organisation may start with.

A filter says only the values of attributes, the mailboxes, who wrote last and whether a reply is drafted ([0115](0115-a-board-filters-as-its-filters-menu-does.md)). What a value means is said by the sorting lines that give it: a line may speak only of newsletters ([0090](0090-a-sorting-line-may-speak-of-newsletters.md)), or of what a machine sent ([0134](0134-a-sorting-line-may-speak-of-what-a-machine-sent.md)).

## Decision

**A card leaves out what the filter of its board says of every card it shows.**

- **An attribute the filter keeps a single value of** is not shown on its cards. Two values or more, and the cards show it, to tell them apart. A sub-board keeps one value: its cards leave it out. `attributesOnCards`, in `shared/board-definition.ts`.
- **Who wrote last, when the filter keeps it**, is not said on the cards that say it: a board of *They wrote last* says no *They wrote last*, and still says *We are drafting* and *The AI wrote a draft* where a reply is written.
- **A board that keeps only what nobody wrote by hand** says no *They wrote last*: one of its conditions is on an attribute each of whose values is given only to such emails. A value is, when a sorting line gives it, and every line that gives it speaks of newsletters or of what a machine sent (`givenToMachinesOnly`, in `shared/rule.ts`). A conversation where we wrote last still says *We wrote last*: that is news on such a board. `lastWordOnEveryCard`, in `shared/board-definition.ts`.
- What the filter on screen says counts: the board's own with the member's filters ([0118](0118-a-member-s-filters-follow-them-from-board-to-board.md)).

## Alternatives

- **Read it from the threads shown**: no badge that every card on screen says alike. A board would change its cards as one thread comes or goes, and a short list would hide what a long one shows.
- **Read the attribute *Type* and its values *newsletter*, *receipt*, *notification*.** What the product owner ruled out: an organisation renames them, deletes them, or never had them.
- **A condition of the filter, *sent by a machine*.** A board then says it in so many words; but a filter speaks of the thread, not of what an email says ([0115](0115-a-board-filters-as-its-filters-menu-does.md)), and a rule is how an organisation says it, which a board then filters on.
- **A flag the server sets on a value, *only machines*.** The same rule, said where the attributes are read, which would read the lines of another module. The browser keeps the lines as it keeps the attributes ([0064](0064-the-browser-runs-operations-and-keeps-the-settings-it-read.md)), and a board asks for them only once they changed.

## Consequences

- A board's page asks for the sorting lines with the attributes; the browser keeps them until an operation of the rules runs, as it keeps the attributes (`web/kept.ts`).
- A value a member gives by hand, to an email a person wrote, does not change what the lines say: a board of it says no *They wrote last* all the same, and a card where we wrote last still says so.
- No operation, no table: the specification is unchanged. [US-91](../1-user-stories.md#us-91--work-from-a-board) says it.

## What would reverse it

Members who look for the value a board keeps on its cards, to recognise a card dragged or seen elsewhere; or members who give a value of newsletters by hand to what a person wrote, and miss *They wrote last* there.
