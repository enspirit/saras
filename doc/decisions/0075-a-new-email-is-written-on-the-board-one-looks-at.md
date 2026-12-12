# 0075 — A new email is written on the board one looks at

## Context

A new email had a page of its own ([0072](0072-a-member-writes-an-email-that-answers-none.md)): *New email* was an entry of the navigation, and writing one left the board the member was looking at. Yet one writes to someone first while looking at some conversations, those of a customer, of a topic, of a step, and the conversation begun belongs with them. Written on a page of its own, it began in the first step with no value, and had to be found and sorted before it showed where it was meant. And once it left, its card named us, the mailbox it was sent from, as every conversation we begin would: a card says who a conversation is with.

## Decision

**A new email is written on a board, where a thread of it is read, and begins with what that board says.**

- **It opens where a thread opens**: in the panel over a kanban, in the reading pane beside a list. The board stays on screen under it, and closing it shows the board again. Its address is the board's, with `?new` after it (`?new=todo` from a column): the way back closes it, and a draft is found again from any board.
- ***New email* is a button, not a screen.** At the top of the navigation, it opens the new email over the board on screen, as it is filtered; from a page that is no board, over the one the application opens on. The menu of a column of a kanban does the same, for a thread that begins in that column.
- **The board says what the thread begins with**, by its filter: the step it stands in (the column asked for first), a value for each attribute the filter names, the first where it accepts several, and the mailbox it leaves from, the first the filter names that the member may use. So the thread shows on that board once the email left. What a filter excludes, and what it says of anything else (a sender, keywords, a date), gives nothing.
- **The values show at once, and are the member's to change**: under the title of the new email, in the bar a thread has for its values, with those the board gave in place. A value given or cleared there is kept with the draft, as a step picked on the path is. What is inherited is a proposal that is seen, never something found out later.
- **The values are kept with the new email** (`new_emails.attributes_json`, migration 0031) and given to the thread when it is begun. The server keeps those the attributes of the organisation have, and leaves out the rest without refusing: a board may still say a value that was taken away.
- **A draft goes on as it was.** Opened from another board, it keeps its step, its values and its mailbox; a column asked for says its step again. The member has one at a time, and it is not written twice.
- **Once it left, the thread is open on the same board**, in the same panel, where its values and its step are changed as those of any thread.
- **The card of a conversation we began names whom we wrote to**: *To Michel*, and how many others (*To Michel +2*). A thread says whether its mailbox sent its first email, and whom that email went to; a mailbox's own copy of what it sent elsewhere is said the same way. An email received from another mailbox of the organisation is not: its thread is with who wrote it, as any received.

## Alternatives

- **The page of its own**, as 0072 had it. Reversed by the product owner: it takes the member away from what they were looking at, and nothing ties the conversation to it.
- **Inherit without showing**, the values being changed on the thread once the email left. Built first, and rejected by the product owner: what a board gives must be seen where it is given.
- **Give the thread every value the filter accepts.** An attribute has one value for a thread.
- **Name both sides on the card**, *Me → Michel*, as some clients do. Not taken: a card of saras says who the conversation is with, and where it stands between them and us is said beside it (*We wrote last*).
- **Keep such a conversation out of the lists until it is answered**, as a client with a Sent folder does. Rejected by 0072 already: a conversation we began is followed where the others are.

## Consequences

- US-38 and the design say it. The page `#/new-email` is no more; its address leads to the board the application opens on, with the new email open.
- NewEmailGiven and NewEmail have `attributes`; a thread line has `firstIsOurs` and `firstTo`.
- Migration 0031 adds a column with a default: a server of the previous version writes new emails without values, and reads none.
- A search made in a list while a new email is written beside it takes `?new` off the address: the new email stays on screen, and is found again by the button.

## What would reverse it

Members who write new emails that have nothing to do with the board on screen, and send them with values they did not mean although the bar shows them: then nothing is inherited, and the bar starts empty. Or several new emails at once ([0072](0072-a-member-writes-an-email-that-answers-none.md)): a list of them is a place of its own again.
