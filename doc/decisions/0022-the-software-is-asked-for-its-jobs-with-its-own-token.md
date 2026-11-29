# 0022 — The software asks for its own jobs with its own token

## Context

The server does some things on its own clock: it expires sessions, erases what is past retention, and fetches every watched mailbox. They are the software's operations, not a person's: no one asks for them, so no route served them, and the operations suite, which can only call the front door, could not run them. What the server does on its clock was therefore told, not checked, and an hourly job cannot be waited for in a test.

The suite's black-box cases must be able to ask for these jobs, as an actor of its own. The software must be authenticated as itself, not as a person: no session, and no password of a person.

## Decision

- The jobs are operations of the agent **Software** in `tests/operations`: `ExpireSessions`, `ErasePastRetention`, `FetchEveryMailbox`, each with its entry under `/api/software/`.
- The software calls them with **a bearer token**, `Authorization: Bearer <SOFTWARE_TOKEN>`, which the server compares in constant time and never logs. It is one secret of the installation, as `APP_SECRET` is, and is at least 32 characters long.
- The routes are **mounted only when `SOFTWARE_TOKEN` is set**. Unset, nothing under `/api/software` is answered, as for any unknown route. The development configuration leaves it unset.
- A call runs the job of the clock at once (`tooling/tasks.ts`, `runNow` in `tooling/clock.ts`): the turn is taken now, in one statement, so that the asks of several servers queue on the row. The clock keeps its own turns.
- The suite signs its software in with a **scheme**, not a session: `world.yml` names `scheme: bearer`, and the runner holds the token as a header of every call. That needs a browser that holds headers, which [opspicy](https://github.com/enspirit/opspicy) gained in its unreleased version (`Browser.header`).

## Alternatives

- **A named software user in the database**, with a password or a token hashed in a table. It is a schema change, a row to keep consistent across installations, and a second place where a secret lives. It would be the right design for several software agents; there is one.
- **A cookie for the software**, set by a route. It is a session of a machine, and a route that hands it out is the hole it would be.
- **A route that is only reachable from the operations' own network.** The network is no authentication: any container of the stack would reach it.
- **Making the clock's periods configurable and short on the test stack**, which the suite would wait for. It proves the clock runs, not what the job does, and an hour's wait is not a test.

## Consequences

- The three jobs are specified and checked by the suite, through the front door, in every stack that sets `SOFTWARE_TOKEN`. The stack under the suites sets it, to a test value that opens nothing else.
- A token leaked is a power to erase content past retention and to expire sessions, on the installation that holds it. The operator sets it, and the route is absent unless they do.
- The suite's runner needs the `scheme` mechanism of opspicy, which is released: `Browser.header`, in 0.3.2, and the suite runs on 0.4.0.
- What the clock does and the route does is one code path: `tooling/tasks.ts`.

## What would reverse it

- Several pieces of software (a worker, a second product) that must not share a token: a named software user in the database would replace the one token.
- A need for the software to be called from a place where a bearer token cannot be sent: then the mechanism is reconsidered, not the decision to specify the jobs.
