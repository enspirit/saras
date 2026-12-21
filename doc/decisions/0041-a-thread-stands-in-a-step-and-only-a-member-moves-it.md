# 0041 — A thread stands in a step, and only a member moves it

> **Amended by [0130](0130-no-move-is-put-forward.md)**: the workflow names no natural move; every step is offered alike.

> **Partly superseded by [0071](0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md)**: a thread starts to sort unless a line of the senders says where it starts; and a thread to sort is moved by the senders when a member applies them ([0077](0077-a-rule-is-applied-now-to-what-it-speaks-of.md)). A thread in any other step is moved by a member only.

## Context

Where an email stands was one value on each email, out of four. Two things were wrong with it:

- A conversation has one state, not one per message. A reply marked its own email, so the other messages of the same thread kept their own state, and a new message in a thread that was answered came back as a stranger.
- The state moved on its own. A rule set mail aside at fetch, a reply sent an email to *Replied*, a draft did too. A member who looked at a box could not tell why a thread was there, nor trust that it would stay where they put it.

A first answer was written on this branch and not released: the workflow as the organisation's own list of values, and a rule in Elo, run on every event of a thread, that decided where it stands. It answered the first point and made the second worse: where a thread stood was the result of a program, which a reply, a fetch and a member's button all fed.

## Decision

- **The state is on the thread.** A thread is the set of emails of one mailbox that one conversation links. It is found by the provider's thread (`thread_id`, Gmail and Microsoft Graph) when it gives one, and otherwise by the headers: the first of `References`, then `In-Reply-To`, then the email's own `Message-ID`. An email that names by `In-Reply-To` alone an email already kept joins its thread.
- **A thread stands in one step of one workflow**, the same for every organisation: *To sort*, *To reply*, *Replied*, *Solved*, *Ignored* ([`shared/workflow.ts`](../../software/saras/shared/workflow.ts)). The steps have been named since by whose turn it is, *In our camp*, *In their camp* and *Archived* for *To reply*, *Replied* and *Ignored*: [decision 0050](0050-the-steps-of-a-thread-say-whose-turn-it-is.md). It is told as the attribute "Stands in", of which an administrator changes the colours and nothing else.
- **A thread starts in *To sort*.** An email that arrives starts a thread there, or joins the thread it answers, which stands where it stood.
- **Only a member moves a thread**, with a button, and in three ways: a move of one ([MoveEmail](../../tests/operations/specification/sorting/operations/MoveEmail.yml)), of several ([BulkMoveEmail](../../tests/operations/specification/sorting/operations/BulkMoveEmail.yml)), and *Send and mark as…* ([SendReply](../../tests/operations/specification/replying/operations/SendReply.yml)). Any step, from any step: the workflow names the natural moves, which are the buttons of an open thread, and every other step is in the menu of a list, for the threads ticked. The interface offers *Send* alone since: sending and marking stays an entry of the server, which no button calls.
- **A reply moves nothing.** Sent from saras, saved as a draft, written by the AI at fetch or sent from a mail client: the thread stands where it stood. Sending and marking are two decisions, made with two buttons.
- **A reply is written from a step that takes one**: from *To reply* and from *Replied*, not from *To sort*, *Solved* nor *Ignored*. The member moves the thread first, which is one button: sorting comes before replying, and a thread to sort shows the email and the moves, with no reply area to distract from them. The server refuses what the interface does not offer.
- **A proposal is written for the threads a member put *To reply***, at fetch where the organisation chose so, or when a member asks: for the newest email received in each, when it has no proposal and no reply. Nothing a member did not put there is given to the AI.

## Alternatives

- **The workflow as the organisation's own values, decided by a rule in Elo.** What was built first. Rejected: nobody could say where a thread would stand without reading a program, and the server had to run it on every event. It may come back as an addition, once the simple model has been lived with ([0043](0043-nothing-sorts-an-email-but-a-member.md)).
- **A reply sends the thread to *Replied*.** What saras did. Rejected: it is the one automatic move members most expect, and the one that hides the most: a thread that needs a second reply, or that was answered by a draft never sent, stood in *Replied* all the same. The button *Send and mark as replied* costs one choice and says it.
- **A new email in a thread brings it back to *To sort*.** Rejected for now, for the same reason: it is a move nobody made. A thread that was solved and receives an answer stays solved, and its date brings it to the top of its box.
- **State per email, copied to the thread.** Rejected: two sources of truth, and a thread whose emails disagree is the bug being fixed.
- **Threads found only from the headers.** Rejected: Gmail and Microsoft give a thread, and their own grouping is what a member sees in their mail client.

## Consequences

- Migration `0017-emails-belong-to-a-thread` makes the table of threads, points each email to its thread, and moves the status of each email to its thread: a thread takes that of its newest email. `emails.status` and what said who sorted an email and why go. A server of the version before does not work on the result: no installation runs one beside this version.
- A thread that was solved and receives an answer is not shown again as new. Accepted, and the first thing to watch: see what would reverse it.
- A message that arrives before the message it answers, with the first of the thread missing, starts a thread of its own. Accepted: a split thread is seen as two, never as one wrongly joined.
- The lists of emails and the boards hold the emails received; what the mailbox sent is read in its thread ([0042](0042-a-sent-reply-is-an-email-of-its-thread.md)).
- At a first fetch every thread is to sort and no proposal is written: an organisation that writes at fetch gets its proposals at the fetch after a member put threads to reply, or at once when the member asks for them.

## What would reverse it

- Members who lose answers because a solved or ignored thread received one and did not come back: then an arrival moves such a thread back to *To sort*, as one rule of the server, said in the interface.
- Organisations that need other steps than these five: then the steps become the organisation's own values, which the table of threads already allows (a key per thread).
- Members who need the same thread to be solved for them and open for someone else: then the state is per member for a personal mailbox; for a shared one it stays one value.
- Threads that split too often in practice, with a provider that gives no thread: then the headers are read more, or a member joins two threads by hand.
