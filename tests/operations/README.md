# operations

The **black-box specification** of saras's operations. One file per operation, named after it, holding its clauses in sentences. A sentence is checked when it has a formaldef: an expression that is true or false of what was observed.

One responsibility: *say what an operation is and what the rules demand of it, knowing nothing about what performs it.*

It is an executable specification, not an asset of the tests: the server reads it too. The `entry` and the `input` of an operation are where the route that serves it is mounted and the type of what it is given, which the server checks before the operation sees it and refuses `400` when it does not fit ([decision 0021](../../doc/decisions/0021-an-input-is-refused-when-it-is-not-of-its-type.md)). Its types are therefore tight: a text says how long it may be and whether it may be blank, a list whether it may be empty; `.` is for what is truly anything.

What reads these files and runs them is [opspicy](https://github.com/enspirit/opspicy), a project of its own, taken as an image ([decision 0020](../../doc/decisions/0020-opspicy-is-a-project-of-its-own.md)). Its [`doc/suite.md`](https://github.com/enspirit/opspicy/blob/main/doc/suite.md) is the reference of the notation: the metamodel (every citizen has a name, a description, and for some a formaldef), an operation's file, a formaldef, the state and the world, what an area says; its [README](https://github.com/enspirit/opspicy#how-a-case-runs) says how a case runs. It replaced a webspicy suite: [decision 0017](../../doc/decisions/0017-the-operations-are-specified-by-predicates.md) says why. The forms its files are written in are those of [decision 0019](../../doc/decisions/0019-everything-a-specification-says-is-a-citizen.md).

## Public interface

A component with no API of its own. Its tasks, and what it holds.

| | |
| --- | --- |
| `emb run test:operations` | The suite, on the stack this is run in: the development stack (`emb up`), whose database is disposable, or the one under the suites (`docker-compose.test.yml`). The QA stack refuses it. `FAST=yes` runs it as a black box: nothing is read in the database, and a clause marked `(+)` is told and not checked. `O`, `METHOD`, `CASE` and `ROBUST` narrow it, `FAILFAST=yes` stops it at the first failure, and `LOG_LEVEL=DEBUG` shows what each case sent and was answered. Every run also writes `.report/last.json` and `.report/explorer.html`, the explorer of the run: [what a run may be asked](https://github.com/enspirit/opspicy#the-command). |
| `emb run test:operations:local` | The same suite without Docker, on a stack of processes started for the run: a task of [`world/local`](../../world/local/), which says what it needs. |
| `emb run operations:lint` | Reads every file and says what cannot be read, and type-checks what of the suite is code. Needs no stack. Part of `emb run lint`. |
| `emb run report:prepare` | Creates `.report/`, where the runner writes `last.json` (through `docker-compose.test.yml`). Run it once before `emb up`: Docker would otherwise create the folder as root. Ignored by git. |
| `emb run explorer` | Writes `.report/explorer.html`: the wiki of this suite and its last run, one standalone file, opened offline. Needs no stack. |
| `emb run explorer:serve` | Serves the same wiki read-only on `http://127.0.0.1:7280` (`EXPLORER_PORT` in [`.env.commons`](../../.env.commons)), on the host, with no stack. The development stack serves it too, from its `operations` container: run one or the other, not both. |

To read the suite and comment it, no stack is needed. On the development stack (`emb up`), the `operations` service serves the explorer on <http://127.0.0.1:7280>, from the specification of the checkout as it is: a change is read at once. Its notes are saved beside the specification, as `review.md`.

The development stack is a mocked world, whose database is disposable: the suite runs there as a first-class part of it.

```sh
emb up                       # the development stack, and the explorer on :7280
emb run test:operations      # the complete run, which CI does on its own stack
FAST=yes emb run test:operations   # what must hold, through the front door alone
O=boards ROBUST=no FAILFAST=yes emb run test:operations             # the examples of a module, up to the first that fails
O=CreateBoard CASE=blank LOG_LEVEL=DEBUG emb run test:operations    # one case, with what went over the wire
```

The explorer's page runs the suite too: its API is offered from the `operations` container of the development stack, which opspicy 0.7.1 allows with `--allow-api-on-any-host`, the operator's word that the stack's database may be emptied.

The fast run is the one a change inside the server must leave as it is: it knows the routes and nothing of the schema. What the complete run adds is what only the database shows, clause by clause: each is marked `(+)`.

On a stack that is not the development one, the suite is run under the suites (`COMPOSE_PROJECT_NAME=saras-try COMPOSE_FILE=docker-compose.base.yml:docker-compose.test.yml emb up`, then `emb run test:operations`, then `docker compose -p saras-try down -v`).

| | |
| --- | --- |
| [`specification/`](specification/)…`/<module>/operations/<Operation>.yml` | The specifications of what changes the state, by module: [`boards/operations/CreateBoard.yml`](specification/boards/operations/CreateBoard.yml) specifies what `src/domain/boards/create-board.ts` performs. |
| `specification/<module>/observations/<Observation>.yml` | The specifications of what only reads it, beside the operations on the same subject: [`boards/observations/ListBoards.yml`](specification/boards/observations/ListBoards.yml). Filed there, a route is checked to change nothing. |
| [`specification/system.yml`](specification/system.yml) | What saras is, how it goes, and what no specification says yet: the Overview of the explorer. What it does on its own clock is specified as operations of the software ([`agents.yml`](specification/agents.yml)). Each file at the root says what its section is about as its `description`. |
| [`specification/system.yml`](specification/system.yml) lists the **modules**, in the order they are read: each a subject of saras, with its description, after those it depends on, `utils` (the functions over lists every module reads) first. A module that is not listed is not read, and the server reads the types in the same order, from the same list ([decision 0029](../../doc/decisions/0029-the-modules-are-listed-by-what-they-depend-on.md)). |
| [`specification/agents.yml`](specification/agents.yml) | Who performs the operations: the Visitor, the Member, the Administrator; and, in its description, the agents that act without calling the front door. An Administrator is a Member, and a Member may ask what a Visitor does. |
| [`specification/backgrounds.yml`](specification/backgrounds.yml) | [The Backgrounds](#the-backgrounds) a case starts from, each with what it holds. |
| `specification/<module>/state.yml` | The state variables the module keeps, each with what observes it, the route that tells it to who looks and the table that shows it behind, and a collection with what one of it is known by (`board(id)`). A formaldef names one as narrowly as it reads it: [state variables](https://github.com/enspirit/opspicy/blob/main/doc/suite.md#state-variables). Each is held by one module, which reads it by its name; another module reads it through a predicate or a function of that module (`emailsTold`, `repliedAs(id, mode)`), but where it compares the state before and after. What saras keeps, in prose, is the description of [`system.yml`](specification/system.yml). |
| [`specification/world.yml`](specification/world.yml) | What the runner knows of the world: the actors, each the agent they are and what they sign in with, and the tokens the seed's hook planted. A person is signed in by the session the seed holds for them, with no call ([decision 0026](../../doc/decisions/0026-who-calls-in-a-case-is-signed-in-by-a-session-of-the-seed.md)); the two who are also on another browser sign in there with their password. |
| `specification/<module>/predicates.yml`, `functions.yml`, `conditions.yml`, `types.elo` | What a module says: the predicates, true or false of the state (`seesBoard(id)`), and the functions, which read something of it (`board(id)`), each with its description and its formaldef; the conditions, which are the sentences several operations say in the same words, with their formaldef; and the data saras exchanges, in types that the suite and the server read alike, each described in a comment above it; their names are one namespace across the modules. A constraint labelled with a code of the server (`String(n | 'boards.nameRequired': !isBlank(n))`) is refused with that code. [`utils/`](specification/utils/) holds the functions over lists every module reads. The conditions on who is signed in and who is an administrator are [`access/`](specification/access/)'s, the types of a refusal and of an answer that tells nothing too, and the members and what one is told of themselves. [`emails/`](specification/emails/) holds the state that sorting and replying change, and the three conditions both say; each says its own in its own module. |
| [`config.ts`](config.ts) | How the suite meets saras: its front door, how somebody signs in, how a Background is set (the mailbox of the stack put back as it starts, then the seed installed), what a refusal looks like. |
| [`backgrounds/`](backgrounds/) | How the state of a seed is arrived at, through the API. |

### The Backgrounds

A seed of [`software/storage`](../../software/storage/), by its name. [`specification/backgrounds.yml`](specification/backgrounds.yml) names each and says what it holds: `test/base`, which is arrived at through the API by [`backgrounds/base.ts`](backgrounds/base.ts), then flushed (`emb run storage:test.rebuild`); `test/unfetched` and `test/unconnected`, which inherit it; `test/senders`, which inherits `test/unfetched` with lines of the senders in both organisations: what the senders and a first fetch under them are specified on; `test/expired`, which inherits it with two sessions and an old email planted; `test/writes-at-fetch` and `test/refused-at-fetch`, which inherit `test/base`, where three threads are to reply, with an organisation that writes its proposals at fetch, with a key of the stand-in of the LLM; `test/password-changed`, which inherits `test/base` with credentials the mailbox's servers refuse since, and `test/held-by-the-younger`, `test/held-out-of-reach` and `test/held-under-another-user`, where the other organisation holds the mailbox, with credentials that work, that cannot be tried, or that are another user's: the four a contested mailbox is specified on; `test/operated`, which inherits `test/base` and marks Otto, Bureau Sud's only member, as an operator of the installation in the database: what the administration page is specified on; `test/in-several`, which inherits `test/base` with two people who are members of both organisations and a third who has an account in one and is invited to the other, and `test/last-in-the-other`, where one of them last acted in the organisation they joined: what a person in several organisations is specified on; `test/second-factor`, which inherits `test/base` with a second factor for one member, his recovery codes, and three sign-ins that wait for a second factor, one of which ran out: what the second factor is specified on, the stack requiring none; `test/signing-in-at-a-host`, which inherits `test/base` with two sessions that remember a sign-in begun at a mail host; `test/renewing-at-a-host`, which inherits `test/base` with a mailbox at Google, whose access ran out, and a sign-in begun to renew it; `test/new-email-draft` and `test/new-email-leaving`, which inherit `test/base` with a new email a member is writing, or sent and not left yet: what composing is specified on; `test/files-to-send`, which inherits `test/new-email-draft` with a file that waits for that new email and one for the reply kept as a draft: what the files of a reply and of a new email are specified on, a file waiting too with what is leaving in `test/reply-leaving` and `test/new-email-leaving`; and `empty`. A case that names another is not read.

Everything a case makes is numbered from 5001, in every table.

## Depends on

| | |
| --- | --- |
| [opspicy](https://github.com/enspirit/opspicy) | What reads the suite and runs it, as the image `OPSPICY_IMAGE` of [`.env.commons`](../../.env.commons) names: the image of the suite is built on it, and the tasks that need no stack run it on the checkout. |
| docker | For every task here, those that need no stack too. |
| saras, running | Reached through its front door, and no other way to act on it. |
| [`software/storage`](../../software/storage/) | dbagent, over HTTP, beside the front door: it installs the seed of a case. |
| PostgreSQL | The stack's database, read for what the `state.yml` of each module says it shows of the state, and to know that the server has nothing under way. |
| [`world/mailbox`](../../world/mailbox/) | The mailbox the Backgrounds have connected: put back as it starts before each case, where it listens for that (`MAILBOX_API`), which it does in the stack under the suites alone. |

Nothing of saras is in its process: no source, no type.

## Must not

1. **Import anything of `software/saras`.** A suite that shares the product's types cannot say they are wrong. Held by [`tests/harness`](../harness/).
2. **Read through `db` what the API tells.** What the database shows of a state is behind the API, so it moves when the schema does: it is for what no route shows anybody of the Background (that only a hash is kept, that a link was spent, that nothing at all changed for anybody), and it names no column of who belongs to which organisation. A clause that reads one is marked `(+)`, which opspicy holds, and says in a sentence of its own what only the database shows: what a route tells is said by the clause before it, marked `(x)`.
3. **Run where the database is somebody's.** Every case installs a seed, which empties it. [`config.ts`](config.ts) says the database may be emptied only where `OPERATIONS_MAY_EMPTY_THE_DATABASE` is set, which the development stack (`docker-compose.devel.yml`, a mocked world) and the test stack (`docker-compose.test.yml`) set, and the QA stack never does, nor any stack that holds real data.
4. **Be edited to make a mismatch pass.** When the specification and the server disagree, one is wrong, and the suite is how it was found. A behaviour that is the server's and not what the documents say is specified as it is, and told: [what was found so far](../../doc/deviation-candidates.md).
5. **Hold a credential that opens anything real.** The passwords, the tokens and the sessions of `world.yml` open a seed.
6. **Ship**: `publish: false`.

## Harness

It *is* the harness. `emb run operations:lint` reads every specification and type-checks `config.ts` and `backgrounds/`.

To add a specification: the file, in the `operations/` of its module, or in its `observations/` for a route that only reads, with its name, its description and its agent; its types in the module's `types.elo`, each under a comment that describes it; the clauses before the cases, said with the predicates and the functions there are (a new one when the area says the same thing twice, in the long form: its name, its description, its formaldef); one counterexample per precondition. Nothing says what an operation changes: a change that no clause speaks of is not checked, and a clause that must say that the others are as they were says so, as `nothingChanged` does ([decision 0024](../../doc/decisions/0024-what-an-operation-controls-says-that-nothing-else-moved.md)). A clause still says what a reader would not guess of what stays (that the emails a deleted board showed are untouched), and what somebody else is told, which is what has them look on. That what is given is of the type of its `input` is a precondition of every operation, implicit: no clause says it, nor repeats a constraint of the type; the server refuses what does not fit `400` ([decision 0021](../../doc/decisions/0021-an-input-is-refused-when-it-is-not-of-its-type.md)). Every example's input must fit, and so must a counterexample's, unless it says `for: <the type>`: one is written only where what the type refuses matters (a blank name). A new module is also an entry of the `modules` of `system.yml`, after the modules it depends on, and a new Background one of `backgrounds.yml`. Then `emb up` and `O=<Name> LOG_LEVEL=DEBUG emb run test:operations`.

## Status

> **In flight:** nothing.

86 operations and 25 observations are specified, in 814 cases: every operation a person asks for through the API, and every route that reads, but those named below. Of their 1197 clauses, 832 are checked, 191 of them in the database in the complete run only, and 364 are told; a run says which. The clauses that said that nothing else moved went with `controls`, which opspicy 0.4.0 removed: nothing checks it now ([decision 0024](../../doc/decisions/0024-what-an-operation-controls-says-that-nothing-else-moved.md)). A run takes a minute and a half, the fast one under a minute, and says how long any case took that waited a second or more.

What a case reads is derived from the clauses of its operation alone; nothing says what an operation changes. No route of saras tells one item as the route that lists them does (an email read alone is told with its reply and its content), so no state says a route for one item, and the fast run asks for a collection whole where a case reads one of it.

What it leaves to `software/saras/test/integration/`, and why:

- **No key in test/base** ([decision 0003](../../doc/decisions/0003-third-parties-stood-in-inside-the-tests.md), [decision 0023](../../doc/decisions/0023-the-stack-has-a-stand-in-for-the-llm.md)): the stack has a stand-in of the LLM ([`world/llm`](../../world/llm/)), but no organisation of `test/base` holds a key. CheckTypos, ImproveStyle and WriteWithPrompt are therefore specified as far as their refusals go, and a call that reaches the LLM is answered `502 llm.noKey` there. PrepareProposals is run on the Backgrounds that hold one.
- **No second factor is required**, and a code of the moment is an authenticator app's to make, of a secret and the time, which no case can give. So `test/second-factor` plants a member's second factor and the sign-ins that wait for one: GiveSecondFactor is specified by a recovery code accepted and by what is refused, ResetSecondFactor whole. A code of the moment accepted once, the first one, which sets the factor up, and that SignIn opens no session before it are told, and held by [`second-factor.test.ts`](../../software/saras/test/integration/second-factor.test.ts): what opspicy lacks to say them is [O10](../../doc/upstream/opspicy.md#o10--a-value-only-code-can-make-given-to-a-case).
- **The lock-out is told, not checked.** Each case calls from an origin of its own, so no case meets it. Specifying it needs a Background of ten wrong guesses, which a seed cannot hold: the count is in the server's memory.
- **Of a mail host, Microsoft**: Google is the mail host of the stack ([`world/mailhost`](../../world/mailhost/)), where a member is sent, comes back from with a mailbox connected or renewed, and where a mailbox is fetched; no stack may talk to a real one. The stack is set up for no Microsoft, which is how the refusals of an installation set up for no host are shown: its sign-in and its mailboxes, which differ from Google's by the addresses asked and by what its answers are read of, are held by the unit tests alone. What a member sees and does at the host is the host's, and a mailbox at Google holds no mail here: what is read of one and handed to one is held by nothing but the mailbox of the stack, which is reached by its servers.
- **`GET /api/mail/host`**, which asks the DNS.
- **What a file holds**: ReadAttachedFile answers the file itself, which is no data a clause reads, so it is specified by its status and its refusals; the bytes handed over and how a browser is told to take them are held by [`an-email-as-it-was-written.test.ts`](../../software/saras/test/integration/an-email-as-it-was-written.test.ts).

What the notation cannot say yet is in [the status of opspicy](https://github.com/enspirit/opspicy#status).

What a Background would let it say, that none holds yet: a personal mailbox, and a second one in an organisation; a mailbox with no folder chosen; an invitation that expired; an email kept with its HTML, one whose content was erased, one with a proposal; a reply written with a prompt and edited; a reply sent from a mail client, in the Sent folder of the mailbox, which a fetch brings into its thread (held by [`a-thread-stands-where-a-member-puts-it.test.ts`](../../software/saras/test/integration/a-thread-stands-where-a-member-puts-it.test.ts)).

And of the stack:

- **Who is a member of what is read through the front door alone**: of oneself, in what `GET /api/me` tells, and of the others, in what each organisation's members are told. No clause reads `memberships`, nor in which organisation a session acts (2, above). So what holds of a person in several organisations where nobody of the Background can tell is told, and an example on `test/in-several` shows it: that an account stays when a membership ends, that an administrator does not reset the access of a member of another organisation, that a person signs in where they last acted.
- **Who holds a contested mailbox is told, not checked.** Whether the credentials held work is the mail servers' to say, and how a mailbox is reached is sealed: no formaldef decides it of the state. ConnectMailboxByServers says it in one sentence, and a Background for each way it goes shows it.
- **The mailbox of the stack has one state to start from**: the suite has it put back before each case ([`config.ts`](config.ts), [decision 0025](../../doc/decisions/0025-the-mailbox-of-the-stack-is-put-back-before-each-case.md)), to its twenty sample emails, dated from that moment. A Background names a seed of the database, and cannot ask for another mailbox.
- **The suite waits for nothing.** Under the suites the server starts nothing that outlives its answer: an operation that leaves work to be done leaves a state that says so, and the software does it when the suite asks, as an operation of its own ([decision 0027](../../doc/decisions/0027-what-is-left-to-be-done-is-in-the-state.md)). A postcondition is of the state right after the call. The server fetches at once on its own where `SYNC_INTERVAL_MINUTES` is not 0, which this stack does not have: that it does is held by `software/saras/test/integration/a-mailbox-to-fetch.test.ts`.
