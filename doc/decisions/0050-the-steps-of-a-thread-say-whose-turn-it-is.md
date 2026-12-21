# 0050 — The steps of a thread say whose turn it is

> The keys are renamed by [0131](0131-the-steps-are-named-by-what-they-are.md): `sort`, `ours`, `waiting`, `closed`, `dropped`; the addresses of the boxes stay.

## Context

The workflow of a thread ([0041](0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md)) named its steps *To sort*, *To reply*, *Replied*, *Solved*, *Ignored*. Two of them spoke of a reply, and a reply moves nothing: a thread in *Replied* was not one a reply was sent in, but one a member had put there, and a thread could stand in *To reply* with a reply sent. The card of a thread now says, beside that, who wrote last and whether a draft is kept ([0049](0049-a-thread-is-one-card-in-a-list-and-on-a-kanban.md)): the same word, *reply*, named a fact of the emails and a decision of a member.

## Decision

- **The steps are named by whose turn it is**: *To sort*, *In our camp*, *In their camp*, *Solved*, *Archived*. A thread in our camp is one in which we are to act; in their camp, one in which we wait for them. Neither says that a reply was written, which the thread and its card say.
- **The moves say the same**: *Put in our camp*, *Put in their camp*, *Back in our camp*, *Mark as Solved*, *Archive*, *Back to To sort*. They link the same steps as before.
- ***Archived* replaces *Ignored***: a thread set aside without being handled. Nothing moves in the mailbox, as before.
- **Nothing else changes.** The workflow is still one, the same for every organisation, and only a member moves a thread. The keys of the steps are kept (`sort`, `todo`, `sent`, `none`, `ignored`), as are the addresses of their boxes: they are what the database, the API, the boards' conditions and the specification name, and no name of a step is kept in the database.

## Alternatives

- **Rename the keys too** (`ours`, `theirs`, `solved`, `archived`). Not taken here: a migration of the threads, of the conditions of every board and of the colours kept for the attribute, and an API that changes for whoever calls it, for names nobody reads. It is the first thing to do if the keys start to mislead those who write the code.
- **Move a thread to their camp when a reply is sent, and back to ours when they answer.** Rejected, as in 0041: a move nobody made. The card says who wrote last; where the thread stands is still a member's decision.
- **Keep *To reply* and *Replied*, and explain them.** Rejected: an explanation that has to be read each time is a name that is wrong.

## Consequences

- The reply area is offered in our camp and in their camp, as it was in *To reply* and *Replied*.
- A proposal is written for the threads a member put in our camp.
- The box of the conversations in our camp is still at `#/inbox`, in their camp at `#/replied`, solved at `#/no-reply`, archived at `#/ignored`.
- The steps have other signs: an inbox for our camp, a timer for theirs.

## What would reverse it

Organisations whose threads are not a game of two camps (a mailbox of notifications to file, of orders to process): then the steps become the organisation's own, which 0041 already names as what would reverse it.
