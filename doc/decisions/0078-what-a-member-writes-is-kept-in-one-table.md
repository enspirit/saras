# 0078 — What a member writes is kept in one table

## Context

saras kept mail in three tables. `emails` holds what a mailbox holds, received or sent, each in its thread: the boards, the counts and the search read it and nothing else. `replies` holds what a member writes in answer to an email, a draft, leaving, then sent. And `new_emails` held what a member writes that answers none ([0072](0072-a-member-writes-an-email-that-answers-none.md)), made apart because a reply is found by the email it answers and this one answers none.

The two last were one thing kept twice. Ten columns were the same: to whom, in copy and in blind copy, what it says, a draft or leaving, when it leaves, the Message-ID it will carry, when it was handed to the mailbox, why it did not leave. So was the code under them, handing over, the turn of the clock, taking back. And what was done for one was forgotten for the other: retention and the end of a membership cleaned the replies and left the new emails and their files in the database for ever.

## Decision

**A new email is a row of `replies` that answers no email.**

- **`replies.email_id` may be null.** A row that answers none says what an email would have said for it: the organisation and the mailbox it is written in (`org_id`, `account_id`), its subject, the step its thread begins in (`begins_in`) and the values it begins with (`attributes_json`). A constraint holds that a row answers an email or says these, and that one that answers none and is `sent` names the email it began.
- **As many as a member writes**, each named by its number. One that left stays as a row `sent`, as a reply does: it names the email it began and keeps who wrote it, and nothing of what it said ([0079](0079-a-member-writes-several-new-emails-each-with-its-card.md)).
- **`new_emails` is a view** of those rows that did not leave, under the names its columns had. What reads a new email reads the view; what writes one writes the table. The specification reads it as it did.
- **A file is held by the row it goes with** ([0073](0073-a-file-waits-in-saras-until-what-it-goes-with-left.md)): `files_to_send.reply_id`, whether that row answers an email or none. A file attached before anything was written has a draft begun for it. So what ends a row ends its files, by the database: discarding, retention, the end of a membership, a person forgotten.
- **One way of leaving.** What is done to a row by its number, marking it as handed, making it a draft again, is one statement for both. One function says what is due, for the replies or for the new emails; one hands over one at a time and passes over what another server took; one turn of the clock hands each that is due (`replying/handing-over.ts`). What differs stays apart: a reply is sent into the thread of an email, a new email begins one.
- **The table keeps its name.** A migration leaves the server of the version before working, and that one reads `replies`: it finds its replies by their email, and none of these rows.
- **The operations keep theirs.** SendReply and SendNewEmail are not given the same things, an email to answer or a mailbox, a subject and a step, and are refused for different reasons. They are two entries over one state.
- **emails stays apart.** It is what a mailbox holds, and what is written is not in a mailbox yet. A draft in `emails` would have every board, count and search learn of emails that were never sent.

## Alternatives

- **Three tables, as it was.** Rejected by the product owner: every feature of writing is built twice or exists on one side, and the two drift, as they had.
- **A new table for both, `replies` renamed.** Rejected: a server of the version before would not start on it, and thirty statements would change name for nothing they do.
- **One set of operations**, a reply being a new email with an email to answer. Not taken: the specification, the routes and the interface would change for what the member sees as two gestures.
- **The files held by who writes**, in an organisation, for a new email, and by the email answered for a reply: a file could then wait before anything was kept. Rejected: it is two ways of holding one thing, and each place that ends a draft had to remember its files, which two of them did not.

## Consequences

- Migration 0029 lets a row of `replies` answer no email and makes the view; 0030 makes `files_to_send`. No version was released with a table `new_emails`: none is made, and no row is moved.
- A person who is forgotten takes the new emails they were writing with them, by a statement: `replies.user_id` is set to null when its member goes, which is right for what left, a reply or a new email, and not for what is being written. Retention forgets one being written whose writer is nobody.
- A server of the version before, run on this database, passes over a new email that is due: it waits for a server of this version.
- The Backgrounds of composing plant a row of `replies`, numbered apart from those of the base; `data/empty` has no `new_emails` any more.
- What still differs between a reply and a new email is in what they are, not in how they are kept: a draft of a reply is of the email and seen by who may use the mailbox, that of a new email is its writer's alone; the AI writes for one and not the other; one per email, as many as a member writes.

## What would reverse it

A new email that needs what a reply cannot have, a colleague who sees it or finishes it, or a thread of its own before it left: the rows that answer none would then outgrow the table of the replies. Or the operations merged after all: the view and the two entries would go, and a reply would be a new email that answers.
