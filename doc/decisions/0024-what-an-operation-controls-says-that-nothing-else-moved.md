# 0024 — What an operation controls says that nothing else moved

## Status

Reversed in part, by opspicy 0.4.0. Its release removed `controls` altogether: what a case reads is derived from its clauses, and nothing says what an operation changes ([`doc/upstream/opspicy.md`](../upstream/opspicy.md), O6). The condition under "What would reverse it" below held. The clauses that said that nothing else moved are not back: nothing checks that the others are as they were, and whether they should return, or opspicy should look further, is the product owner's to decide. Below is the decision as it was taken.

## Context

A specification said twice what an operation leaves alone. Once as clauses, one per thing that might move: "the other boards are as they were", "every other email is as it was", "nothing else of the email changes", each with a formaldef that compared the state before and after but for what the operation changes. And once, since opspicy 0.3, as what the operation controls, which was a list of routes (`controls: [mailboxes, boards, emails]`) too wide to say anything of one email.

opspicy 0.4 names a state variable as narrowly as an operation changes it (`board(input.id)`, `email(input.id).status`, `boards(*).count`), and holds an operation to what it controls after every example of the complete run, in the database as through the front door ([`doc/upstream/opspicy.md`](../upstream/opspicy.md), O6).

## Decision

- **Each operation that changes something says what it controls**, as narrowly as it does, written from what a complete run shows its examples change. What it monitors is derived from its clauses.
- **That nothing else moved is said there, and by no clause.** A clause that only said that the others are as they were is gone: 42 of them, with the conditions that only they said.
- **A clause stays** that says what a reader would not guess of what stays (the emails a deleted board showed are untouched; how often a prompt was used), that says more than what the operation controls (an operation that controls a column of every member, and changes it of one), or that says what somebody else is told (`seenBy.outsider`): naming them is what has them look on.

## Alternatives

- **Keep the clauses beside what the operation controls.** The fast run would still check them, through the front door. But the fact would live in two places, and a clause written by hand says less than the run does: "the other boards are as they were" says nothing of the emails, the members or a row no route tells.
- **Control whole collections, and keep the clauses for what is narrower.** What 0.3 allowed. An operation that changes one email was then free to change any, wherever no clause said otherwise.

## What would reverse it

- The fast run having to say that nothing else moved, because it is what holds a rebuilt server: it looks at what a case reads and at what its operation controls, so that is the complete run's to say alone. The clauses would come back, or opspicy would look further in its fast run.
- An operation whose examples do not show all it may change: what it controls is written from what they change, and one that is too narrow fails the next example that shows more, by the name of what changed.
