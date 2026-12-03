# 0027 — What an operation leaves to be done is in the state, and is the software's to do

## Context

Three operations answered, then went on: ChooseWatchedFolder, RenewMailboxCredentials and ChangeMailboxServers each started a fetch of the mailbox that nobody waited for. Their specifications said "the mailbox is fetched at once" as what triggers them, which it is not: it is what they bring about, later.

So "after" meant two things. A postcondition was read of the state the call leaves, and the suite read it once the fetch was over: it waited for the server to be at rest after every call that changed something, and before every seed, 848 times a run, 26 seconds, for the seven examples that needed it. Clauses were bent to hold at both moments (`among(old.emails, emails)`), and what the fetch did was charged to the operation that started it: when the mailbox was last fetched was among what ChooseWatchedFolder controls.

## Decision

- **A postcondition is of the state right after the call.** No operation is specified by what happens later.
- **An operation that leaves work to be done leaves a state that says so.** The three operations leave the mailbox with no last fetch: `last_sync_at` is emptied, as the last error is. It reads "never fetched" until it is.
- **Doing it is another operation, of the software: FetchMailbox**, which that state triggers. Its `ReqTrig` says it in the same state variables, `mailbox(input.id).folder != null && mailbox(input.id).lastSyncAt == null`, so that the postconditions of the three imply it. Nothing checks a trigger yet: the implication is there to read.
- **The server performs it at once**, as it did, where it fetches on its own: where `SYNC_INTERVAL_MINUTES` is not 0. Where it is 0, it fetches nothing on its own, on its clock or otherwise: the mailbox stays to be fetched until a member asks (FetchMailboxNow, which was FetchMailbox) or the software does, with its token, `POST /api/software/mailboxes/:id/fetch`.
- **The stack under the suites has 0**, as it had, so nothing outlives an answer there, and the suite waits for nothing.

## Alternatives

- **Keep the wait, for the operations that say they leave work under way.** The suite would be as fast, and a postcondition would still be of two moments.
- **A switch of its own for fetching at once.** One more setting, for what `SYNC_INTERVAL_MINUTES=0` already says: manual only.
- **Have the interface ask for the fetch** once the folder is chosen. It cannot after a sign-in at the host, which ends on the server.
- **A column that says a fetch is due.** "No last fetch" says it, with what the page of the mailboxes already shows.

## Consequences

- With `SYNC_INTERVAL_MINUTES=0`, choosing a folder no longer fetches the mailbox: it did, whatever the setting. An installation that set 0 to fetch by hand only now fetches by hand only.
- A mailbox to which access is given again reads "never fetched" for the moment it takes to fetch it.
- A server that stops between the answer and the fetch leaves the mailbox to be fetched: the next turn of the clock fetches it with the others.

## What would reverse it

- Triggers that are checked: a case would then show that the state an operation leaves has the software act, and the implication would be held, not read.
- An installation that fetches by hand and must still fetch at once after a folder is chosen: the two would need a setting each.
