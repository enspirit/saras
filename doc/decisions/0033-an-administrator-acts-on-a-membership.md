# 0033 — An administrator acts on a membership, and a person outlives an organisation they were not alone in

## Context

A person has a membership of an organisation, apart from what they sign in with ([decision 0031](0031-a-session-says-which-organisation-it-acts-in.md)), and will come to have several ([the brief](../multi-organisation-brief.md), 3c). Three operations still treated the person as the organisation's: **DeleteMember** deleted the person, **DeleteOrganization** took every member with it, and an administrator could give any member a link to a new password (**CreatePasswordResetLink**) or take their second factor away (**ResetSecondFactor**).

With two memberships each of these reaches into another organisation: an administrator of one deletes a member of the other, or chooses the password that opens it. They are settled before anybody can have a second membership, so that the day one can, nothing is open.

## Decision

**DeleteMember ends a membership.** What the person made for the organisation passes on as before, within that organisation: their prompts, their shared mailboxes, the boards they shared. What was theirs alone there goes: their own mailboxes, with what was kept from them, their own boards, the sessions that act there. The person goes only when it was their last membership, and is otherwise who they were everywhere else.

**DeleteOrganization spares who is a member of another.** Its memberships go with it, and of its members those who are members of nothing else.

**DeleteOwnAccount ends every membership**, and is refused while the person is the last administrator of any of their organisations. In each, what they made for it passes to its longest-standing other administrator.

**A role is the role of a membership**: AppointAdministrator and RemoveAdministratorRole change the one of the organisation acted in.

**An administrator resets the access of a person who is a member of their organisation alone.** For anybody else CreatePasswordResetLink and ResetSecondFactor are refused, `403 members.memberElsewhere`: a password and a second factor are the person's, wherever they use them.

**None of it shows while everybody has one membership**: no route, no answer and no status changes, and every specification of [`tests/operations`](../../tests/operations/) passes as it was. What it changes is held by tests in which a second membership is planted in the database.

**`users.org_id` and `users.role` stay, and say the person's oldest membership.** A server of the version before reads them, and the version before that one reads nothing else. A person is still made there, the database giving them the membership it says; the server keeps the two columns in step where it changes a membership; and what the database does of a row of `users` no longer takes a membership away (migration `0010`). A session that names no organisation acts in the one `users` says.

## Alternatives

- **The two powers over a person's access removed.** No refusal would then tell an administrator that one of their members is one elsewhere. But where the server has no outgoing mail of its own, an administrator's link is the only way back for a member who lost their password.
- **The two powers kept, for whoever is the person's administrator somewhere.** What the context describes.
- **Dropping the two columns now**, as the brief planned at the end of this step. A server of the version before still writes them for every person it makes: the migration would break it while an upgrade is under way, which a migration must not ([HACKING](../../HACKING.md)). It is a migration of the release after.
- **The database keeping `users` in step with `memberships`**, by a trigger of its own. When an organisation goes, the database takes its memberships and whoever `users` says is of it in an order nothing fixes: the server says who is spared before it deletes, in the same transaction.
- **Deleting an organisation refused while one of its members is a member of another.** It would tell its administrator who is.

## Consequences

- **The refusal tells an administrator that a member is one of another organisation**, and not which. It is what keeping the two powers costs.
- A person removed from the organisation `users` says they are of is said to be of their next oldest: a server of the version before then takes them for a member of that one alone.
- While an upgrade is under way, a server of the version before deletes the person where a membership is to end, takes every member with an organisation, and resets anybody's access: as it did. It matters only once a person has two memberships, which that version cannot give.
- The two columns, the trigger and `SAYS_THE_OLDEST` go together, in a migration of their own, once no server that writes them is left; `memberships` then joins the seeds ([`software/storage`](../../software/storage/README.md)).

## What would reverse it

An organisation that must be able to remove a person from the installation: a regulated one, answerable for every account its people hold. An operator does that today.
