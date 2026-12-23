# Working on saras

How the repository is laid out, how to run it, and where each thing is written down. What saras is and how to install it is in the [README](README.md).

## The repository

The directory says what a thing is for; [`doc/3-architecture.md`](doc/3-architecture.md) says it in full.

| | |
| --- | --- |
| [`software/saras/`](software/saras/) | The server and the interface it serves: every operation, and the state. Its [README](software/saras/README.md) says what it answers for, and how its code is laid out. |
| [`software/storage/`](software/storage/) | The seeds: the datasets the stack's database is put into, loaded by `dbagent`. |
| [`world/mailbox/`](world/mailbox/) | A member's mailbox, as the stack meets it: sample emails, and replies that go nowhere. |
| [`world/fakesmtp/`](world/fakesmtp/) | The outgoing mail server of the stack: it delivers nothing, and shows what it was given. |
| [`world/llm/`](world/llm/) | The language model of the stack: a stand-in for OpenRouter, which answers deterministically. |
| [`world/mailhost/`](world/mailhost/) | A mail host of the stack: a stand-in for Google, where a member signs in to connect a mailbox. |
| [`world/local/`](world/local/) | The stack under the suites as processes of this machine: the operations suite without Docker. |
| [`world/chart/`](world/chart/) | The Helm chart: saras on Kubernetes, for an operator. Nothing of the stack. |
| [`tests/operations/`](tests/operations/) | The black-box specification of the operations, clause by clause, run through the front door of a stack. What reads and runs it is [opspicy](https://github.com/enspirit/opspicy), a project of its own, taken as the image [`.env.commons`](.env.commons) names. |
| [`tests/harness/`](tests/harness/) | The checks on the repository itself: links, and who may import whom. |
| [`doc/`](doc/) | The [user stories](doc/1-user-stories.md), the [deviations](doc/2-deviations.md), the [architecture](doc/3-architecture.md), the [design](doc/4-design.md), the [decisions](doc/decisions/). |
| [`bin/`](bin/) | The few commands of the repository itself. |

Each component has a `README.md`, which is its contract (public interface, depends on, must not, harness, status), and an `Embfile.yml`, which holds its tasks.

## Commands

Every build and every suite is a task of [`emb`](https://github.com/enspirit/emb) (`npm install -g @enspirit/emb`). `emb tasks` lists them; CI calls them and nothing else.

```sh
emb run setup           # install the dependencies
emb run lint            # type-check, links, import boundaries, the chart
emb run build           # bundle the browser code
emb run test            # unit and integration tests: needs a checkout, not a stack

emb up                  # the stack, in Docker
emb run demo            # the demo organisation and its mailbox, on the stack (S=demo-en, S=demo-fr: in one language)
emb run test:postgres   # the integration tests on the stack's PostgreSQL
emb run test:operations # the operations' specification, on the development stack (its database is disposable) or the stack under the suites
emb run test:operations:local # the same without Docker: on processes started for the run, and your PostgreSQL server
emb down
```

In `software/saras`, each task is the npm script of the same name (`npm test`, `npm run dev`…). `lint` and `test` also hold the Helm chart, and need [`helm`](https://helm.sh/docs/intro/install/) on the machine for it; no cluster.

## The stack

`emb up` starts saras with its sources mounted and watched, and what it runs in:

| Service | Is | On a laptop |
| --- | --- | --- |
| `saras` | The server, restarted and rebundled on change | http://localhost:7230 (`emb logs saras` shows its log, one JSON object per line: [decision 0012](doc/decisions/0012-the-server-logs-json-lines-and-never-what-it-protects.md)) |
| `postgres` | The database | `localhost:7254`, user and database `saras` |
| `storage` | `dbagent`, for the seeds and the pages of the schema | — |
| `mailbox` | The mailbox of sample emails, in the network of `saras` | — (`emb logs mailbox` shows what it was given to send) |
| `mailhost` | The stand-in of Google, in the network of `saras`: a mailbox is connected by a sign-in there without anybody signing in ([`world/mailhost`](world/mailhost/)) | — |
| `fakesmtp` | Where saras's own mail goes (the link of a lost password) | http://localhost:7210 |
| `operations` | The black-box specification, its explorer, and the suite: the database is disposable here, so every case may empty it | http://localhost:7280 (the explorer, with its runs; `emb run test:operations` runs the suite from the terminal) |

The ports are saras's own, so that the stack starts beside another project's: **72, then the two digits the usual port starts with** (3000 is 7230, 5432 is 7254, 1080 is 7210). They are numbered in [`.env.commons`](.env.commons), and `SARAS_PORT=3000 emb up` takes another for once ([decision 0018](doc/decisions/0018-the-stack-takes-the-ports-72xx-of-a-laptop.md)).

It is a **mocked world**, and needs no `.env`: the server is given what [`software/saras/env/devel.env`](software/saras/env/devel.env) says, development values only: a stand-in LLM ([`world/llm`](world/llm/)), a stand-in of Google ([`world/mailhost`](world/mailhost/)), a fake mail server, a disposable database. The real secrets, the real LLM and the real mail are the QA stack's, below ([decision 0028](doc/decisions/0028-the-development-stack-is-a-mocked-world-and-qa-is-the-real-one.md)).

Four compose files, three stacks: `docker-compose.base.yml` says what each service is; `devel` is the mocked world, with ports and mounts, and the operations suite; `qa` is the real world, with `.env` and a database of its own, and no suite; `test` is what CI runs, with no published port and no secret. To run the operations suite on a stack that is not the development one, and to try something without touching the development database, run the test stack beside the first:

```sh
export COMPOSE_PROJECT_NAME=saras-try COMPOSE_FILE=docker-compose.base.yml:docker-compose.test.yml
emb run report:prepare      # once: the folder the suite writes its report to, yours and not root's
emb up
emb run test:operations
```

The database of that stack is a volume of its own (`postgres-suites`), whatever the project is called: the suites empty it, and the QA database is never under them.

The QA stack, which holds the real secrets and the real world, is started with its own project name, so that its volumes are its own:

```sh
COMPOSE_PROJECT_NAME=saras-qa COMPOSE_FILE=docker-compose.base.yml:docker-compose.qa.yml emb up
```

The development stack takes another brand from the shell, a folder of `software/saras/brands/` (the Klaro one is `klaro`), and the demo in French with it: `BRAND_DIR=/app/brands/klaro emb up`, then `S=demo-fr emb run demo`. Unset, the default brand.

It is on http://localhost:7240 (`QA_PORT`), and reads [`software/saras/env/qa.env`](software/saras/env/qa.env) and `.env`.

## The demo and the seeds

`emb run demo` applies the `demo` seed (one organisation, added to whatever the database holds), makes the mailbox of the stack anew, and connects it through the API. The stack has one mailbox, and a mailbox is connected once ([decision 0030](doc/decisions/0030-a-mailbox-is-connected-once-on-the-installation.md)): where another organisation holds it, as Atelier Nord does once the operations suite has run, the demo says so and stops, its organisation applied without a mailbox. It is safe on a database you care about; **installing** a seed is not: `emb run storage:db.seed` empties every table, and asks for a word to be typed.

Three demos take each other's place, under the same account. `emb run demo` is the one of threads of every shape, in two languages, for who works on the interface ([`DESIGN.md`](DESIGN.md)). `S=demo-en emb run demo` and `S=demo-fr emb run demo` are in English and in French alone, to show saras to somebody: the mailbox is emptied of its sample emails, which are in two languages, and given sixteen conversations, the same in both ([`scripts/demo/conversations/english.ts`](software/saras/scripts/demo/conversations/english.ts), which says what each is there to show). They are told to show that where a thread stands and who wrote last in it are two things:

| To show | The thread, in English and in French | Stands in |
| --- | --- | --- |
| We answered, and the work is still ours | *Access for two new colleagues*; *Accès pour deux nouveaux collègues* | In our camp, we wrote last |
| We answered with a question, and nobody said it is their turn: to move to their camp | *Dates for the January workshop*; *Dates pour l’atelier de janvier* | In our camp, we wrote last |
| They answered our question, and it came back to us | *Purchase order for the March audit*; *Bon de commande pour l’audit de mars* | In our camp, they wrote last |
| We wait for their answer | *Slides from last week’s session*; *Supports de la séance de la semaine dernière* | In their camp, we wrote last |
| They wrote that they will come back to us: still their turn | *A workshop for your new team leads*; *Un atelier pour vos nouveaux chefs d’équipe* | In their camp, they wrote last |
| They answered this morning and it waits in the wrong camp: to bring back to ours | *Service contract: two remarks*; *Contrat de prestation : deux remarques* | In their camp, they wrote last |

Five more are to sort, of which a newsletter, two are solved and two archived, each with either side writing last; nine have a topic, three of them a high priority, and a reply waits as a draft. The interface is in the language of the browser, whatever the demo: choose French in Settings to see the French one in French.

A seed is not written by hand: `emb run storage:demo.rebuild` sets the organisation up through the API in a stack of its own and flushes it. See [`software/storage`](software/storage/README.md).

## Changing the schema

The schema is the migrations of `software/saras/src/tooling/db/migrations/`, applied in order by the server when it starts, each once ([decision 0010](doc/decisions/0010-the-server-migrates-its-database-and-several-may-share-it.md)). To change it:

1. Add `NNNN-what-it-does.ts`, with the next number, and list it last in `src/tooling/db/migrations.ts`. It is SQL, run in one transaction: it need not be safe to run twice. Its statements are cut at their semicolons, but for the body of a function, quoted `$$ … $$`.
2. Write it so that **the version before still works on the result**: during an upgrade, servers of both versions share the database. Add now; remove what is no longer used in a later release.
3. Leave the ones before it alone. A migration that was applied is not applied again.

A migration that sets `threads.status` or `threads.attributes_json` fires the trigger that notes that a thread has something to tell its mailbox ([decision 0100](doc/decisions/0100-the-mailbox-follows-where-a-thread-stands.md)): each thread it changes is then looked at again, and its mailbox asked whatever the cases of its organisation now want that it was not told. Renaming a step's key asks nothing of a mailbox as long as the cases are renamed with it; a migration that truly moves threads should say whether their mailboxes are to follow, and clear `tell_since` if not.

The development stack watches the sources: **the migration is applied to your development database the moment the file is saved and listed**. Get it right in a stack of its own first (below, `saras-try`), or with `npm test`, which starts from nothing each time. A table that is the server's own and belongs in no seed (the ledger, `scheduled_tasks`) is left out of `software/storage/data/empty`; any other is added there, by `emb run storage:demo.rebuild`.

To read the schema as it stands, with its tables, constraints and diagrams: `emb run storage:db.spy`, then open `software/storage/schema/spy/index.html`. See [`software/storage`](software/storage/README.md).

Several servers on one database: `ROLES` says what a process takes on (`migrate`, `web`, `clock`; all three by default), and `test/integration/several-servers.test.ts` starts two on one database.

## Tests

| Level | Holds | Where | Runs with |
| --- | --- | --- | --- |
| unit | The computations, as pure functions; and the checks that read the sources (sizes, shared types, design system, translations, configuration) | `software/saras/test/unit/` | `emb run test` |
| integration | What the operations suite does not see, over HTTP, in an application each test starts itself, against a real local IMAP server, a real local SMTP server and a stand-in for OpenRouter that records what it is sent: what a mailbox or the LLM was handed, several servers, the same moment, the clock, the log, a server set up another way, and what several operations make together | `software/saras/test/integration/` | `emb run test`; `emb run test:postgres` on a PostgreSQL server |
| operations | An operation as its clauses say it, black box: every precondition violated alone, every postcondition observed | `tests/operations/specification/<area>/operations/` | `emb run test:operations`, on the stack under the suites; `emb run test:operations:local`, on [a stack of processes](world/local/) |
| repository | Links, import boundaries | `tests/harness/` | `emb run lint` |
| chart | What the Helm chart renders and refuses, and that it knows every variable of `env/base.env` | `world/chart/` | `emb run lint`, `emb run test` |

Green means `emb run lint` clean and `emb run test` passing; and, for what touches the stack, the suites that need it. GitHub Actions runs it without any secret (`.github/workflows/test.yml`): on a pull request, lint, the tests and the operations on [a stack of processes](world/local/); on `main` and on a version tag, the operations again on the stack of containers, which builds the image that ships, and the demo on a development stack. A pull request gets those two too when it changes what makes the containers (a Dockerfile, a compose file, an Embfile, an env file, the workflow); a branch gets it when asked from the Actions page, for a seed dbagent might install differently, say. Once all of it is green on `main` or on a version tag, the demo included, a last job publishes the image with `emb run publish`: the only one that reads a secret, the Docker Hub login ([decision 0006](doc/decisions/0006-the-image-is-published-on-docker-hub.md)).

### A mail host, held to what a fetch assumes of it

No stack talks to Google or Microsoft: that their lists filter and order as documented, that a batch is counted as its calls, and that a mark four hours wide sees everything that enters a folder, are assumptions ([decision 0061](doc/decisions/0061-a-folder-is-read-two-ways.md)). Until they were held for a host, its folders are read again from their top every hour (`proven: false` in its reader, `software/saras/src/tooling/mail/<host>/reader.ts`). To hold them, on the QA stack, with a real mailbox of that host, and `LOG_LEVEL=info`:

1. **Connected thirty days back**, a mailbox that holds more than a hundred emails of those days: the fifty most recent are shown at once, the rest within minutes, fifty a minute, and the count of the mailbox ends at what the host shows.
2. **An arrival**: an email sent to it is brought by the next fetch, once.
3. **A member writes first** from a mail client, and is answered: the answer arrives, and what the member wrote joins its thread at that fetch. A log line `what was sent could not be asked for by what it answers` says that the host did not answer the question, and that the folder was read from its top instead.
4. **An email moved late into the watched folder**, received days ago: it is brought within the hour, and at once when who manages the mailbox presses *Fetch everything again* on its page: a member who presses Fetch reads no more than the clock ([decision 0065](doc/decisions/0065-a-member-who-asks-reads-no-more-than-the-clock.md)).
5. **An email marked unread again**, in a mailbox that fetches only what is unread: brought by the next fetch.
6. **A burst**: more than fifty emails at once, by a rule or a move. They come oldest first, fifty a minute, none twice.

Then read the log for a week: every `folder read again from its top` says how many emails the mark had not brought (`found`), by kind of mailbox and nothing of a mail. Zero, but for what steps 4 and 5 put there, is what proves the host; so does no `mailbox fetched` with the problem `sync.hostAsksToWait`. Then its reader says `proven: true`, and the record says which host was held.

## Environment

| File | Holds | Read by |
| --- | --- | --- |
| `.env.commons` | The stack's vocabulary: compose files, published ports. Committed | `emb`, for every task |
| `.env` | Secrets, and one laptop's overrides. Not committed | `emb`; no compose file lists it |
| `software/saras/env/base.env` | Every variable the server reads, described, with its default. A test holds it to the code | The stack, and you |
| `software/saras/env/devel.env` | What the development stack changes: a mocked world, development values only | The development stack |
| `software/saras/env/qa.env` | What the QA stack changes: what it takes from `.env`, as `${NAME:-default}` | The QA stack |
| `software/saras/env/test.env` | What only the suites change; it pins everything `qa.env` takes from `.env` | The stack under the suites |

A new variable is read in `software/saras/src/tooling/config.ts` and described in `base.env`; `test/unit/configuration.test.ts` fails otherwise.

## How it works

```
mailbox ──► fetch the watched folder (IMAP / Gmail API / Graph)
              │
              ├─ it answers an email kept ──► it joins that thread, which stands where it stood
              │
              └─ it does not ──► a thread of its own, "to sort"
                                        │
              you move the thread: in our camp, in their camp, solved, archived (nothing else moves it)
                                        │
                     you write in the reply area, as much as you like
                                        │
              optionally, the LLM (ZDR): check typos / improve style / apply a prompt
                                        │
                       you review, edit, explain (optional)
                                        │
              sent in your name (SMTP / Gmail API / Graph), or kept in saras as a draft to finish
                                        │
              what the mailbox sent joins the thread: at once from saras, at a fetch from its Sent folder
```

Every operation is one file under `software/saras/src/domain/<area>/`, named after it, and specified in [`tests/operations`](tests/operations/), which says its clauses: the file says what it is and what a reader would not guess of how it does it. The paths below are in `software/saras/`.

**Sorting** is a member's: a fetch puts an email in the thread it answers, or in one of its own, to sort (`src/domain/emails/computations/threads.ts`, `src/domain/emails/state/emails.ts`), and a thread moves when a member moves it (`src/domain/sorting/`), to any step of the workflow (`shared/workflow.ts`). No LLM sorts ([decision 0011](doc/decisions/0011-the-ai-does-not-sort.md)), no rule does ([decision 0043](doc/decisions/0043-nothing-sorts-an-email-but-a-member.md)), and a reply moves nothing ([decision 0041](doc/decisions/0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md)): nothing waits to be sorted and sorting cannot fail a fetch. Which prompt suits an email follows from its attributes and from what each prompt says it suits (`src/domain/prompts/computations/prompt-affinity.ts`).

**A reply** is sent as HTML with a plain-text alternative, both quoting the original. Only the elements an email needs are allowed (`src/tooling/html.ts`): whatever the LLM returns, and whatever is stored or sent, is rebuilt from that list on the server, and the interface sanitises again before displaying anything. A draft is filed in the mailbox's Drafts folder: over IMAP the folder flagged `\Drafts`, or named Drafts or Brouillons.

## Translations

Every word of the interface comes from a translation file; none is written in the code (`test/unit/i18n.test.ts` enforces it, and that every language has exactly the keys of the source language).

- **Files:** `software/saras/public/i18n/<language>/<section>.json`, one file per section of the interface, plus `index.json`, which lists the languages and names the default. The first part of a key is its section: `mailboxes.connect` is `connect` in `mailboxes.json`. English is the source language; French is provided.
- **Format:** Tolgee's native JSON — keys nested on dots, values in ICU MessageFormat: `{name}` parameters, `{count, plural, one {…} other {…}}`, `{kind, select, …}`, and `<tag>…</tag>` for a part the interface renders as a link or in bold.
- **In the code:** `t('key', params)` returns a string, `tRich('key', params, { link: … })` nodes (`web/i18n.ts`). The formatter (`web/i18n/format.ts`) is a small dependency-free implementation of that ICU subset.
- **The product's name:** a message never writes it. It says `{product}`, which every message is given without a call giving it (`knowing`, in `web/i18n.ts`): the name of the installation's brand, so that an installation under another name says its own. The same test holds it.
- **Language shown:** the user's choice, else the first browser language available, else the default. A missing translation falls back to the default language.
- **Adding a language:** the folder `public/i18n/<tag>/` with the same files, one line in `index.json`, then `npm run build`.
- **With Tolgee:** `.tolgeerc.json` maps the files for the [Tolgee CLI](https://docs.tolgee.io/tolgee-cli): with a project id and `TOLGEE_API_KEY`, `npx @tolgee/cli push` and `pull`, each section being a namespace.

The server never sends sentences of its own to the interface: errors and mailbox problems travel as a code with parameters (`src/tooling/messages.ts`, with their English text), which the interface translates under the `server.` keys. It remembers each member's language for what it writes on their behalf: the reason the LLM gives for a verdict, the line introducing the quoted original, the default prompt of a new organisation. The prompts sent to the LLM are in English, and a reply is always drafted in the language of the email received.

## Where it is written

| To know | Read |
| --- | --- |
| What saras is for, feature by feature | [`doc/1-user-stories.md`](doc/1-user-stories.md) |
| What it does, as state and operations | [`tests/operations`](tests/operations/), whose explorer reads it best (`emb run explorer`) |
| Where the code deviates, what the product's owner decided | [`doc/2-deviations.md`](doc/2-deviations.md) |
| Who may rely on whom; the stacks; the test levels | [`doc/3-architecture.md`](doc/3-architecture.md) |
| The design system, the screens, the brands | [`doc/4-design.md`](doc/4-design.md) |
| How a designer works on them, with Node.js alone | [`DESIGN.md`](DESIGN.md) |
| Why a thing is the way it is, and what would reverse it | [`doc/decisions/`](doc/decisions/) |
| What a component answers for, and how to test it | Its `README.md` |

A fact lives in one place. When the code and a document disagree, one of them changes in the same change; `emb run lint` checks that every link still leads somewhere.
