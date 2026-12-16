# 0095 — A member is seen by any request of their browser, a few minutes apart at most

> **Follows [0036](0036-an-operator-sees-the-figures-of-the-installation.md)**, whose page said when an administrator last *chose* to act in their organisation.

## Context

The operators follow who actually uses the installation from the administration page (`GetAdministration`). It said "Last chosen": when a person last chose, in the menu of their organisations, to act in one (`memberships.acted_at`, [decision 0035](0035-a-browser-acts-in-one-organisation-at-a-time.md)). A member of one organisation never chooses: the column stayed empty for nearly everyone, and the page said "Never" of administrators who use the tool every day. Its "active" figures counted the same choices, and were near zero.

Nothing else records a member's activity: a session keeps when it expires, not when it was last used, and it is per browser, not per organisation.

## Decision

**A membership says when its person was last seen in that organisation**: `memberships.seen_at` (migration `0039`), written by any request of a browser that acts there.

- **No statement is added to a request.** The statement that reads the session of every request (`signedInBy`, made one by [decision 0094](0094-the-process-is-read-in-one-statement.md)) writes the membership in the same statement, as a data-modifying `WITH`.
- **At most once in five minutes** (`SEEN_EVERY_MINUTES`): the write is made only when the membership was last seen longer ago than that. Between, the statement reads as before and writes nothing; a request answered while the moment is being written waits for that one row only.
- **The page says "Last seen"** of each administrator and of each organisation (its most recent member), and its "active" organisations and members are those seen within thirty and seven days.
- **The membership acted in, not the person.** A person of two organisations is seen in the one their browser acts in; an operator sees nothing of where else a person works, and an organisation nothing of another.
- The migration takes the last choice as the first sight known.

## Alternatives

- **Generalise `acted_at`**: write it at every request instead of adding a column. It says where a person signs in next (the organisation they last *chose*), and a member of two organisations, whose other browser was used last, would then arrive in that other one. The Background `test/last-in-the-other` specifies the choice wins. Not taken: the two moments answer two questions.
- **On the session** (`sessions.seen_at`): one write per browser, and the page then takes the most recent session of each membership. Not taken: a session is gone when its person signs out, and with it the last sight; the operator would read "Never" again.
- **At sign-in only**: a session lasts thirty days, so a member signed in once a month would look absent while using the tool every day.
- **A write per request**: one more statement, or a write at each, on every request. Not taken: five minutes is precise enough for "who uses it", and costs one write in hundreds of requests.
- **A table of visits** (a history of when each member came). It would tell trends, and keep a trace of each member's days that nobody asked for. Not taken.

## Consequences

- The specification declares `seen_at` among the memberships, and `GetAdministration` says each administrator's last sight is the membership's; its example now sees the operator who asks.
- `ListMembers`, the list an administrator of an organisation sees, does not tell it. To add it is a choice of its own: what an administrator may know of when each member works.
- A server of the previous version neither reads nor writes the column.
- A membership that ends takes its moment with it, as it takes its choice and its visits: nothing more to erase.

## What would reverse it

- If a write in the statement of every request were seen to slow requests down, under many members at once: the five minutes would grow, or the moment would move to a job of its own.
- If an operator must know more than the last moment (how often, how long), that is a history, and another decision.
