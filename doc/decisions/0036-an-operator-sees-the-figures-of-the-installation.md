# 0036 — An operator of the installation sees its figures, and the administrators' addresses

> **Superseded in part by [0095](0095-a-member-is-seen-by-any-request.md)**: the page says when an administrator was last *seen*, by any request, not when they last chose to act.

## Context

The installation accepts sign-ups by itself where the operator allows it, and the team that runs it has to follow how it is used: how many organisations exist, whether they are active, how many accounts and mailboxes there are, and who administers each organisation, so that they can be reached. Until now nobody saw across organisations: an administrator sees their own organisation, and [nothing of an organisation is reachable from another](../../software/saras/README.md#must-not) (`test/integration/separate-organisations.test.ts`).

That guarantee is the product's, and an operator's view of every organisation cuts across it. So the view is a deliberate exception, and it is kept as small as the team can follow with.

## Decision

**An operator is marked in the database, and nowhere else**: `users.operator`, a boolean, `false` by default (migration `0013`). No route, no interface and no configuration sets it. To mark someone, an operator with access to the database runs, for example, `UPDATE users SET operator = true WHERE email = '…'`, and to unmark, the same with `false`.

**The figures are read by GetAdministration, `GET /api/administration`**, which is for operators alone: a visitor is asked to sign in, a member of an organisation is refused `403 auth.operatorOnly`, whatever their role there. `GET /api/me` tells the browser whether its person is an operator, so the interface shows the page to them, and the server decides again on every call.

**What the figures carry**: for the installation, the headline counts (organisations, accounts, members, mailboxes, replies sent); for each organisation, its name, when it was made, when someone last chose to act in it, how it writes, whether it has a key of its own, and how many members, administrators, mailboxes and replies sent it has; and for each **administrator** of each organisation, the organisation, their name, the address they sign in with, when they joined and when they last chose to act there.

**What they never carry**: the address of a member who is not an administrator, the address of a mailbox, a folder, a body, or anything of a mail. The figures are computed by `src/domain/computations/dashboard.ts` from rows that select no other address; `test/integration/administration.test.ts` holds that an administrator's address appears and a plain member's does not.

**Vocabulary**: the page speaks as the rest of the software does. A **member** is a person of an organisation; an **administrator** is a member with the administrator role (the word of the interface and of the user stories; the page does not say "owner"); an **account** is one address that signs in; a **mailbox** is a connected address. "Last chosen" is when someone chose to act in an organisation, the only moment the database records.

## Alternatives

- **No address at all**: names only. An operator could then not reach an administrator from the page, which the team needs in practice. Not taken; the administrators' addresses are the one piece of a member the page carries.
- **Addresses of every member** in a list. The list of members is not what the team needs, and every address of a member who is not an administrator is one more person the operator reads across organisations. Not taken.
- **The operator as an administrator of a platform organisation.** It would make the operator a member of every organisation's data, or of none. Not taken: it would reach into organisations as an administrator does, rather than read figures.
- **Operators listed in the configuration** (`OPERATORS=…`). It would make an operator a setting of the deployment, read at start, rather than a person in the database, and the deployment would then name people. Not taken: the request was for people marked in the database.
- **Operators entering any organisation** to act in it. Not taken: that is the reach the guarantee forbids, and not what the team asked for.

## Consequences

- **An operator reads the names and addresses of the administrators of every organisation**, and the names of the organisations. This is the one place where an organisation's administrators are seen from outside it. It is deliberate, and it is the part that could be reversed first (see below).
- A person marked as an operator keeps their membership and their role in each organisation; the page adds nothing to what they can do there.
- The figures are read at each request, from the whole database: they are for an operator to look at, not for a page the members see, and they are not cached.
- The migration is additive: the version before this one ignores the column, and a server of it is unaffected.
- Specified in [the operations suite](../../tests/operations/README.md) as `GetAdministration`, in the module `administration`, on the Background `test/operated`: an operator is told the figures, and the checks of who may ask are its counterexamples.

## What would reverse it

- If the team no longer needs to reach administrators from the page, the administrators' list goes, and the page keeps the counts and the names of the organisations.
- If operators must act in organisations, for support, that is another decision, with the organisation in the audit trail, and this one would not be the place for it.
