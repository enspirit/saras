# 0045 — A draft waits in saras, and a proposal is called a proposal

## Context

Three things were called a draft. The text the AI writes for an email was kept in a table named `drafts`, and an organisation that had it written at fetch said `draft`. A reply a member did not send was filed in the Drafts folder of the mailbox, to be finished in a mail client. And an organisation could have each proposal filed there too (`mailbox`).

A draft filed in a mailbox left saras the moment it was filed. Saras kept a record of it, and nothing tied the record to what became of the draft: finished and sent from the mail client, it came back as an email of the thread ([0042](0042-a-sent-reply-is-an-email-of-its-thread.md)) while its record, and the mark *Draft* on the line of the thread, said forever that it was not sent. In the thread itself the draft showed nowhere. Each kind of mailbox filed it its own way, Microsoft Graph with another `Message-ID` than the one saras gave.

## Decision

- **A proposal is what the AI wrote, and nothing else is called one; a draft is a reply a member keeps unsent.** The table is `proposals`, the row a `ProposalRow`, and an organisation writes `none` (on demand) or `fetch` (at fetch).
- **A draft is kept in saras** (SaveReplyAsDraft): its text, its recipients, the proposal it started from and why that one was changed, in `replies` with the mode `draft`. Nothing reaches the mailbox, and the thread stands where it stood ([0041](0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md)).
- **An email has one draft at most**, which the database holds (`replies_one_draft_per_email`). Saving again replaces it, whoever saves: in a shared mailbox the draft is the team's, and says who saved it last.
- **The reply area opens on the draft**, as it was left, and says that it is one. It is finished and sent there, as any reply.
- **Sending turns the draft into the reply sent**: the same record, no second one. A reply sent with no draft is recorded as before.
- **Nothing is filed in a mailbox any more**: neither a member's reply, nor a proposal written at fetch. A mail provider reads, and sends.
- **A draft is refused what a reply would be**: empty, with no recipient, or from a step no reply is written from. What is kept could be sent as it is.

## Alternatives

- **Keep filing in the mailbox, and tie the record to the message.** The draft would be found again in the Sent folder by its `Message-ID`. Rejected for now: Graph gives a draft another identifier, a mail client may give the message a new one when it is edited, and a draft deleted in the mail client is never seen again. It is the "better basis" this is to come back on.
- **Both: a draft in saras, also filed in the mailbox.** Rejected: two copies that a member edits apart, and no telling which one was sent.
- **A draft of the thread, not of an email.** Rejected: a reply answers one email (`replies.email_id`, `In-Reply-To`), and a proposal is tied to one the same way.
- **Several drafts by email, one for each member.** Rejected: in a shared mailbox two members would prepare two answers to one email without seeing each other's.

## Consequences

- Migration `0020-a-proposal-is-kept-as-a-proposal` renames the table and what Postgres named after it, and turns `draft` and `mailbox` into `fetch`. Migration `0021-a-draft-waits-in-saras` forgets the drafts recorded so far, which were filed in a mailbox and may have been sent from there since, adds `replies.proposal_id` and the index that holds one draft by email. No server of the version before runs on the result.
- What those forgotten drafts recorded of their proposal goes with them: the count of uses of a prompt, and the reasons given for a change, lose the replies that were only ever filed.
- `MailProvider.saveDraft` is gone, with `FileReplyAsDraft`, `FileProposalAsDraft`, the seeds `test/files-at-fetch` and `test/files-waiting`, and the message `reply.draftFailed`. The access asked of Google and Microsoft is unchanged: Graph sends a reply by preparing it as a draft, and the scope asked of Google is the one that sends.
- A draft is content of a mail kept in the database, as a reply sent is: its text is erased past retention, and the record stays.
- **A draft is tied to the email it answers.** When a newer email arrives in the thread, the reply area answers the newer one and opens empty; the draft shows under the email it was written for, to read and copy. The same is true of a proposal.
- **A draft cannot be discarded yet**: it leaves by being sent. One kept on a thread that was then solved stays, and shows under its email.

## What would reverse it

Members who finish their replies in their mail client, with its signature, its attachments and its address book, and for whom a draft that stays in saras is a detour. Filing in the mailbox would come back for them, with the record tied to the message it becomes, and saras told when the draft is sent or deleted.
