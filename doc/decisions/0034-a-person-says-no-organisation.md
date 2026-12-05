# 0034 — A person says no organisation, and the two columns that said one are gone

## Context

A person's memberships say which organisations they are a member of, and with which role ([decision 0031](0031-a-session-says-which-organisation-it-acts-in.md)). `users.org_id` and `users.role` still said one, the oldest, and the server kept them in step with it: a server of the version before writes both for every person it makes, and [decision 0033](0033-an-administrator-acts-on-a-membership.md) left their removal to the release after, as a migration must leave the version before it working ([HACKING](../../HACKING.md)).

The product's owner said they can go now, on 2026-12-05: the release that gave each person a membership, 2.x, is done.

## Decision

**The two columns go, with the trigger that made a membership of them** (migration `0011`). Who is a member of what is said in one place, and nothing is kept in step with it.

**A person is made with their membership**, in one transaction: nobody is a member of nothing.

**A session always names the organisation it acts in.** One that named none, which a server of the version before 2.x opened, is given the oldest of its person's; the fallback is gone.

**The database no longer takes a person with their organisation**, as it did by the column. The server does: when an organisation goes, those of its members who are members of nothing else go first, in the same transaction. The demo's seed removes its own members the same way before it replaces itself.

**`memberships` is in the seeds**, like any other table ([`software/storage`](../../software/storage/README.md)): the demo and the Background of the operations suite were rebuilt.

## Alternatives

- **Stop writing the columns now, and drop them at the release after**: what the rule asks. Nothing of a server of 2.x would fail meanwhile. It keeps for a release more two columns nobody reads, their default, and the trigger.
- **Keep them, in step.** What decision 0033 built: three statements wherever a membership changes, and a second place that says who is a member of what.

## Consequences

- **A server of 2.x on this schema cannot make a person.** It names the two columns when it does: CreateOrganization and AcceptInvitation answer `500` there for as long as a server of that version runs beside this one, or once an upgrade is taken back. Nothing else of it reads or writes them: signing in, and everything a member does, work as they did. It is the one migration that does not leave the version before it working, by the product owner's word.
- Taking the upgrade back for good means putting the two columns back by hand, from `memberships`.
- A row of `users` that no membership names is nobody: it signs in to nothing. The server makes none.

## What would reverse it

Nothing puts the columns back. What would have the next such removal wait a release: an installation where servers of two versions run side by side for longer than an upgrade takes.
