# 0154 — A sorting line may forward what it speaks of

> **Adds to [0071](0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md)** what a line on a conversation that starts does besides giving, and to [0153](0153-a-forward-takes-its-files-from-the-mailbox.md) the forward that happens where no browser is.

## Context

The product owner forwards every invoice of some suppliers, a PDF each, to the address of an accounting tool, by hand. He wants a rule to do it: *who wrote, words of the subject, a file: forward it there*. A sorting line on a conversation that starts already says who wrote and words of the subject, and gives a step and values; nothing in saras sends an email but a member. Decision 0092 named a forward by a rule as the moment a forward becomes the server's; 0153 had the server read the files of a forward from the mailbox.

## Decision

**A line on a conversation that starts may speak only of an email that carries a file, and may forward that email to an address: at the fetch where it starts the conversation, saras begins a new email that forwards it, which leaves at once.**

- **A file is a condition, as newsletters are**: of a conversation that starts, the email that starts it carries a file. It is part of what makes a line one, ranks it before a line without, and holds applied now as at a fetch. No other moment speaks of it: a file is known of the email that starts a conversation.
- **The forward is what the line does besides what it gives**, as the line that speaks says: the most precise line that gives a conversation something forwards, or nothing does. It still gives a step, or a value: a forward alone is not a line. Only a line on a conversation that starts forwards.
- **It forwards once, and nothing from before it.** The thread a fetch starts itself, and not one another fetch started meanwhile, has its first email forwarded, in the transaction that keeps it. An email dated before the line was written, but ten minutes of clocks and whole seconds, is not forwarded: a mailbox connected later, or its past read backward, sends nothing. Applying the line now forwards nothing.
- **It is a new email, as Forward begins one** (0092, the same text, `shared/forwarded.ts`), written as the member who wrote the line, in their language (the words of `public/i18n/<language>/forward.json`), its date in UTC; from the mailbox the email arrived in; to the address alone; leaving now, so that the clock hands it over at its next turn (DeliverDueNewEmails). Its thread begins in Solved: nothing is awaited of it.
- **Its files are read from the mailbox as it is handed over**, not kept before: the new email says which email it forwards (`replies.forwards_email_id`). A file the mailbox does not give, or an email past the retention, keeps it from leaving: it is a draft of the member again, which says it did not leave, as a new email the mailbox refuses. So is one whose member may no longer use the mailbox.
- **Who wrote the line is who forwards.** A line whose writer is gone forwards nothing.

## Alternatives

- **Generalise the sorting line**, which is what this is: one more condition, as 0090 and 0134 added, and one more thing it says, kept with it. Its precedence, its operations, its dialog and its page are those of every line.
- **Generalise the new email** for the forward, which is what it is: a row of `replies` that answers no email, handed over as every new email is. What it adds is the email whose files leave with it, one optional column; no other table, and no operation.
- **A case of the mailbox that forwards** ([0100](0100-the-mailbox-follows-where-a-thread-stands.md)): rejected. A case holds while a thread stands somewhere and is told again; a forward happens once, as a conversation starts.
- **A filter at the mail host** (Gmail's own forwarding). Rejected by the product owner: it would be outside saras, for one kind of mailbox, and saras would not show what left.
- **Read the files at the fetch and keep them until the forward leaves.** Rejected: the fetch would wait on the mailbox once more per email, and keep the content of files saras otherwise never holds but for a member who attaches them.
- **Forward what a line on a conversation that starts speaks of, when it is applied now.** Rejected: saving a line would send the past of a mailbox to a third party.

## Consequences

- Migration `0056-a-sorting-line-may-forward`: `sorting_lines.files`, part of the key of a line, and `sorting_lines.forward_to`, which only a line on a conversation that starts may have; `replies.forwards_email_id`, in the view `new_emails`. A server of the version before reads a line of files as one of any email, and hands a forward over without its files.
- The specification: `SortingLineGiven` and `SortingLine` take `files` and `forwardTo`; WriteSortingLine says both, with an example and two counterexamples. The fetches say the forward in no example yet: the stack's mailbox would have to send what it forwards.
- The fetch asks the rules for the forward of each thread it starts (`rules/computations/forwarding.ts`), and begins it (`composing/forwarding.ts`) in the transaction that keeps the batch; the new email's hand-over reads the files (`composing/hand-over.ts`).
- What sweeps a new email sweeps a forward: retention of drafts, the end of a membership and the deletion of an organisation take `replies`. The email forwarded, once erased, leaves the column empty: a forward not handed over by then leaves without files.
- The dialog of a line on a conversation that starts offers *With a file* among its conditions and *Forward to* after *Then*; the page of the rules says both. The words, in every language. The demo and the seeds hold no such line.

## What would reverse it

Forwards a member did not expect: a sender whose emails a line forwards that should not have left saras, often enough that a forward must be confirmed, or limited to the addresses of the organisation's own tools.
