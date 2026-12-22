# 0144 — A furnishing gives two boards, the work and what is set aside, and the process opens as a list

> **Amends [0137](0137-an-organisation-is-furnished-from-what-bothers-its-founder.md)**: what a furnishing splits by is no longer a board of every conversation when the type is asked. **Amends [0110](0110-the-process-is-shown-as-a-kanban-or-a-list.md)** and [0140](0140-every-board-head-has-the-same-icons.md): the process starts as a list, until a member says otherwise.

## Context

A furnishing gave one board, *By who* or *By category*, with every conversation on it (0137), and nothing when no attribute to split by was asked. With the type of an email ([0134](0134-a-sorting-line-may-speak-of-what-a-machine-sent.md), [0136](0136-a-sorting-line-may-speak-of-what-a-person-wrote.md)), newsletters, receipts and notifications are put aside as they arrive, and were seen nowhere but among everything solved.

The product owner asked for one board at least and two at most beside *All conversations*, with or without a split, and named the configuration that works: the work, what a person sent, split when there is a who or a category; and what is set aside, always split by the type. *All conversations* stays, a list by default.

## Decision

**With the type, a furnishing gives two shared boards; without it, the one it gave; and the process opens as a list.**

- **Work** (*À traiter*) keeps the conversations whose type says a person wrote, a kanban, split into a kanban per value of the attribute the furnishing splits by (who, else the category) when there is one.
- **Set aside** (*Mis de côté*) keeps every other value of the type, a list, split into a list per value: newsletters, receipts, notifications.
- **A board splits by what has two values at least.** Who takes an email says nothing in an organisation of one member: its board splits by the category when it is asked, and by nothing otherwise. The product owner saw one sub-board under *Work* and asked that it never happen.
- **The proposal draws one board**, the work when there are two: a picture of what it will look like, not of everything that is made.
- **Without the type**, the board named after what the furnishing splits by, as 0137 said, and none when it splits by nothing. Nothing says then what is work and what is not.
- Each is a board as any other ([0115](0115-a-board-filters-as-its-filters-menu-does.md), [0117](0117-a-board-may-split-into-sub-boards.md)): a filter on the type and a split. None is made when the organisation shares a board of that name already.
- **The process is a list until a member chooses the kanban**, in their browser, from the menu ⋯ of its head, as before (0110, 0140). The boards furnished are where one works by column; the process is where one reads everything.

## Alternatives

- **A furnishing names its boards**, as it names its rules. The boards follow from the attributes, as the split does: a second thing to keep in step with them, for a choice nobody is offered yet.
- **A kind of board for what is set aside**, or a step of its own. Generalise the board: its filter and split say it already.
- **Keep the process a kanban and set the list when the path ends.** A choice the member did not make, kept in one browser: the next browser, and every invited member, would see another default.
- **Keep the default of the process on the server**, per organisation. One setting more for what a button already changes.

## Consequences

- No table, no operation, no migration: ApplyFurnishing makes the boards with what makes any board.
- A conversation with no type yet (fetched before the lines, or begun by us) is on neither board: it is in *All conversations*. A reset sorts everything again ([0141](0141-an-organisation-is-reset-to-be-furnished-again.md)), so that few are.
- A member who never pressed the button sees the process as a list from this version on; who chose the kanban keeps it.
- The work split by the category starts with nothing in a category: [0145](0145-a-split-board-has-a-sub-board-for-what-has-no-value.md) says where its conversations are then.

## What would reverse this

Newcomers who look for their conversations on a board and find it empty because the type is not said of them: then the work is everything that is not set aside, which a filter cannot say today. Or members who miss the kanban of the process: then the default is the organisation's.
