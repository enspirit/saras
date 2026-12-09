# 0044 — An attribute says something of a thread

## Context

A thread stands in a step ([0041](0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md)), and "Stands in" is told as an attribute like the others. The others were not like it: the value of Topic, of Priority or of Who was kept on each email. A conversation of three emails could be Billing by its first, Sales by its second and nothing by its third; the line of the thread showed the values of the newest email it received, so a value a member gave disappeared from the list when the customer wrote again, and the prompt that suits ([0009](0009-the-prompt-that-suits-follows-from-attributes.md)) changed with it. A board, which filters on these values, showed one email of a conversation and not the next.

What an organisation wants to know with an attribute is said of the conversation: what it is about, who takes it, how urgent it is.

## Decision

- **The values of the attributes are the thread's**, kept beside the step it stands in (`threads.attributes_json`). "Stands in" and the organisation's own attributes are now the same kind of thing.
- **An email tells the values of its thread**, as it tells where its thread stands. Every email of a thread has the same, and one that joins a thread has them from the moment it arrives.
- **A member gives a value through an email, and it is given to its thread**: SetEmailAttribute and SetAttributeOfSelection keep their names and their routes, as MoveEmail and BulkMoveEmail move a thread through an email.
- **A board still shows emails**, those of the threads that meet its filter on attributes, and of them those that meet its filter on the facts of an email (sender, keywords, how recent). Since [decision 0046](0046-a-board-shows-threads.md), it shows the threads of those emails.

## Alternatives

- **Keep the values on the email, and show the thread those of its newest.** Rejected: it is what was, and a value is lost to the eye each time somebody answers.
- **Copy the values to an email when it joins its thread.** Rejected: two places to keep in step, and a value changed on one email of a thread would have to be changed on the others anyway.
- **Name the operations after the thread, with routes on `/threads/:id`.** Rejected for now: the interface acts on the email that is open or ticked, and the moves are named the same way. It is a renaming for the day the lists of emails go.

## Consequences

- Migration `0018-a-thread-holds-the-values-of-its-attributes` gives each thread the values its emails had, the newer email's where two emails of a thread had one for the same attribute, and drops `emails.attributes_json`. No server of the version before runs on the result.
- A value given to one email shows on every email of its conversation, in the lists, on the boards and in the kanban of a board, where the emails of a thread move together.
- Giving a value to a selection tells how many of the emails named it was for, as a move does; the other emails of their threads have it too.
- The prompt that suits an email is the one that suits its thread.
- An email of a thread cannot be told apart from the others by an attribute. Nothing asked for it.

## What would reverse it

A need to say something of one email of a conversation that is not true of the conversation: a flag on the one message to answer, for instance. That would be a mark of an email, a new thing beside the attributes, and not the attributes going back to the email.
