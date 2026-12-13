# 0079 — A member writes several new emails, each with its card on the board

## Context

A new email was written as a reply is ([0072](0072-a-member-writes-an-email-that-answers-none.md)), and kept where a reply is ([0078](0078-what-a-member-writes-is-kept-in-one-table.md)). What a member lived with it was not what they live with a reply, in five places a review named. A member had one at a time, the seven seconds it takes to leave included: who had just sent one could not begin the next. It showed nowhere but in its own panel, which *New email* opened: one that the mailbox refused sat there unseen, where a reply refused says so on the card of its thread. Its page had it leave when the seconds were up, where the server hands a reply over. Who wrote it was forgotten once it left, where a reply sent says who sent it. And the AI helped with a reply only.

Two things were wrong besides, for a reply as for a new email. Whether who sent may still use the mailbox was asked when they sent, and not when it left. And a host that never answered kept what was handed to it leaving for ever, its key held.

## Decision

**A member writes as many new emails as they wish, each named by its number and shown by a card on the boards its thread will show on; and what leaves, a reply or a new email, leaves by one set of decisions.**

- **Each has a number**, that of its row. SaveNewEmailAsDraft, SendNewEmail and AttachFileToNewEmail given none begin one and tell its number; given one, they are of that one. UndoSendNewEmail, SendNewEmailNow, DiscardNewEmail and RemoveFileFromNewEmail name one. The unique index that held one per member is gone.
- **Two observations.** ReadNewEmails tells a member those they write, each with the files that wait with it; ReadNewEmail tells one, and, once it left, the email it is and the thread it began.
- **A card on the board.** A board shows the new emails of who looks among its threads, when the thread each begins would show there: by its step, its values and its mailbox, as the filter of the board says them ([0075](0075-a-new-email-is-written-on-the-board-one-looks-at.md)). On a kanban, at the top of the column of its step. The card says whom it goes to, its subject, and where it is: *We are drafting*, *We are sending*, or *Not sent* with why. It opens the new email where a thread is read. A colleague sees none: they are told none.
- **The browser decides which boards show it.** The server tells a member all they write; the filter of a board is applied to them in the page, by a function with a table of cases. What a filter says of an email received (its sender, its words, its age) is not asked of one that is not sent.
- ***New email* always begins one.** Its address names it once the server keeps something of it (`?new=12`), and the card of one that waits is how it is found again.
- **The server hands it over when its time is up**, and no page does. The page of one that is leaving reads it again until it left, as the page of a thread does for a reply, then shows the thread it began.
- **One that left stays as a row `sent`**, which names the email it began (`replies.begun_email_id`) and keeps who wrote it and nothing of what it said, as the row of a reply sent keeps who sent it. The count of what a member sent counts both.
- **Who sent must still be able to use the mailbox when it leaves.** Otherwise it does not leave from it: it is a draft again, which says so (`mailboxes.noLongerYours`). For a reply and for a new email, by the same function.
- **A host has two minutes to answer a call**, the upload of a message with its files included. Past that the call fails as a refusal does: what was leaving is a draft again, which says that the mailbox did not send it.
- **The AI corrects and improves a new email**, as it does a reply: CheckTypos and ImproveStyle read what is written and nothing else, and answer with no email to name. Nothing is kept of the answer, where that of a reply is kept as a proposal of its email.

## Alternatives

- **Generalise the thread: begin it with the first word**, private to its writer until the email left, so that its card, its step and its values are a thread's. The closest concept, and not taken: a thread is known by what a mailbox holds, is read through its emails and is seen by every member of its mailbox; every statement that lists, counts, sorts or fetches threads would have to leave out those that are not begun, and one that forgot would show a colleague what a member is writing.
- **One at a time, its state said on the button** *New email*. Put to the product owner, who chose the cards: a member who sent one writes the next, and what waits is seen where the conversations are.
- **The server filters the new emails of a board.** Not taken: the filter of a board is SQL over emails received, most of which says nothing of a draft; what applies fits in a function the page already needed to begin one on a board.
- **Write a new email with a prompt.** Not taken: the prompts of an organisation say how an email received is answered, and are given that email. A prompt for what begins a conversation is another thing to write, and to ask for.
- **Keep the answer of the AI for a new email as a proposal.** Not taken: a proposal is of an email, and is what the count of what was edited reads; nothing asks it of a new email yet.
- **Merge the operations of composing into those of replying**, an email to answer being optional. Not taken, as in 0078: what each is given and named by differs. The harness now lets each of the nine through by name, with what it does that its twin cannot, and flags a tenth ([`tests/harness/check.ts`](../../tests/harness/check.ts)).
- **A quota on what a member keeps or sends.** Not asked: the members of an organisation are trusted by it.

## Consequences

- US-38 says it. The specification has an observation more, ReadNewEmails; `newEmails` and `new_emails` are state of `emails`, which holds `replies`, and `composing` keeps no state of its own.
- Migration 0029, not released, says it: `begun_email_id`, an index in place of the unique one, and the view leaves out the rows `sent`.
- What sweeps `replies` was looked at for the rows that answer none. Retention forgets the drafts nobody wrote in, and not what left. The end of a membership, and a person who is forgotten, take what they were writing; what left stays with its email, written by nobody. An organisation deleted takes all of it. The count of the administration reads both. `test/integration/a-new-email-leaves.test.ts` holds the delivery: on the clock, refused, found handed, two servers, the mailbox's copy kept first, the mailbox no longer usable.
- A server of the version before reads none of these rows, as before.
- The demo keeps one new email as a draft, which its board now shows as a card.

## What would reverse it

Members who lose track of what they are writing among the conversations, or who want a colleague to see or finish a new email: the cards would then be threads, begun with the first word, and the alternative above would be worth its cost. Or hosts that take more than two minutes for a message of 25 MB: the limit would follow the size.
