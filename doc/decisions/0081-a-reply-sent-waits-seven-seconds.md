# 0081 — A reply sent waits seven seconds

> **Amends [0060](0060-a-reply-sent-waits-ten-seconds-and-can-be-taken-back.md)**: a reply sent, and a new email as one ([0072](0072-a-member-writes-an-email-that-answers-none.md)), waited ten seconds before it left. It waits seven. Where a record before this one says *the ten seconds*, it speaks of this wait.

## Context

What is sent waits a few seconds, during which who sent it takes it back or has it leave at once (0060). How long is the installation's, `SEND_DELAY_SECONDS`, and it was ten unless the installation said otherwise.

The product owner finds ten long in use, and asked for seven: once the row was read, the rest of the wait is watched, or cut short with *Send now*.

## Decision

**`SEND_DELAY_SECONDS` is seven unless the installation says otherwise.**

Nothing else of 0060 changes: the row, *Undo*, *Send now*, who hands the reply over and when. The browser counts what the server tells it (`leavesAt`), and holds no duration of its own.

## Alternatives

- **Keep ten.** Rejected by the product owner: see the context.
- **Five, as some mail clients have by default.** Not taken: the row is read before a slip is seen in it, to whom and what it says, and five leaves little after that.
- **A member's setting.** Not taken: nobody asked for a delay of their own, and it is what 0060 keeps for the day somebody does.

## Consequences

- An installation that sets `SEND_DELAY_SECONDS` keeps what it set. One that sets nothing waits seven seconds from its next start; a reply that was leaving then leaves when it was told it would.
- The stack under the suites still sets an hour, and its tests of a reply that leaves at once still set 0.
- The specification of SendReply, the design of the reading pane and the style guide say seven.

## What would reverse it

Members who see their slip as the reply leaves: the default goes back up, or the delay becomes a member's setting, as 0060 already says.
