# 0080 — An email has a side, and a way tells ours from theirs

> **Amends [0048](0048-a-list-is-ordered-by-when-somebody-else-last-wrote.md)**: an email was ours when its mailbox sent it, or when it was written from the address of a mailbox connected in the organisation.

## Context

Four tests said whose an email is, each where it was needed. A statement read whether the mailbox sent it: the mark of an email in its thread, the email a reply answers, what a list holds. Another read the definition of [0048](0048-a-list-is-ordered-by-when-somebody-else-last-wrote.md), sent or written from a connected address: who wrote last, the order of a list, a board's filter. A third said that we began a thread ([0072](0072-a-member-writes-an-email-that-answers-none.md)). A fourth compared the writer with the mailbox's address, for the recipients of a reply. They disagreed: a colleague's request to the shared mailbox was ours on its card, so the thread looked answered, and theirs in its thread and for the rules to come; the copy a mailbox received of what it sent was ours on a card and the email a reply answered.

What a colleague's email is has no single right answer. A request among us calls for the team of the mailbox; a colleague's answer to a customer, with the mailbox in copy, does not. Which matters more depends on how an organisation works, and we do not know yet.

## Decision

**An email has a side, seen from the mailbox of its thread, and one module says it and all that derives from it.** [Us and them](../7-us-and-them.md) holds the definitions, the ways and the examples; this record says what was chosen.

- **Three sides**: us, the mailbox of the thread; internal, somebody of the organisation who is not that mailbox; them. Internal is a variable of the model: the interface says *we* and *they* only.
- **Us is a fact**: its mailbox sent the email, or received its own copy of it, known by its Message-ID and not by its address.
- **A way of telling is two answers**: who is internal, and what an internal email counts as. Ours is us, or internal and counted as ours. A way changes only who wrote last; a thread begun by us, the other party, the email a reply answers and what a list holds read us alone.
- **The way in use is the mailbox way**: nobody is internal, so us is the mailbox of the thread and a colleague's email is theirs.
- **An organisation is told by one way**, not a member: a rule and a proposal prepared unasked run for no member. One constant chooses it today.
- **The examples are the specification**: the tables of the document are read by a test and run against each way that is built.
- **One place**: `src/domain/emails/computations/sides.ts`. A test holds that no statement elsewhere reads whether an email was sent, and that no page decides from it: the server tells the side of each email.

## Alternatives

- **Keep the organisation as us** ([0048](0048-a-list-is-ordered-by-when-somebody-else-last-wrote.md)). Not as the way in use: a request among us calls for nobody, a colleague who connected no mailbox is them, and connecting a mailbox rewrites the past. It stays built, as a second way: it is what proves that a way is only its two answers.
- **Tell an internal email written to somebody else from one written to the mailbox**, internal being the connected addresses. Not built: the same reply is ours from one colleague and theirs from another, by who connected a mailbox.
- **Internal by the domain names of the organisation**, with or without that distinction. The likely second way, not built: saras does not hold the domain names of an organisation, and they cannot be guessed from its mailboxes, one at a public provider making every customer of that provider internal.
- **One definition, written into the statements.** Rejected: we expect to compare ways on real mail, and a definition spread over four tests is what there was.
- **A choice of each member.** Rejected: rules and proposals prepared unasked would follow none.
- **Keep the side with each email.** Rejected: nothing computed is kept, so changing the way rewrites no data.

## Consequences

- An email a colleague wrote from a connected mailbox, and one written from the mailbox's own address that it did not send (a scanner, a form), are theirs: their thread says *They wrote last* and comes first in its list. They were ours.
- The copy a mailbox received of what it sent is us everywhere: its mark in the thread is that of an email sent, a reply does not answer it while somebody else wrote, and no proposal is prepared for it.
- An email as it is told has a `side`; the browser reads it for the mark of an email, for *Reply* and for the email answered. `sent` is still told, as the fact it is.
- A reply to an email that is us goes to whom that email went; it was decided by the address of its writer.
- The specification says the side of an email (`Side`, ReadThread) and the definition of ours (ListThreads). No migration: everything is read from columns that exist.
- The rules to come read a thread not begun by us and its other party from the same module.
- A server of the version before, on the same database, tells ours as 0048 did until it is replaced: the two differ on who wrote last only.

## What would reverse it

A team whose members mostly answer customers from their own addresses, the shared mailbox in copy: every such answer brings its thread up. A way that tells writing out would then be the one in use, by the domain names once an organisation says them.
