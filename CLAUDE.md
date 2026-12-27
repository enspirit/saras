# saras — for an agent working here

saras is a self-hosted web tool to answer email with the help of AI. One Node.js server (TypeScript, run directly, nothing compiled) serving its own interface, on PostgreSQL. Its promises about privacy are the product: do not trade one for convenience.

## The map

```
software/saras/     the server and its interface: src/ (domain, tooling), web/, cli/ (the tool of AI agents), shared/, public/, test/
software/storage/   the seeds of the stack's database (dbagent): data/empty, data/demo, data/test
world/mailbox/      a member's mailbox, as the stack meets it (IMAP + SMTP, sample emails)
world/fakesmtp/     the outgoing mail server of the stack (delivers nothing)
world/llm/          the language model of the stack (a stand-in for OpenRouter)
world/mailhost/     a mail host of the stack (a stand-in for Google's sign-in; saras reaches one on its own machine only)
world/local/        the stack under the suites as processes: the operations suite without Docker
world/chart/        the Helm chart, for an operator on Kubernetes
tests/operations/   the black-box specification of the operations, one file each; opspicy, a project of its own, runs it from its image
tests/harness/      checks on the repository: links, import boundaries, twin modules
doc/                user stories, operations, architecture, design, decisions/, upstream/
bin/demo            what `emb run demo` runs
```

Each component's `README.md` is its contract. Read it before changing the component, and change it in the same change.

## Commands

`emb` is the only entry point; CI calls the same tasks.

```sh
emb run lint            # type-check, links, import boundaries, twin modules, helm lint — seconds
emb run test            # unit + integration, on a checkout (no stack)
emb up                  # the development stack, a mocked world: saras on :7230, the explorer of the operations on :7280, postgres, storage, mailbox, mailhost, fakesmtp, llm
emb run test:postgres   # integration tests on the stack's PostgreSQL
emb run test:operations # the operations' specification — on the development stack (emb up) or the stack under the suites (O=boards narrows it)
emb run test:operations:local # the same suite without Docker: Node.js and a PostgreSQL server (PGUSER, PGPASSWORD…); only the database saras_suites is touched
emb run demo            # the demo organisation and its mailbox (S=demo-en, S=demo-fr: the demo in one language)
```

In `software/saras`: `npm test`, `npm run test:unit`, `npm run typecheck`, one file with `node --test test/unit/<name>.test.ts`.

**Done means:** `emb run lint` clean and `emb run test` passing, and the stack suites when the change touches the stack, a compose file, an env file or a seed. If something is red or was not run, say so.

## What will bite

- **The development database is disposable; the QA database is not.** The development stack (`emb up`) is a mocked world and holds nothing real: the operations suite empties its database, and that is how it is run there (`emb run test:operations`, or the explorer on :7280). Never install a seed on the QA stack (`storage:db.seed`, `db.check`, `POST /seeds/install`): it empties every table, and the operations suite refuses to run there. `emb run demo` and `storage:db.apply` are safe on either. The QA stack: `COMPOSE_PROJECT_NAME=saras-qa COMPOSE_FILE=docker-compose.base.yml:docker-compose.qa.yml emb up`, which holds the real secrets and the real world. Decision 0028 says why.
- **`.env` holds real secrets, and only the QA stack takes them.** Do not read it or print it. `docker compose config` prints the resolved environment: use `config --quiet`. To see what a container got, grep `docker inspect` for the one variable, and say "from .env" rather than the value. The development stack takes nothing from it.
- **Env files.** `software/saras/env/base.env` describes every variable the server reads; `devel.env` is the mocked world, with development values only; `qa.env` names what it takes from `.env` as `${NAME:-default}`; `test.env` pins every one of those for the suites. No compose file lists `.env`. A new variable goes in `src/tooling/config.ts` and `base.env`; `test/unit/configuration.test.ts` holds them together. These files hold no secret, yet a tool may refuse to touch `**/env/*.env`: ask, do not work around it.
- **Guarantees that are not settings.** Every LLM request carries the zero-retention clause; a mail server gets a password over TLS only, unless it is local (which is why `world/mailbox` runs in the network of the saras container: decision 0005); nothing of an organisation is reachable from another; credentials are sealed with `APP_SECRET`; no log holds a secret or anything of a mail, whatever `LOG_LEVEL`. A change that makes one of these configurable is the wrong change.
- **`kubectl` may point at a real cluster.** The chart is held by `helm lint` and `helm template`, which reach none. Never `helm install` or `kubectl apply` to see whether it works: ask.
- **The mailbox and mailhost containers follow saras.** Recreating `saras` alone leaves `mailbox` and `mailhost` in the old network; `emb up` puts it right (`emb run demo`, the mailbox).
- **A migration is applied when it is saved.** The development stack watches the sources: a file added to `software/saras/src/tooling/db/migrations/` and listed is applied to the development database at once, and not again once edited. Write it right first (`npm test`, or a stack of its own), and never edit one that was released: add another.
- **A seed is flushed, not written.** Change the organisation of a demo by changing `software/saras/scripts/demo/demos.ts`, then `emb run storage:demo.rebuild`, and review the diff; the Background of the operations suite by changing `tests/operations/backgrounds/base.ts`, then `emb run storage:test.rebuild`. A mailbox's access is sealed with the server's secret: the demo seed carries none, and a seed under `data/test/` carries one that only the secret of `env/test.env` opens.

