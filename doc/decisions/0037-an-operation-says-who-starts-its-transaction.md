# 0037 — An operation says who starts its transaction, and a runner runs it

## Context

An operation was a function given the whole world: the database, the mailboxes, the LLM, the outgoing mail. Whether what it wrote was written together was left to each one. Twelve opened a transaction around the part they judged needed it; the others ran their statements one after the other on the pool, so that an operation refused or failed halfway kept what it had written until then: a system attribute removed and not put back as edited, the link to reset a password forgotten with no new one made, the proposals of old emails erased and their text not.

Nothing but reading each operation said which was which, and nothing kept an operation from holding a transaction open while it waited on a mail server.

## Decision

**An operation is an object**, made by `operation({ name, transactionPolicy, call })` in [`src/domain/operation.ts`](../../software/saras/src/domain/operation.ts): its name, which is the specification's, who starts the transaction it changes the state in, and `call`, which performs it. **Nothing calls `call` but the runner**, `run(world, operation, …)`: a route, a job of the clock and a test run an operation.

**The transaction policy is one of two**, named as in [startback](https://github.com/enspirit/startback):

- `before_call`, the default: the runner opens the transaction right before `call`, commits when it returns and rolls back when it throws, a refusal included. Everything the operation reads and writes is in that one transaction.
- `within_call`: the operation starts its transactions itself, as part of what it does. It is the policy of an operation that reaches a mailbox, the LLM or a mail host on the way, which no transaction is held open for, and which none takes back.

**The policy decides what the operation is given**, and the types hold it (`src/domain/world.ts`). A `before_call` operation is called in `Transacted`: the state through the transaction (statements only: it cannot open another), sealing, the configuration, the count of wrong guesses; no mailbox, no LLM, no outgoing mail. A `within_call` operation is called in `Untransacted`: the whole world, and of the database only what opens a transaction or holds a key, so that it runs no statement outside one.

**A `within_call` operation shows its units.** What it reads and writes together is one `db.transaction(…)`; what it asks of a third party is asked between two, with none held. SendReply reads the email and the mailbox, hands the reply to the mailbox, then records it; ChooseWatchedFolder has the mailbox watch the folder, and only then has it fetched; the sign-in at a host is forgotten before its answer is judged, so a refused answer cannot be given again. The fetching of mailboxes, which the world holds and several operations share, is made the same way.

**The state opens no transaction** (`state/`): its functions run statements on what they are given, a transaction or the database, and who calls them decides which.

**The transaction is passed, not ambient**: `call` receives it as `db` and hands it to the functions of `state/`. What several operations have in common (`admit`, `changeRole`, `correctSorting`, `openAccount`…) stays a function, called by each within its own run: an operation does not run another.

## Alternatives

- **The transaction in the HTTP layer**, around every `POST`, `PUT`, `PATCH` and `DELETE`. The clock runs operations with no request (ExpireSessions, ErasePastRetention, FetchEveryMailbox); sixteen operations reach a third party and must not hold a transaction meanwhile; and a route may apply several operations. The invariant is the operation's, so it is said there. Not taken.
- **Each operation opens its own**, as before, with a rule. It is what left most of them without one. Not taken.
- **An ambient transaction**, kept in an `AsyncLocalStorage` and found by `state/`. Nothing to pass around; but what is started from within an operation and outlives it, such as the fetch that follows a mailbox being connected, would inherit a transaction that is over. Not taken.
- **A class per operation**. The factory infers what an operation is given from the parameters of `call`, and an object says the same with less. Not taken.
- **More metadata**: who may run it, its input, its entry. The specification holds them already, and [the server reads them there](0021-an-input-is-refused-when-it-is-not-of-its-type.md). Not taken: the object says what only the code knows.

## Consequences

- An operation refused or failed leaves nothing behind. One that must leave something when it is refused cannot be `before_call`.
- A `before_call` operation holds one connection of the pool from its first statement to its last, the hashing of a password included, and its statements run one at a time: no `Promise.all` over the transaction.
- `now()` is the same moment throughout an operation.
- A transaction does not order two operations that check and then act: where it matters, a row is held (`lockedMember`; the organisation while its administrators are counted; the emails while a rule sorts them again), a key is held, or the database refuses (a unique index). That is still each operation's to say. What the database refuses for being kept already is told by the runner as a refusal, `conflict` and `request.sameMoment`, not as a failure: the operation checked first and names its clause when it could see it. `test/integration/at-the-same-moment.test.ts` holds it, with two servers on one database: it decides nothing on the embedded database, where one comes after the other, and everything on a PostgreSQL server.
- A route that applies several operations (the settings) runs each in its own transaction.
- `test/integration/running-an-operation.test.ts` holds what the runner does of each policy.
- Every operation of the specification is an object of its name: fifty-one are `before_call`, sixteen `within_call`. `test/unit/operations.test.ts` holds the two lists together, names the two specified operations another's object performs and the four objects the specification does not hold, and holds that nothing calls an operation but the runner.
- **An observation is an operation that changes nothing**, and an object like the others: every observation of the specification is one, of its name, in the area of its module and in a file named after it (`boards/list-boards.ts`, `emails/read-email.ts`); the same test holds it. A route that reads runs an object, as a route that writes does. Most are `before_call`: what one reads is read in one transaction, which holds a connection of the pool meanwhile. Those that ask a mailbox (ListMailFolders, the file attached to an email), or read nothing of the state (CheckRule), are `within_call`.

## What would reverse it

- Operations waiting on the pool while passwords are hashed: the hash is then computed before the transaction, by the caller or in a `within_call` operation.
- A third policy turning up, or operations that need to run one another: the runner would then be more than a function, and startback's own (`around_run`, a context) is the model to take.
