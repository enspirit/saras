# 0060 — A reply sent waits seven seconds, and can be taken back

> **Amends [0055](0055-a-reply-is-a-row-of-its-thread.md)**: once sent, the reply is a row of the thread at once, but an email of it only when it left. **And [0042](0042-a-sent-reply-is-an-email-of-its-thread.md)**: the email of a reply is kept when the mailbox took it, not when the member pressed Send.

## Context

Send asked a question first: a dialog that named the mailbox and the recipients, and said the reply "cannot be taken back". Then the server handed the reply to the mailbox within the call. A member who sends thirty replies a day answers the same question thirty times, and reads none of them; the slip is seen a second after the click, when nothing can be done.

Mail clients settled this long ago: nothing is asked, the mail waits a few seconds, and *Undo* is there meanwhile.

Three places for *Undo* and *Send now* were drawn side by side, on the real sheet of a thread, and a toast was ruled out before drawing: it is far from the reply, it goes by itself, and it is the one thing on the screen that is not about the thread.

## Decision

**No question is asked. A reply sent leaves seven seconds later, and until then it can be taken back.**

What a member sees:

- **Send closes the reply area, and the reply is a row of the sheet at once**, unfolded, where it was written: who sends it, *Sending in 5 s* in the pill a draft has (hollow and dashed: ours, and not sent), to whom, and what it says. A line under its head empties with the time left, in ink.
- **The row holds *Undo* and *Send now***, where what can be done with an email is. *Undo* opens the reply area again with every word, the recipients and the proposal it started from; the reply is a draft again, and says so where the draft is spoken of. *Send now* does not wait.
- **When it left, the row is an email of the thread like any other**: the arrow in its ring, the name of the mailbox, its date ([0042](0042-a-sent-reply-is-an-email-of-its-thread.md), [0059](0059-theirs-is-solid-ours-is-hollow.md)).
- **When the mailbox refuses it, the reply is a draft again**, and its row says that it did not leave and why. Nothing was sent.
- **Everyone is told**: in a list and on a kanban the thread reads *We are sending*; a colleague who opens it sees the row, who sends and what, with neither button. *Undo* and *Send now* are the sender's.
- **The thread stays open**, beside a list and over a kanban, as it does today after a reply: it is still to be moved, and the row is where *Undo* is.

What saras does:

- **A reply has a third way of being: `leaving`**, between `draft` and `sent`. It keeps when it leaves, who sent it, and the Message-ID it will carry, made once.
- **SendReply records, and hands nothing over.** It checks all it checked, then the reply is leaving. It no longer speaks to the mailbox, and holds one transaction.
- **Handing it over is another operation, of the software: DeliverReply**, which that state triggers when its time is up ([0027](0027-what-is-left-to-be-done-is-in-the-state.md)). It checks again that a reply is still written from where the thread stands, has the mailbox send it, keeps the email and records the reply as sent. **SendReplyNow** is the same, asked by the sender. **UndoSendReply** makes it a draft again.
- **The server that took the Send delivers it when its time is up; the clock sweeps what is due** at each of its looks, every thirty seconds, for a server that stopped meanwhile. Both are one operation, **DeliverDueReplies**, which hands over what the database says is due and nothing else: a timer that fires for a reply taken back finds nothing. Whoever hands a reply over holds its email in the database first (`hand-over:<email>`), as SendReply did: of several servers one delivers, and *Undo* that comes while the mailbox is asked is refused, the reply having left.
- **A reply is never sent twice.** Before the mailbox is asked, the reply is marked as handed. One found so marked and not sent, after a server stopped in between, is not handed again: it is a draft again, and says that it may have left.
- **A reply that did not leave is a draft again, which says why** (`replies.not_sent`, a code of the server): the mailbox refused it, its thread was put meanwhile where no reply is written, or it may have left. Its row says so, and so does the reply area it is resumed in, until it is written again.
- **While a reply is leaving, nothing else is written for its email**: no draft is saved or discarded, no other reply sent. Nothing more is done when a mailbox is disconnected or a member removed within those seconds: the replies of a mailbox go with it, as its emails do, and the reply of a member who left leaves all the same, with nobody to take it back.
- **How long it waits is the installation's: `SEND_DELAY_SECONDS`**, seven by default. The stack under the suites sets an hour, so that nothing is ever due during a case, and the suite asks for the delivery.
- **SendReply marks nothing any more.** `markAs` let a reply put its thread in a step as it left. The interface stopped giving it when the path of the workflow came ([0058](0058-the-header-of-a-thread-draws-the-workflow-as-a-path.md)), and a mark that waits seven seconds would need a place that says so, and an Undo of its own. It is taken out of what SendReply is given.

## Alternatives

- **Keep the question.** Rejected: it is answered without being read, and protects nobody from what they notice afterwards.
- **A toast with Undo.** Rejected: see the context.
- **The reply area stays open, locked, and Send becomes Undo.** Drawn. Rejected: *Undo* is under the pointer, but the thread reads as sent only seven seconds later, and the reply takes half the pane meanwhile.
- **The reply folds, and a bar at the foot of the sheet counts down.** Drawn. Rejected: a toast that does not go, and the reply itself is folded when it is reread, which is when *Undo* is wanted.
- **Close the thread on Send.** Rejected: *Undo* would have no row to be in, and the thread is still to be moved.
- **Wait in the browser, and send when the time is up.** A day of work and no change in the server. Rejected: a tab closed or reloaded within the seven seconds sends nothing, and says nothing.
- **Deliver again what was handed and not recorded.** The same Message-ID would let most mail servers see the duplicate. Rejected: some do not, and a client who gets a reply twice was promised nothing of the kind; a draft that says it may have left costs the member one look at their Sent folder.
- **A clock that looks every few seconds.** Rejected: every task would be asked about that often, on every server; a timer on the one server that took the Send is exact, and the sweep is there for the rest.
- **Keep `markAs`, applied when the reply leaves.** Rejected for now: nothing in the interface gives it, and nothing would show it.

## Consequences

- US-36 changes: nothing is asked; what protects from a slip is seven seconds and *Undo*.
- That the mailbox refused is no longer told by the call that sent, but by the row, seven seconds later. *Send now* tells it at once.
- A colleague cannot reply to an email for the seven seconds its reply is leaving.
- A server that stops within the seven seconds delivers late: at its next start, or at the next look of another server's clock, thirty seconds at most.
- An installation that sets `SEND_DELAY_SECONDS` to 0 has the reply leave right after the call: *Undo* is then offered for no time, and the row goes straight to sent.
- The schema changes by one migration, which adds to `replies` and takes nothing away: the previous server goes on with drafts and sent replies, and never sees one leaving it did not make.
- A Background more, `test/reply-leaving`, where the draft of `test/base` is leaving.

## What would reverse it

Members who want the question back, because seven seconds is not when they see their slip: the delay would then be theirs to set, a member's setting, before a dialog returns. Or a wish to send and file in one gesture (*Send and put in their camp*): `markAs` would come back, kept on the reply that is leaving, applied when it left, and said in its row.
