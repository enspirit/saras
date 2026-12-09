# 0053 — A draft is kept as it is written, and a member drops it

> **Partly superseded by [0055](0055-a-reply-is-a-row-of-its-thread.md)**: a discard closes the reply area; *Draft discarded* and *Undo* are said by a toast, for a few seconds, and *Discard draft* is offered on an empty reply too.

## Context

A draft was kept when a member pressed *Save as draft* ([0045](0045-a-draft-waits-in-saras.md)). A reply written and left without that button was lost with the page, and nothing said so. A draft, once kept, could not be dropped: it left by being sent.

The card of a thread said *The AI wrote a draft* while a proposal waited with no reply, and *We are drafting* as soon as a draft was kept. A member who saved the AI's proposal untouched, to read it later, turned the first into the second: the card then said that somebody was writing, when nobody had written a word.

## Decision

- **What is written is kept by itself**: a moment after the last change, and when the thread is left (another email unfolded, another page, the tab hidden, the thread moved). No button saves. Beside *Send* the reply area says how the draft stands: being saved, saved and when, or not saved and why, with a way to try again.
- **A draft is kept as it stands while it is written.** It may go to nobody yet, or to what is not yet an address: only sending asks for recipients. An empty one is none, and emptying the text drops the draft. None is kept from a step no reply is written from.
- **The card says who wrote what waits.** *The AI wrote a draft* for as long as a proposal written with a prompt stands unchanged, kept as a draft or not; *We are drafting* from the first change a member makes. A text of a member that the AI checked for typos or style is the member's.
- **A member drops what waits for an email** (DiscardDraft): its draft goes, and what the AI proposed for it is **set aside**. The reply area is empty again, and the card says who wrote last.
- **A proposal set aside is kept, and put forward no more** (`proposals.set_aside_at`). None is prepared again for its email. A draft that names it puts it forward again. A reply sent sets the proposals of its email aside too: the reply area opens empty for what is written next.
- **Nothing confirms a discard.** The reply area says *Draft discarded* with *Undo*, until the next change: what was dropped is put back as it was, its proposal with it, and kept at once.

## Alternatives

- **Keep the button, and save by itself as well.** Rejected: two ways to do one thing, and a button whose only effect is to do now what happens a moment later.
- **Where the status and the discard stand.** A bar of its own above the editor, and the editor's toolbar, were drawn beside the row of actions. The row was chosen: the status takes the place the button left, where the eye goes to see that the reply is safe, and the discard stands at the far end of the row, away from *Send*.
- **Ask to confirm a discard.** Rejected: a question each time, for what a word takes back. The undo holds until the next change, and no longer: once the thread is left, the draft is gone.
- **Delete the proposals of an email discarded.** Rejected: a proposal would be prepared again for the email at the next fetch, where the organisation has them written then; and nothing would be left to put back.
- **Keep the draft in the browser, and send it to the server on leaving.** Rejected: a tab that closes says nothing, and a colleague of a shared mailbox would not find what was written.
- **Offer the discard and the resuming wherever a draft shows**, under an earlier email or in a thread that was solved. Not done: the draft shows there to be read, as before.

## Consequences

- SaveReplyAsDraft no longer asks for recipients; SendReply does, as before. This replaces "a draft is refused what a reply would be" and "a draft cannot be discarded yet" of [0045](0045-a-draft-waits-in-saras.md).
- Migration `0023-a-proposal-can-be-set-aside` adds `proposals.set_aside_at`. A server of the version before does not read it: there, a proposal set aside is put forward as before.
- A page is shown once what the reply area holds is kept: the thread that comes reads the draft again. A reply is sent once nothing is being kept, so that no draft is kept after it left.
- In a shared mailbox, two members who write for one email replace each other's draft, the last to write winning, as two who pressed the button did. Now it happens as they type.
- A tab closed within the moment that follows the last key may lose those last keys: they are sent as the tab is hidden, and a request made as a tab closes may not arrive.
- A draft could not be saved while the server cannot be reached: the reply area says so and keeps what is written on the page, and tries again at the next change, on leaving, or when asked.
- In a list, the card of the thread open says what waits as soon as it changes. On a kanban, the cards behind the open thread say it once the thread is closed.

## What would reverse it

Members who want to try wordings without leaving a trace, for whom a draft kept at each pause is one draft too many in a shared mailbox: the button would come back, as the only thing that keeps. Or drafts that replace each other often enough in shared mailboxes that one by member is asked for, which is the alternative [0045](0045-a-draft-waits-in-saras.md) rejected.