## Rules of the code (`software/saras`)

Each is held by a test, which will tell you:

- No file over 200 lines, no function over 20 (`test/unit/size.test.ts`).
- The areas of `src/domain/` are the modules of the specification. One file per operation, in `src/domain/<module>/`, named after it, and one per observation (what only reads): its clauses are its specification's to say, and the file does not repeat them; what a module keeps is in its `state/`, where the specification declares it (`state.yml`); its pure decisions in its `computations/`, with a table of cases and no mock. A new operation or observation is also a specification in `tests/operations/specification/<module>/` ([decision 0038](doc/decisions/0038-the-domain-is-cut-as-the-specification-is.md)).
- An operation is an object, `operation({ name, call })`, and so is an observation, run with `run(world, operation, …)` and called by nothing else. The runner opens its transaction: it opens none itself and reaches nothing outside saras, unless it says `transactionPolicy: 'within_call'`: it then takes each of its transactions itself, and holds none while it asks a mailbox or the LLM. Its name is the specification's (`src/domain/operation.ts`, `test/unit/operations.test.ts`, `test/integration/running-an-operation.test.ts`, decision 0037).
- The browser has operations too: every request that changes something is an `operation({ name, forgets, call })` of `web/api/`, run by a page with `run(operation, …)` and called by nothing else; what it changes of what the browser keeps (`web/kept.ts`: attributes, prompts, mailboxes) is its `forgets` (`web/operation.ts`, `test/unit/browser-operations.test.ts`, decision 0064).
- Every statement is in the state of a module, `src/domain/<module>/state/`: an operation or an observation asks the state by name, and writes no SQL (`test/unit/statements.test.ts`).
- The domain knows nothing of HTTP; the browser imports nothing of the server; `shared/` declares the domain objects once and imports nothing (`tests/harness`, `test/unit/shared-types.test.ts`).
- Nothing is said with `console`: `log.info('what happened', { fields })` (`src/tooling/log.ts`), which redacts every line. Never a field holding an address, a folder, a body or anything of a mail: a mailbox, a member and an organisation are numbers in a log (`test/unit/logging.test.ts`, `test/integration/what-the-log-says.test.ts`, decision 0012).
- No sentence in the code: the interface's words are in `public/i18n/`, in every language; the server sends codes (`src/tooling/messages.ts`).
- Colours and fonts only in `public/design/tokens.css`, and a brand's inputs only in its `theme.css`, the default brand's in `public/brand/`; pages call components (`test/unit/design-system.test.ts`).
- No explanation is written on a screen: contextual help is a `HelpButton`, a question mark beside the title or label it explains, and its text is in the dialog it opens. Titles, labels, warnings and errors stay on the screen ([decision 0158](doc/decisions/0158-help-is-behind-a-question-mark.md)). No test holds it.
- Controls on one line have one height: a button takes the size of the line it joins, small in a tool bar or a row of a table, medium beside a title or in a form, and never a size of its own ([decision 0069](doc/decisions/0069-a-control-has-one-height-one-radius-one-padding.md)). No test holds this one yet: a change to a screen is looked at before it is called done, in the style guide and in the demo, in French as in English (`npm run design`, [`DESIGN.md`](DESIGN.md)).
- A new table, module or family of operations is the last resort. Before adding one, name the closest concept the domain already has (`system.yml`, the `state.yml` of the modules) and say what the new one does that it cannot. A constraint of today's schema is not a reason: a column that becomes optional is a migration, not a second model. When the decision says the new thing works "as X does", it is X: generalise X. Its record says so under Alternatives, and lists what sweeps X ([`doc/decisions/README.md`](doc/decisions/README.md)); decisions 0072 and 0078 are what it costs otherwise. Two modules with the same operations on two things, and two tables with the same columns, are flagged (`tests/harness/twins.ts`, `test/integration/twin-tables.test.ts`): what they see is written already, so ask the question first.
- Erasable TypeScript only (no enum, no parameter property): Node strips the types and runs the file.
- The schema changes by a new migration, numbered, that leaves the previous version of the server working (`test/integration/migrations.test.ts` holds the numbering; the rest is yours).
- Several servers may share one database. What must happen once is decided there, not in a server's memory: a turn of the clock (`src/tooling/clock.ts`), a key held (`db.hold`).

