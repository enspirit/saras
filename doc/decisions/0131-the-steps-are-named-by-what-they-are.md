# 0131 — The steps are named by what they are

> **Amends [0050](0050-the-steps-of-a-thread-say-whose-turn-it-is.md)**, which kept the old keys, and **[0066](0066-an-organisation-chooses-the-words-of-its-workflow.md)**, which offered three workflows.

## Context

The keys of the steps (`sort`, `todo`, `sent`, `none`, `ignored`) were older than their names ([0050](0050-the-steps-of-a-thread-say-whose-turn-it-is.md)): they said what was once written in a thread (*sent*, *none*), where the steps now say whose turn it is, and each workflow ([0066](0066-an-organisation-chooses-the-words-of-its-workflow.md)) said them in words further away still (*Discarded* for `ignored`, *Done* for `none`). Whoever read the code, the database or the specification had to translate.

The product owner set the workflows around one invariant of five positions: the first sorts; the second and third are unfinished (our turn, theirs); the fourth is finished and kept; the fifth is no longer kept. Under it, *Two camps* sets its fifth step aside rather than archiving it, and a fourth workflow, *Inbox zero*, says the steps of a personal mailbox emptied every day: *To process*, *To answer*, *Waiting*, *Archived*, *Trash*. With almost no organisation in production yet, he chose to rename the keys now, in one migration, so that it is behind us.

## Decision

- **The keys say the position**: `sort`, `ours`, `waiting`, `closed`, `dropped`. Their kinds do not change (source, active, active, done, sink: [0074](0074-a-step-says-what-it-is-to-the-workflow.md)).
- **One migration (0051) rewrites every key kept**: where a thread stands, where a new email begins, what a rule stands in, has and gives, what a board filters on, the colours of *Stands in*. A server of the version before does not read the new keys: the product owner waived the rule that a migration leaves it working, for this one.
- **The addresses of the boards stay** (`#/inbox`, `#/replied`, `#/no-reply`, `#/ignored`): an address kept still leads where it did.
- ***Two camps* sets aside**: its fifth step is *Set aside* (*Mis de côté*), no longer *Archived*, which *Inbox zero* says of its fourth.
- ***Inbox zero* is a fourth workflow**, offered second, after *Two camps*. *Support desk* and *Tasks* do not change.

## Alternatives

- **Keep the keys**, as [0050](0050-the-steps-of-a-thread-say-whose-turn-it-is.md) did. Nothing breaks, and every reader keeps translating; the day the steps are the organisation's own, the old keys would have been carried into it.
- **`done` for the fourth key**, as the review of the workflows first named it. A rule may stand in a step or in a kind of step, and `done` is a kind: `standingIn: ['done']` would no longer say which. Hence `closed`.
- **Two migrations, the server of the version before reading both keys in between.** The rule of the repository; for a handful of organisations, two releases for nothing.

## Consequences

- What a browser kept before names the old keys: a member's own filters ([0118](0118-a-member-s-filters-follow-them-from-board-to-board.md)), the filter or the new email of an address kept. The browser reads an old key as its new one (`keyNow` in `shared/workflow.ts`), so nothing kept is lost; it can go once no browser keeps one.
- The API, the specification and the seeds name the new keys; `shared/workflow.ts` says them once.
- US-24 and [the design](../4-design.md) name the four workflows.

## What would reverse it

Nothing likely: the keys are internal. Steps an organisation names itself would make them its own, not bring the old ones back.
