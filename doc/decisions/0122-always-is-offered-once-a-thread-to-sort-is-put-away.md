# 0122 — Always is offered once a thread to sort is put away

> **Supersedes the place of *Always* in [0076](0076-what-is-said-of-a-sender-is-offered-beside-reply.md)**: the buttons that put a thread away stay beside Reply; *Always* leaves the foot for the notice that says the thread was put away ([0123](0123-a-notice-card-replaces-the-toast.md)).

## Context

A thread to sort that someone else started ended its sheet with Reply, a button per step that puts it away, and *Always*, a menu of its sender's address and domain ([0076](0076-what-is-said-of-a-sender-is-offered-beside-reply.md)). On a phone the foot goes under the reply buttons, whole: Reply and Reply all, then *Abandon* on a line of its own, then *Always abandon* on another, four buttons as high as a finger under an email that may be three lines long. The product owner found the scenario poor on a phone, and asked that this kind of rule be proposed after the choice, on a board of the threads to sort only, on a wide screen as well.

The dialog *Always* opens was wider than a phone, too: its title held the address whole, the four answers of *When* stood side by side, and the page scrolled sideways.

## Decision

***Always* is offered by the notice that says a thread to sort was put away, and nowhere else at the foot of a thread.**

- **The foot keeps what is done instead of a reply**: a button per sink of the workflow, or *Set aside* that lists them past two. Nothing more.
- **Once a member puts away a thread to sort that someone else started**, from a button of the foot, from the path at the top, or by dropping its card from *To sort* onto a sink of a kanban, the notice card ([0123](0123-a-notice-card-replaces-the-toast.md)) says where it went and the thread's title, and offers *Always archive…*, in the words of the step, until it is closed or replaced. Its sender is who wrote the first email, as the rule reads it ([0077](0077-a-rule-is-applied-now-to-what-it-speaks-of.md)).
- ***Always …* opens the dialog of the rule**, filled in as before ([0103](0103-a-rule-may-answer-any-email-of-theirs.md)): any email of theirs, this address, the mailbox it arrived in, to that step. Everyone at its domain is the choice of the dialog's *From*, which was there already. Nothing is written until the member confirms; saved, it is told with **Undo**, on whatever page the member reads by then.
- **The dialog of a rule fits a phone**: its title breaks inside a long address; the answers of *When* go on as many lines as they need, each as high, sharing the width; the value of a condition goes under its linking word, as wide as the line.

## Alternatives

- **Keep *Always* at the foot, smaller: an icon, or a row of the menu ⋯ beside it.** Rejected: on a phone it is still one more line under the email, and the member who has not put the thread away yet has not decided anything about its sender.
- **A sheet that opens after the move, with the address and the domain as two buttons.** Rejected: a step in the way of every move, where a notice lets the reader go on to the next thread and says it to whoever wants it.
- **The notice offering the address and the domain as two buttons.** Rejected: the dialog already chooses between them, and says what the rule does before it is written.

## Consequences

- [0076](0076-what-is-said-of-a-sender-is-offered-beside-reply.md) turned down a toast after archiving because it leaves after a few seconds; the notice card stays until it is closed or replaced. A sender rule is still written from any email, by the ⋯ beside its Reply ([0081](0081-a-line-of-the-senders-gives-values-and-is-written-from-any-email.md)): who closes the card loses nothing.
- A move from any other step, to a step that is not a sink, or of a thread we started, offers nothing.
- The answers of a segmented control wrap wherever it is narrower than they are, and stay on one line wherever they fit: on a wide screen nothing changes.
- Nothing changes on the server, in the specification or in the schema.

## What would reverse it

Members who put threads away and never use the card, or who ask where *Always* went: it would then come back at the foot, as the row of a menu, on a wide screen first.
