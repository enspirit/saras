# 0031 — A person has a membership of an organisation, and a session says which one it acts in

## Context

A person and their membership were one row: `users` held the address and the password, and with them the organisation and the role. A session named a person, and the organisation followed from the person. A person can then be a member of one organisation only, which is what [the brief](../multi-organisation-brief.md) sets out to change.

Before anybody has a second membership, the model can take its target shape with nothing changing for a member: every route, every answer and every status as they were. That is the test of this step, and why it is taken alone: the specifications of [`tests/operations`](../../tests/operations/) written before it pass unchanged.

## Decision

**A membership is kept apart from the person**: `memberships (user_id, org_id, role)`, one per person and organisation. A person is what they sign in with, and what is theirs whatever the organisation: address, password, second factor, name, language, signature, the order of their boards.

**A session says which organisation it acts in** (`sessions.org_id`). Who an operation is performed by is a person, the organisation their session acts in and their membership of it (`Actor` in `src/domain/world.ts`): a role is read from the membership, never from the person. A session that names an organisation the person is not a member of is nobody's.

**Every route that says nothing of an organisation means "in the one my session acts in"**, which is what "in mine" becomes. `/members/:id` names a person who is a member of that organisation; `GET /api/me` tells one organisation and one role, those of the organisation acted in.

**While an upgrade is under way**, a server of the version before still reads and writes `users.org_id` and `users.role`, and opens sessions that name no organisation. So this version keeps writing those two columns, the database gives every row of `users` the one membership it says (a trigger), and a session without an organisation acts in the person's only one. The columns and the trigger go in a later migration, with the fallback, once no server of that version is left: before anybody is given a second membership. They went with [decision 0034](0034-a-person-says-no-organisation.md).

## Alternatives

- **The organisation in the address of every route** (`/api/organizations/:id/…`). Two tabs of one browser could act in two organisations. Every route, every specification and every call of the interface would change, for a need nobody has stated; a session per tab can still be had later.
- **A session above the organisations, and the organisation named by each request** (a header). The same cost in the interface, and a request that forgets it would have to mean something.
- **Keep the role on the person and add a table for the other organisations only.** Two places to read a role from, and the first organisation of a person unlike the others for ever.
- **Write the memberships from the server, and have a trigger write `users` for the version before.** Two directions to keep in step during the upgrade, where one suffices: the version before writes `users` whatever this one does.

## Consequences

- Nothing changes for a member, an administrator or a visitor: everyone still has exactly one membership, since **InviteMember** and **CreateOrganization** still refuse an address somebody has.
- `memberships` is in no seed yet ([`software/storage`](../../software/storage/README.md)): the database makes it of `users`, which the seeds hold.
- A migration may now hold a function, whose body keeps its semicolons between `$$` (`src/tooling/db/migrate.ts`).
- What the version before wrote of a member is their membership at the next request, and the other way round: it was held by a test of the migration, by statements written as that version writes them, since no suite runs a server of that version; the test went once the one deployment had passed that version.

## What would reverse it

People who need two organisations open side by side in one browser, as a habit and not an exception: the organisation would then be in the address, and the session would name the person alone.
