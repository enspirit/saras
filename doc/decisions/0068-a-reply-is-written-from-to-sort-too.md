# 0068 — A reply is written from To sort too

> **Amends [0041](0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md)**: a reply was written from the two camps, and not from *To sort*: *sorting comes before replying*. It is now written from *To sort* as well. *Solved* and *Archived* still take none.

## Context

Decision 0041 let a reply be written from the steps that take one, and *To sort* was not one of them: the member said first that the thread was in our camp, which was one button, and the reply area opened.

Shown to people, it is the first thing that surprises. An email is open, it asks a question whose answer is one line, and there is no *Reply*. The button that leads to one is named after a step (*Put in our camp*, *Open*, *Mark as To do*), not after what the member wants to do. In the words of a support desk or of tasks ([0066](0066-an-organisation-chooses-the-words-of-its-workflow.md)) it is stranger still: a conversation that is *New*, or *To clarify*, is exactly the one that gets a quick answer, and clarifying is done by writing back.

And the reason 0041 had is weaker than it was. A reply moves nothing any more ([0060](0060-a-reply-sent-waits-seven-seconds-and-can-be-taken-back.md)): answering a thread and saying whose turn it is are two gestures already, in either order.

## Decision

**A reply is written from *To sort* as from either camp: `sort` is a step that takes one (`shared/workflow.ts`).**

- **The reply area, *Reply* and *Reply all* are offered in *To sort***, on its board, on the process and on a board a member kept, as they are in a camp. A draft is kept there and resumed there.
- **SendReply and SaveReplyAsDraft accept it**, and a reply that is leaving leaves from there (DeliverReply, SendReplyNow): what they refuse is *Solved* and *Archived*.
- **The reply moves nothing.** The thread is still to sort after it, and reads *We wrote last* there: saying where it stands is the member's next gesture, and a move within the seven seconds has the reply leave first ([0067](0067-a-thread-is-moved-once-what-was-sent-has-left.md)).
- **No proposal is written for it.** The AI writes for what a member put in our camp ([0041](0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md), unchanged): nothing of an email nobody took up is sent to a model unless the member asks for help in its reply area.
- **On the getting-started path**, the first email says that it is replied to, or sorted.

## Alternatives

- **Keep sorting before replying.** Rejected by the product owner: see the context.
- **A reply from *To sort* puts the thread in our camp, or in theirs.** Rejected: it is a move nobody made, which 0041 took out and 0060 took out of Send.
- **A reply from every step, *Solved* and *Archived* too.** Not taken: a thread put away is one nobody writes in, and putting it back is one button that says so to the colleagues. It is the next thing to ask for if this one is not enough.
- **Write a proposal for threads to sort.** Rejected: it would send every email that arrives to the model where the organisation writes at fetch.

## Consequences

- US-23 says it, and the design of the reading pane.
- A thread answered and never sorted stays in *To sort*, where its card says who wrote last: the box of what is to sort may hold threads that were dealt with. The demo already has one (*Wi-Fi code for the training room*).
- The specification of SendReply and SaveReplyAsDraft names two steps where it named three, and each has a case more: a reply to an email nobody sorted.
- Deviation 6 (AI help is not refused where no reply is written) is about two steps.

## What would reverse it

Boxes *To sort* that fill with answered threads nobody moves: then a reply from there would ask where the thread goes, or the first step would again be one that is left before anything else is done.