## Writing here

- A fact lives in one place. Documents link to each other rather than repeat; `emb run lint` fails on a link that leads nowhere.
- A choice between real alternatives is a record in `doc/decisions/`, with what would reverse it: [its README](doc/decisions/README.md) says what a record holds.
- A commit message has no line over 80 characters. Its first line is short and says, concisely, what is now true; below it, after a blank line, one or two paragraphs say why, and what a reader of the history needs to know. Older commits put it all on one line: do not follow them.

## Read the one the task calls for

| Task | Read |
| --- | --- |
| Running the stack, the suites, the env files, translations, changing the schema | [`HACKING.md`](HACKING.md) |
| What a feature is meant to do | [`doc/1-user-stories.md`](doc/1-user-stories.md) |
| An operation, the state it changes | [`tests/operations/specification`](tests/operations/specification/): `system.yml` (the modules, in order), `agents.yml`, then the module's `state.yml`, `operations/` |
| Known deviations, the product owner's decisions | [`doc/2-deviations.md`](doc/2-deviations.md) |
| Where a new thing goes; who may rely on whom | [`doc/3-architecture.md`](doc/3-architecture.md) |
| Whose an email is: us, internal, them, ours, theirs, and the examples that say so | [`doc/7-us-and-them.md`](doc/7-us-and-them.md) |
| The interface: tokens, components, screens, brands | [`doc/4-design.md`](doc/4-design.md) |
| Working on the brand or the design system with Node.js alone: no `emb`, no Docker | [`DESIGN.md`](DESIGN.md) |
| The code layout of the server | [`software/saras/README.md`](software/saras/README.md) |
| Seeds, the demo | [`software/storage/README.md`](software/storage/README.md) |
| The Helm chart | [`world/chart/README.md`](world/chart/README.md) |
| What is specified of the operations, the Backgrounds, how the suite meets saras | [`tests/operations/README.md`](tests/operations/README.md) |
| Something Elo, opspicy or emb lacks: an idea, a requirement, an issue to file there | [`doc/upstream/`](doc/upstream/README.md), one file per project |
| The notation of a specification: its citizens (a name, a description, a formaldef), clauses, predicates, functions, conditions, cases | [`doc/suite.md` of opspicy](https://github.com/enspirit/opspicy/blob/main/doc/suite.md), which is not in this repository: [decision 0020](doc/decisions/0020-opspicy-is-a-project-of-its-own.md) |
