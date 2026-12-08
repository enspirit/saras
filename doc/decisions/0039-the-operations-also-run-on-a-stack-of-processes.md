# 0039 — The operations suite also runs on a stack of processes, without Docker

## Context

The operations suite ran on a stack of containers and nowhere else: `emb up`, or the stack under the suites that CI starts. That is right for what a release is judged by, since the suite then meets the image that ships. It is slow for writing a specification or the operation it says: images to build, a stack to keep up, and no way at all on a machine without Docker, which is what an agent working on the repository often has.

Nothing of the stack needs a container but two of its parts. The server, the mailbox and the language model's stand-in are Node.js programs that run from a checkout. opspicy is published on npm at the versions its image has. What is left is dbagent, which installs the seed each case starts from, and the outgoing mail server.

dbagent is a Ruby program, and not one to install beside a checkout: its gem, as published, holds none of its files, and from its sources it asks for Ruby and its gems, one of which, on Linux, wants the headers of a library of the system. Of all it does, the suite asks one thing, `POST /seeds/install`: empty the tables a seed names, fill them from its files, run its statements.

## Decision

- **[`world/local`](../../world/local/) is the stack under the suites as processes of this machine**: `emb run test:operations:local` starts it, runs the suite and stops it. It needs Node.js and a PostgreSQL server.
- **The server and the stand-ins run from the checkout as they are**, with the env files of the stack under the suites in the order `docker-compose.test.yml` lists them. Only where things are differs: the database, the port, the addresses of the language model and of the outgoing mail server.
- **The seeds are installed by a stand-in of dbagent**, [`seeds.ts`](../../world/local/seeds.ts), which reads the same folders of [`software/storage`](../../software/storage/) and does what `POST /seeds/install` does. dbagent stays the reference.
- **The database is `saras_suites`, by name, on the PostgreSQL server the shell names** (`PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`). It is dropped and created at each start. No variable says another name: a suite that empties its database cannot be pointed at one that holds something.
- **No process of it is given the environment of the shell, nor `.env`.** emb loads `.env` for every task; the server started here gets its path, its home and what the stack writes.
- **A pull request is judged on this stack, a release on the stack of containers.** The `test` job runs the suite here, on the PostgreSQL server it already has, for every pull request and on `main`. The `specification` job runs it on the stack of containers, with dbagent and the image that ships: on `main` and on a version tag, where `publish` waits for it as before; on a pull request that changes what makes the containers (a Dockerfile, a compose file, an Embfile, an env file, the workflow itself); and on a branch when somebody asks for it.

## Alternatives

- **dbagent from its sources, beside the checkout.** The reference itself, and no second reading of what a seed is. Rejected for what it asks of the machine, above; it is what this stack was first tried with.
- **The embedded database of the server (PGlite), and no PostgreSQL server at all.** It lives in the server's process: the suite, which reads the state behind the front door, and what installs the seeds could not reach it. Rejected; and the suite on a real PostgreSQL is the suite as production has it.
- **Seeds installed by the server itself, on a route of the stack under the suites.** A route that empties every table, in the product, kept off by a setting. Rejected: the server has no such route, and should not.
- **Only this stack, and no containers in CI.** Rejected: the image would ship untested, and dbagent, which the demo and the rebuild of the seeds still need, would be held by nothing.

## Consequences

- A seed is read by two programs. They are held together by the suite, which CI runs on both stacks on `main`: every seed under `test/` is installed by each, and the same cases follow.
- What only the stack of containers shows, and no file of the list above announces, is seen after a pull request is merged, not before: a seed that dbagent installs differently, a source file the image leaves out. A red `main` publishes nothing; who expects such a difference has the `specification` job run on the branch by hand.
- [`world/llm`](../../world/llm/) says its port and its address by `LLM_PORT` and `LLM_HOST`, which only this stack sets.
- The suite now runs wherever the integration tests do, on every pull request. An integration test that said again what a case says, one operation answering or refusing from a state a seed can say, went: the integration tests hold what the suite does not see ([the levels](../3-architecture.md#tests)).
- A case that passes here says nothing of the image: its Dockerfile, its user, its network. The stack of containers says that.
- What a narrowed run costs is now opspicy reading the suite ([O11](../upstream/opspicy.md)).

## What would reverse it

- dbagent installable as one command beside a checkout, or its seeds installed by a program of its own in Node.js: `seeds.ts` goes, and the stack keeps the reference.
- The two stacks telling a case differently for a reason that is not a defect of `seeds.ts`: then what differs is said in the README of `world/local`, or this stack is not worth its second answer.
- A stack of containers that starts in the time this one does.
