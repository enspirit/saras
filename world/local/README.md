# local

**The stack under the suites, as processes of this machine.** The operations suite runs on a stack of containers, which needs Docker and the time to build images. This one is the same stack for who has Node.js and a PostgreSQL server and nothing else: the server from the checkout, the stand-ins of the world it calls, a database of the suites' own. It is started for a run and stopped after it ([decision 0039](../../doc/decisions/0039-the-operations-also-run-on-a-stack-of-processes.md)).

It is how the suite is run while working and on a pull request, not the reference: on `main`, CI runs it and then the stack of containers, which is the one that tests the image that ships, and the one a release waits for.

## Public interface

| | |
| --- | --- |
| `emb run test:operations:local` | Starts the stack, runs the suite on it, stops it. `O`, `METHOD`, `CASE`, `ROBUST`, `FAILFAST`, `FAST` and `LOG_LEVEL` narrow the run as they do [`emb run test:operations`](../../tests/operations/README.md). It writes `tests/operations/.report/last.json`, and the logs of the processes beside it (`saras.log`, `mailbox.log`, `llm.log`). |
| `emb run local:up` | The stack alone, until Ctrl-C: to call saras by hand as a case would. It says where each part answers. |
| `node world/local/run.ts` | The same without `emb`; `up` after it for the stack alone, `explorer` to write `tests/operations/.report/explorer.html` from the last run, with no stack. Anything else after it is given to opspicy (`--fast`). |

What it takes from the shell that starts it:

- **`PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`**: where PostgreSQL is and who asks, as `psql` hears them. Without them: `127.0.0.1:5432`, as you, with no password. That role must be allowed to create a database.
- **`OPSPICY_BIN`**: another opspicy than the version [`.env.commons`](../../.env.commons) names, a checkout's `bin/opspicy` say. Without it, that version is taken from npm (`npx`), once.

What it is made of:

| Part | Here | In the stack of containers |
| --- | --- | --- |
| The database | `saras_suites`, on your PostgreSQL server: dropped and created when the stack starts, migrated by the server | The service `postgres`, on a volume of the suites' own |
| saras | `node src/main.ts` in [`software/saras`](../../software/saras/), on `127.0.0.1:7330`, with the env files of the stack under the suites in their order (`base.env`, `.env.commons`, `devel.env`, `test.env`) | The image `saras/saras` |
| The mailbox | [`world/mailbox`](../mailbox/) as it is, on `127.0.0.1:1143` and `:1025`, put back on `:7311` | The service `mailbox`, in the network of `saras` |
| The language model | [`world/llm`](../llm/) as it is, on `127.0.0.1:7380` | The service `llm` |
| The mail host | [`world/mailhost`](../mailhost/) as it is, on `127.0.0.1:1190`, which the env files name | The service `mailhost`, in the network of `saras` |
| The server's outgoing mail | [`mail-sink.ts`](mail-sink.ts), on `127.0.0.1:7325`: it accepts everything, delivers nothing and keeps nothing | [`world/fakesmtp`](../fakesmtp/) |
| The seeds | [`seeds.ts`](seeds.ts), on `127.0.0.1:7392`: the seeds of [`software/storage`](../../software/storage/), installed as dbagent installs them | The service `storage`, which is dbagent |
| What runs the suite | opspicy from npm, at the version `.env.commons` names | The image of that version |

The ports are 73, then the two digits the usual one starts with: the development stack, which takes 72, may be up beside it ([decision 0018](../../doc/decisions/0018-the-stack-takes-the-ports-72xx-of-a-laptop.md)). The mailbox keeps its own, which the seeds name, and the mail host its own, which the env files name.

## Depends on

| | |
| --- | --- |
| Node.js | The version the server asks for: it runs every part. |
| A PostgreSQL server | Yours, on this machine or not. Nothing is installed in it but one database. |
| [`software/saras`](../../software/saras/), [`world/mailbox`](../mailbox/) | Installed (`npm ci`) and, for the server, built (`npm run build`): done at the first run where it was not. The driver of the database is the server's: nothing is installed here. |
| [`tests/operations`](../../tests/operations/) | The suite, and `env/base.env` for what it is configured by. |
| npm | For opspicy, the first time. |

## Must not

1. **Touch a database but `saras_suites`.** The name is written in [`postgres.ts`](postgres.ts) and no variable says another: every case empties it.
2. **Give a process anything of the shell that starts it, or of `.env`.** The server and the stand-ins get their path, their home and what [`stack.ts`](stack.ts) writes; the env files are those of the stack under the suites, which hold no secret.
3. **Listen on another address than this machine's own**, for what it starts itself.
4. **Reach a real mail host or a real model**: its world is the stand-ins of the stack.
5. **Be what a release is judged by.** It runs the sources, not the image, and a stand-in of dbagent: the stack of containers decides.

## Harness

`emb run local:lint` type-checks it, inside `emb run lint`. CI runs `emb run test:operations:local` on the PostgreSQL server of its `test` job, on every pull request: the whole suite, which installs every seed under `test/` through `seeds.ts`. On `main` the stack of containers then runs the same suite with dbagent: a seed the two install differently shows as a case that passes in one and not in the other, there and not before.

## Status

> **In flight:** nothing.

- **Most of a narrowed run is opspicy reading the suite**: the stack is up in a second or two, and reading the specifications takes over ten, whatever `O` asks for ([O11](../../doc/upstream/opspicy.md)).
- **The explorer is not written at each run**, for the same reason: `node world/local/run.ts explorer` writes it.
- **Of dbagent, `seeds.ts` does `POST /seeds/install` and `GET /ping`**, which is what the suite asks. `emb run demo`, the flush of a seed and its rebuild stay the stack of containers'.
- **`emb run operations:lint` still needs Docker**: it type-checks `config.ts` against the types in opspicy's image.
