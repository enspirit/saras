# 0026 — Who calls in a case is signed in by a session of the seed

## Context

Every case of the operations suite sets its Background, then signs in who calls and whoever looks on: two browsers a case on average, 1250 sign-ins a run. A sign-in checks a password, which is slow on purpose: 38 ms each, 47 of the 121 seconds of the fast run, more than the 623 calls the suite is about.

A session of saras is a row of the database, and its cookie carries the number of that row. Installing a seed empties the table: a session opened once at the start of a run does not outlive the first case.

## Decision

- **The seed `test/base` holds a session for each of its four people**, open for a day from the moment it is installed, under a token the suite knows (`the-session-of-ada`): its hook plants them, as it plants the invitation of nora and the link of milo. The seeds that inherit it hold them too.
- **`world.yml` tells each token**, beside the address and the password, and the suite's `config.ts` gives the browser of who calls, and of whoever looks on, the cookie `sid` of that token. Nothing is called.
- **Somebody on another browser is another actor**, `adminElsewhere`, `memberElsewhere`, who signs in there with their password: a session of its own, which ChangePassword closes and SignOut leaves open. One actor looked through twice shares one session.
- **SignIn is specified as it was**: a visitor gives an address and a password, and the call is the case.

A run makes 11 sign-ins. The fast run takes 77 seconds where it took 121, the complete one 110 where it took 159.

## Alternatives

- **Sign in once at the start of a run, and keep the cookies.** What webspicy suites did, where a token outlives the cases. Here the first seed installed closes every session.
- **Sign in once, and have the sessions written back after each seed.** The suite reads the database and never writes it.
- **A password hash that is quick to check, under the suites.** The server would check passwords another way where it is tested than where it runs.

## Consequences

- Every case starts with four sessions open, whoever calls: what a clause says of the sessions is said of what an operation opens or closes, never of how many there are.
- Somebody signed in by a session the Background does not hold (a Background that does not inherit `test/base`) is not signed in, and nothing says so before the case does.

## What would reverse it

- A session that is more than a row: bound to the browser it was opened on, or signed. The seed could not hold one, and the suite would sign in again.
- A second factor required under the suites: a session of the seed would step over it, and the cases would no longer start where a person does.
