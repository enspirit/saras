# 0091 — The mailbox follows the steps, when its switches say so

> **Adds to [0074](0074-a-step-says-what-it-is-to-the-workflow.md)** what a mailbox does when a thread moves between kinds of steps, and to [0060](0060-a-reply-sent-waits-seven-seconds-and-can-be-taken-back.md) a second thing that waits for Undo before it reaches a mailbox.

## Context

saras writes almost nothing to a mailbox: over IMAP it flags an answered email and files the sent copy; through Gmail and Graph it sends. A member who sorts in saras then finds every email still unread and in the inbox of their mail client, and sorts twice. The product owner asked that a thread taken out of *To sort* be marked read in the mailbox, and one *Solved* or *Archived* be archived there, without writing a step's name anywhere. Of the two ways offered, general rules per mailbox (*when moved from X to Y, do Z*) or three switches per mailbox keyed on the kinds of steps, he chose the switches.

## Decision

- **A mailbox has three switches, all off until someone turns one on**, its manager (an administrator, for a shared mailbox; its owner, for a personal one): *mark read* when a thread leaves the source step; *archive* when it reaches a done or a sink step from another kind; *back to the folder watched* when it comes back from a done or a sink step to the source or an active one. They speak of kinds ([0074](0074-a-step-says-what-it-is-to-the-workflow.md)), so every workflow and every step to come works with them.
- **It acts on a move, not on a state.** Only the emails a thread holds when it moves are touched, and only once: a client who answers a solved thread brings it back unread to the inbox, and saras does not archive it again until it is moved again.
- **A move is owed, then done.** The database notes, on the thread, the step the mailbox last knew it in and when it moved (`mirror_from`, `mirror_since`), whatever moved it: a member, a selection, a rule at a fetch or applied now, a reply that left. A trigger on `threads.status` writes them, so that no way of moving a thread can forget; it knows no kind. A thread that comes back to the step the mailbox knew owes nothing: Undo cancels, and so do two moves that undo each other.
- **The job hands it over** (MirrorMoves), on the server's clock, once the time a reply waits has passed ([0060](0060-a-reply-sent-waits-seven-seconds-and-can-be-taken-back.md)): it reads what is owed, decides from the kinds of the two steps and the switches what to ask (`sorting/computations/mirror.ts`), asks the mailbox outside any transaction, then forgets what was owed if the thread did not move meanwhile. One server at a time does it (`db.hold`). A mailbox that fails is told in the log by numbers, and asked again at the next look; a message the mailbox no longer has is nothing to do.
- **The mailbox is asked by Message-ID**, not by the number its host gave a message, which changes when it is moved: over IMAP, a search of the folder watched (or of the archive folder, to bring one back), then `\Seen` and `MOVE`; through Graph, the message of that `internetMessageId`, `isRead`, and a move to the well-known `archive` folder or back to the folder watched.
- **An IMAP mailbox names its archive folder** when archive or back is turned on: one of its folders, the one marked `\Archive` offered first. Graph has its own.
- **Gmail, once Google granted saras to change it.** What saras asked of Google to read and send (`gmail.readonly`, `gmail.compose`) changes nothing in the mailbox. Every Gmail mailbox is now asked for `gmail.modify` as well when it is connected or its access renewed: the product owner's choice, for one sign-in. A member who unticks it at Google connects all the same: only the switches wait. A mailbox says whether saras may change it (`accounts.may_change`): reached by its servers or through Microsoft, always; through Google, as the scope it last granted says. One connected before asks, on the card, to sign in at Google again. A switch of a mailbox saras may not change is refused (`mailboxes.mirrorNotAllowed`). In Gmail a folder is a label: its messages, found by `rfc822msgid:`, lose `UNREAD` to be read, lose the label of the folder watched to be archived, and get it back to come back, in one `batchModify`.

## Alternatives

- **General rules per mailbox**: *when moved from a step or kind to another, do this*. Rejected by the product owner: an ordered list that members read as a program, which [0071](0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md) rejected for sorting.
- **Generalise the replies that leave**, the closest concept: something owed to a mailbox, due after the time of Undo, handed over by a job. A reply holds a text, recipients and files, and is one per email; what a move owes is one per thread, holds nothing but two steps, and is overwritten by the next move. A row of `replies` would be a reply that is not one. Two columns of the thread are what it is.
- **A table of work owed**, a row per move. Rejected: a thread owes at most one thing at a time, which a second move replaces; a table would hold history nobody reads.
- **Writing what is owed in each statement that moves a thread** rather than by a trigger. Rejected: five statements in three modules move a thread today, and the sixth would forget.
- **Asking for `gmail.modify` only of a manager who turns a switch on**, from the card, by a second sign-in. Rejected by the product owner: one more sign-in for who wants the switches, for a narrower consent screen for who does not. A member may still untick it.
- **The trigger deciding by the kinds.** Rejected: the kinds are `shared/workflow.ts`'s; the trigger would say them a second time. It notes the step, and TypeScript decides.

## Consequences

- Migration `0039-the-mailbox-follows-the-steps` adds the three switches and the archive folder to `accounts`, `mirror_from` and `mirror_since` to `threads`, and the trigger. A thread begun by a fetch in another step than the source is noted as moved from it (`emails/state/fetched.ts`): a line that archives a newsletter archives it in the mailbox too.
- The operation ChooseMailboxMirror (`PUT /api/mailboxes/:id/mirror`) and the job MirrorMoves (`POST /api/software/mirror-moves`), with their specifications; ListMailboxes tells each mailbox's switches. The page of a mailbox has a card *In the mailbox*.
- Migration `0040-a-mailbox-may-be-changed` adds `may_change` to `accounts`, false for every Gmail mailbox connected before. Google is asked for `gmail.modify` beside reading and sending, and does not refuse a member who unticks it; the mail host of the stack (`world/mailhost`) grants it with `granted-to:<address>`, and knows `unchanged-granted-to:<address>`.
- The stand-in mailbox (`world/mailbox`) and the one the tests start take `MOVE` and have an `Archive` folder marked `\Archive`.
- What sweeps a mailbox sweeps its switches, which are its columns; what sweeps a thread sweeps what it owes. Retention erases the text of an email, not its Message-ID, by which the mailbox is asked.
- No log names a Message-ID, a folder or an address ([0012](0012-the-server-logs-json-lines-and-never-what-it-protects.md)): a thread and a mailbox are numbers.

## What would reverse it

Members who need an effect the three switches do not have (a label per attribute, a folder per step, archiving only newsletters) often enough to want the general rules. Those would not be a second engine beside the sorting lines: what a line gives would carry an effect on the mailbox, the switches staying what a move no line speaks of does, and MirrorMoves the one way saras changes a mailbox; or a mailbox in which saras moving messages surprises its owner more than sorting twice tired them.
