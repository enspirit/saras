# saras

The server and the interface it serves: the **Backend** and the **Frontend** among [the agents of saras](../../tests/operations/specification/agents.yml). It is responsible for one thing: performing every operation of saras on behalf of a person, or on its own when a timer obliges it, and keeping the state those operations change.

## Public interface

Nothing else is public.

- **The operations, over HTTP**, under `/api`: one route per operation or observation, requests and answers in JSON. Each is specified, with its clauses, in [`tests/operations`](../../tests/operations/), by area: access, settings, mailboxes, sorting, replying, composing, prompts, attributes, boards. A route is open to visitors, to members (the default), to administrators of their organisation, or to the operators of the installation only (`GET /api/administration`, its figures: [decision 0036](../../doc/decisions/0036-an-operator-sees-the-figures-of-the-installation.md)); a write that is not JSON is answered `415`.
- **What an operation takes** is the type of its input in [`tests/operations/specification`](../../tests/operations/specification/): the parameters of its path, with its body, or its query for a `GET`. What is not of that type is refused `400`, with the code its constraint names or `request.invalid` and where ([decision 0021](../../doc/decisions/0021-an-input-is-refused-when-it-is-not-of-its-type.md)). The areas move to it one by one: boards and the administration so far; a route that names no operation of the specification checks nothing yet.
- **A refusal** is a status and a message code the interface translates: invalid `400`, unauthenticated `401`, forbidden `403` (an administrator's or an operator's role lacking), not found `404`, conflict `409`, gone `410`, too many attempts `429`, a mail host or the LLM failing `502`.
- **The interface**: `/` and `/styleguide.html`, with the files they load. `/brand/*` is the brand folder when there is one, file by file, over the default brand.
- **Its configuration**: the environment variables of [`env/base.env`](env/base.env), each described there with its default, and nothing else. `APP_SECRET` is the only one it refuses to start without.
- **The brand folder** named by `BRAND_DIR`: `theme.css`, `brand.json`, a logo, a favicon. [`brands/example/`](brands/example/) is a complete one.
- **The image** `saras/saras`, built from the root of the repository (this directory and the specification of the operations) and published as [`enspirit/saras`](https://hub.docker.com/r/enspirit/saras): it listens on `PORT` (3000), keeps the embedded database under `/data`, and is healthy when `GET /api/public` answers.
- **Its log**, on the standard output: one JSON object per line, with `time`, `level` (`debug`, `info`, `warn`, `error`) and `msg`, the name of an event (`api.started`, `operation.ended`, `job.started`, `service.ended`, `state.changed`: [decision 0062](../../doc/decisions/0062-the-log-says-what-the-server-does-as-events.md)), then fields. `LOG_LEVEL` says from which level up (`trace` for the starts, `debug` for the ends and the statements); `LOG_EVENTS` keeps only some categories, the first word of an event. Each thing the server does is a pair, started and ended, with its `outcome` and `ms`. A request carries its id as `req`, the `x-request-id` it came with or one the server gives it, said back in the answer; an operation its `run`; a job its `job` and `every`; an operation its `trigger` (`request`, `job`, `server`); a fetch its `mailbox`. A folder is never named: it reads as a keyed pseudonym, `f-` and eight digits, the same while the secret is kept. The consequences of an operation (its calls to a mail host or the LLM, the exchanges with a host, the statements on the database) are at `trace`, and name tables and columns, never values. A trace (`trace`), span and parent (`parent`) let a tracer draw the call tree: `OTLP_ENDPOINT` sends the spans to one (Jaeger, in the development stack), see [decision 0062](../../doc/decisions/0062-the-log-says-what-the-server-does-as-events.md).
- **What it does on its own**: ExpireSessions and ErasePastRetention hourly; FetchEveryMailbox each `SYNC_INTERVAL_MINUTES`; FetchWhatIsLeft at each look of the clock, of the mailboxes of which emails are left to come and whose host may be asked ([decision 0061](../../doc/decisions/0061-a-folder-is-read-two-ways.md)); DeliverDueReplies, which hands to its mailbox every reply sent whose time is up (`SEND_DELAY_SECONDS` after it was sent, ten unless said otherwise: [decision 0060](../../doc/decisions/0060-a-reply-sent-waits-ten-seconds-and-can-be-taken-back.md)), at each look of the clock and, on the server that took the reply, when that time is up; and FetchMailbox, at once, of a mailbox that is left to be fetched: one whose watched folder was just chosen, or to which access was just given again. With `SYNC_INTERVAL_MINUTES=0` it fetches nothing on its own: a mailbox stays to be fetched until a member asks, or the software with its token.
- **The software's own calls**, under `/api/software`: one per job of the clock (`tooling/tasks.ts`), expiring sessions, erasing what is past retention, fetching every watched mailbox, fetching what is left to come of those of which something is, delivering the replies that are due; fetching one mailbox, `POST /api/software/mailboxes/:id/fetch`, which is what the server does of a mailbox left to be fetched; and delivering one reply that is leaving, `POST /api/software/emails/:id/reply`, whatever the time. Each runs at once, when the software asks with `SOFTWARE_TOKEN` as its bearer token (decision 0022). Unset, `SOFTWARE_TOKEN` answers no such route at all; a token shorter than 32 characters is refused at start.
- **Its roles**, `ROLES`: `migrate` (bringing the database to what this version expects, at start), `web` (the two first items above) and `clock` (the one just above, which runs the jobs of `tooling/tasks.ts`). A process takes all three unless told otherwise, and is then a whole installation. Several may run on one PostgreSQL server, with all three or sharing them out; `migrate` alone ends once the database is migrated, with status 0.

**The state it controls** is every variable [the state of the specification](../../tests/operations/specification/) gives to the Backend, kept in PostgreSQL. It changes the schema itself, one migration after the other, when it starts (`src/tooling/db/migrations/`): see [the decision](../../doc/decisions/0010-the-server-migrates-its-database-and-several-may-share-it.md).

## Depends on

Of ours, the specification of the operations, [`tests/operations/specification`](../../tests/operations/specification/): its types are what the server checks its inputs against, read when it starts through the link `specification/` (a copy in the image). Third parties, each reached through one place:

| | Reached through | What is expected of it |
| --- | --- | --- |
| PostgreSQL: a server (`DATABASE_URL`), or the embedded one ([PGlite](https://pglite.dev)) | `src/tooling/db.ts`, `db/` | Keeps the state. Both speak the same SQL: one schema, one set of queries. |
| A mail provider: IMAP / SMTP, Gmail, Microsoft Graph | `src/tooling/mail/`, one provider per kind behind one interface | Controls the mailbox: lists folders, gives the messages of one, sends. An IMAP or SMTP server accepts a connection within 15 seconds and greets within 15 more, or is told to the member as not answering. In the stack, [`world/mailbox`](../../world/mailbox/) for IMAP / SMTP. |
| An identity provider: Google, Microsoft | `src/tooling/mail/oauth.ts`; where each is reached, `src/tooling/mail/hosts.ts` | Grants lasting access to a mailbox by sign-in. In the stack, [`world/mailhost`](../../world/mailhost/) for Google: the server is told of a stand-in (`MAIL_HOSTS_STAND_IN_URL`) and takes one on its own machine only ([decision 0040](../../doc/decisions/0040-the-stack-has-a-mail-host-of-its-own.md)). |
| The LLM, through OpenRouter | `src/tooling/llm/openrouter.ts`, the only place where email content leaves the application | Honours `zdr` and `data_collection: deny`, or refuses the request. This is contractual: it cannot be verified from here. |
| The DNS | `src/tooling/mail/lookup.ts` | Says who hosts the mail of a domain. |
| An outgoing mail server of its own, optional (`SMTP_URL`) | `src/tooling/postman.ts` | Delivers the link of a lost password. In the stack, [`world/fakesmtp`](../../world/fakesmtp/). |

## Must not

Each is held by the test named, or by a scanner of [`tests/harness`](../../tests/harness/).

1. **Send the LLM a request without the zero-retention clause**, whatever the configuration (`test/unit/privacy.test.ts`).
2. **Send the LLM a received email when only the member's text is asked about**, or, on its own, an email of a thread no member put in our camp (`test/unit/privacy.test.ts`, `test/integration/proposals-at-fetch.test.ts`).
3. **Let anything of an organisation be reached from another** ([the operations suite](../../tests/operations/README.md), where `outsider`, the administrator of another organisation, asks for each thing of this one: its emails, mailboxes, members, invitations, prompts, boards and attributes), the figures of the operators excepted: names and counts, never an address ([decision 0036](../../doc/decisions/0036-an-operator-sees-the-figures-of-the-installation.md)).
4. **Keep a credential unsealed, or a password other than as a hash** (`test/unit/sealing-secrets.test.ts`).
5. **Trust incoming content**: what a reply may contain is rebuilt from a list, and so is a received email shown as it was written, in a document that may run nothing, reach no host and be framed by our pages only; a file attached is shown only when a browser runs nothing of it; a page loads only its own files (`test/unit/received-html.test.ts`, `test/integration/an-email-as-it-was-written.test.ts`, `test/unit/rich-text-replies.test.ts`, `test/integration/page-security.test.ts`).
6. **Declare a domain object twice**: `shared/` declares them once for the server and the browser, and imports nothing (`test/unit/shared-types.test.ts`).
7. **Know HTTP in the domain, or the server in the browser**: an operation refuses with a kind, and `src/tooling/http/refusals.ts` alone turns it into a status; `web/` reaches the server through `/api` and shares only `shared/` with it (`tests/harness`, the boundaries).
8. **Grow a file past 200 lines or a function past 20** (`test/unit/size.test.ts`).
9. **Write a colour, a font or a sentence where it does not belong**: the design system's layering and the translations' completeness (`test/unit/design-system.test.ts`, `test/unit/i18n.test.ts`).
10. **Do twice, with several servers on one database, what one server does once**: apply a migration, run a task of its clock, fetch a mailbox while it is being fetched, hand a reply over (`test/integration/migrations.test.ts`, `the-clock.test.ts`, `several-servers.test.ts`). What a server keeps in its memory alone is the count of wrong guesses. Nor may what two members do at the same moment leave what neither could alone: an organisation without an administrator, an address or a pre-configured attribute kept twice, a member's sorting undone by a rule applied again; who comes second is refused, 409, never failed (`test/integration/at-the-same-moment.test.ts`, which decides on a PostgreSQL server only).
11. **Call an operation, leave one of the specification without its object, or keep an operation, an observation, a state or a computation outside the area of its module**: an operation or an observation is run by the runner, which starts its transaction unless it says it takes its own; the state opens none; and the areas of `src/domain/` are the modules of the specification ([decision 0038](../../doc/decisions/0038-the-domain-is-cut-as-the-specification-is.md); `test/unit/operations.test.ts`, `test/integration/running-an-operation.test.ts`).
12. **Write or run a statement outside the state of a module, `src/domain/<module>/state/`**, but for the drivers, the migrations and the clock's own ledger (`test/unit/statements.test.ts`).
13. **Log a password, a key, a cookie, who signs in at a mail server, an address, a folder, or anything of a mail or of a request's body**, at any level; or say anything other than through its log (`test/unit/logging.test.ts`, `test/integration/what-the-log-says.test.ts`).
12. **Edit a migration that was released, or write one the version before cannot live with**: the first is not applied again, and the second breaks the servers still running during an upgrade. Held by nothing but the one who writes it.
13. **Show on the administration page the address of a member who is not an administrator, of a mailbox, a folder, or anything of a mail**, or let anyone become an operator through the interface (`test/integration/administration.test.ts`).

## Harness

```sh
emb run saras:lint               # both TypeScript projects, server and browser
emb run saras:test               # unit + integration, on a checkout
emb run saras:test:unit          # the computations and the checks on the sources: no server started
emb run saras:test:integration   # the operations over HTTP
emb run test:postgres            # the integration tests on the stack's PostgreSQL server; needs `emb up`
emb run test:operations          # its operations as their clauses say them, from outside; on the stack under the suites
```

Each task calls the npm script of the same name, so `npm test` in this directory is the same run.

- **`test/unit/`**: a table of cases per pure function of the `computations/` of each area of `src/domain/` and of the tooling, without a mock; and the checks that read the sources (sizes, shared types, design system, translations).
- **`test/integration/`**: one file per subject, in the words of the user stories, for what the operations suite does not see ([the levels](../../doc/3-architecture.md#tests)): what one operation answers and refuses is said there, once. Each starts the application wired as `src/main.ts` wires it, on a database of its own, with a real local IMAP server, a real local SMTP server and a stand-in for OpenRouter that records what it is sent (`test/support/`). No secret and no outside service.
- The database is the embedded one, in memory. A file starts it from a snapshot rather than from nothing, which costs it a third of a second instead of a second and a half: as the migrations leave it, or, for the tests of what applies them, with nothing applied yet (`testDatabase('new')`). A snapshot is a file of the system's temporary directory, named after what it is made of (the version of the embedded PostgreSQL, and the migrations), written by the first test file that finds none (`test/support/snapshot.ts`); the migrated one is held to be what the migrations leave by `test/integration/the-database-of-a-test.test.ts`. With `TEST_DATABASE_URL`, a PostgreSQL server, where each file works in a schema of its own.
- The servers the tests start send what they write at once (`test/support/listen.ts`): the IMAP server answers a command in several small writes, and each waited forty milliseconds for the one before to be acknowledged, some three hundred per conversation with a mailbox.
- What a migration makes of the rows it finds is tested while a deployment has yet to apply it, and no longer after: `test/integration/migrations.test.ts` holds what applies them.

Green means: `lint` clean, and every test passing on both databases.

## Status

> **In flight:** what an operation is given is checked against its type ([decision 0021](../../doc/decisions/0021-an-input-is-refused-when-it-is-not-of-its-type.md)): boards are. Where a checked input does not yet secure the code downstream is listed there, [where the code falls short of it](../../doc/decisions/0021-an-input-is-refused-when-it-is-not-of-its-type.md#where-the-code-falls-short-of-it).

- Every operation specified exists. Where the code does not do what the documents say is listed in [the deviations](../../doc/2-deviations.md).
- The operations are specified from outside in [`tests/operations`](../../tests/operations/), which says what it leaves to the tests of `test/integration/`, inside this component: what needs the LLM, a second factor, the lock-out, and what the server does on its own.
- The image is published on Docker Hub by CI, from `main` and from version tags ([decision 0006](../../doc/decisions/0006-the-image-is-published-on-docker-hub.md)); the repository describes no deployment ([decision 0004](../../doc/decisions/0004-saras-ships-as-an-image.md)), and holds a Helm chart for operators, [`world/chart`](../../world/chart/).
- The pure functions live in the `computations/` of each area of `src/domain/` and in `shared/`, inside this component, not in a library of their own.

## Inside

- `shared/`: the domain objects as members see them (mailbox, email, proposal, reply, prompt, member, organisation), declared once for the server and the browser.
- `src/domain/`: what saras does, cut as the specification is: one area per module (`access/`, `mailboxes/`, `attributes/`, `emails/`, `boards/`, `prompts/`, `sorting/`, `rules/`, `replying/`, `composing/`, `settings/`, `administration/`). Each operation has its file in the area of its module, named after it (`replying/send-reply.ts`…), and so has each observation, what only reads (`boards/list-boards.ts`, `emails/read-email.ts`…); what several of an area have in common is a file of that area (`boards/board-seen-by.ts`, `access/change-role.ts`); the `state/` of an area reads and writes what its module keeps, where the specification declares it (`emails/state/` keeps the emails, their proposals and their replies; `access/state/` the organisations, their members, sessions and invitations), and is where every statement is: an operation asks it by name and writes no SQL, and a module that declares no state (`sorting/`, `replying/`, `settings/`) asks the state of the one that keeps what it changes. The `computations/` of an area holds its pure decisions: they read no state, reach nothing and wait for nothing (`emails/computations/search.ts`, `replying/computations/reply.ts`…). What is no module is shared by all: `model/`, the rows as they are kept, and `given.ts`, what a client gave, reduced; `refusal.ts`, a refusal and its kind, which `tooling/http/refusals.ts` turns into a status; `operation.ts`, what an operation is and what runs it, an observation being one that changes nothing: an object that says its name and who starts the transaction it changes the state in, run by `run(world, operation, …)` and called by nothing else, in a transaction unless it says `within_call`, and then takes its own, with none held while a mailbox or the LLM is asked ([decision 0037](../../doc/decisions/0037-an-operation-says-who-starts-its-transaction.md)); `world.ts`, what an operation acts in (`World`, and what of it each policy reaches) and on behalf of whom (`Actor`: a person, the organisation their session acts in, and their membership of it, where their role is read). [`tests/operations`](../../tests/operations/) specifies each operation and each observation, and is where its clauses are said: no file of the domain heads them.
- `src/domain/sorting/`: what a member gives the thread of an email, of one or of several at once: where it stands (a move to any step of the workflow, `shared/workflow.ts`) and its value for an attribute ([decision 0044](../../doc/decisions/0044-an-attribute-says-something-of-a-thread.md)). Nothing else moves a thread that is kept ([decision 0041](../../doc/decisions/0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md), [decision 0043](../../doc/decisions/0043-nothing-sorts-an-email-but-a-member.md)).
- `src/domain/rules/`: what gives a thread its values without a member ([decision 0071](../../doc/decisions/0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md)). The senders are the one rule there is, a table of lines: a member says what the threads a sender starts are given (`sort-sender.ts`), takes it back (`forget-sender.ts`) and reads the lines (`list-senders.ts`); and has a rule applied now to the threads it speaks of (`apply-rule.ts`, [decision 0077](../../doc/decisions/0077-a-rule-is-applied-now-to-what-it-speaks-of.md)). What a rule is, and what the senders speak of, is `computations/rules.ts`: asked at a fetch or applied now, the same definition. Which line speaks of an address is `computations/senders.ts`, the most precise; what the threads a batch starts are given is `computations/started.ts`, which the fetch asks where it starts them (`emails/state/fetched.ts`), in the statement that does. `src/domain/attributes/` is what an administrator defines.
- `src/domain/mailboxes/fetch-mailbox.ts`: fetch the watched folder, each email in the thread it answers or in one of its own, to sort; then what the mailbox sent in the threads kept, from its Sent folder ([decision 0042](../../doc/decisions/0042-a-sent-reply-is-an-email-of-its-thread.md)), a folder that cannot be read being the problem told and hiding nothing of what arrived; then prepare proposals. Fifty emails at most, and never before the time its host may be asked again.
- `src/domain/mailboxes/read-folder.ts`: how a folder is read, forward from its mark then backward behind it ([decision 0061](../../doc/decisions/0061-a-folder-is-read-two-ways.md)): the mailbox lists identifiers, the database says once which are kept, the mailbox hands over the others in one go. What it decides is in `computations/reading.ts`; what a mailbox is asked, in the `Reader` of its kind (`src/tooling/mail/imap/reader.ts`, `gmail/reader.ts`, `graph/reader.ts`). Over IMAP nothing of an attached file is read at fetch (`imap/structure.ts`).
- `src/tooling/`: how it is done, with no business rule: `http/` (the HTTP API: `server.ts`, one file of routes per area, and `inputs.ts`, the check of what an operation is given), `specification.ts` (what the server reads of the specification: its types, and the entry and input of each operation), `db.ts` and `db/` (the two drivers, the migrations and what applies them), `clock.ts` (the tasks the server runs on its own, due in the database), `mail/` (one provider per kind of mailbox, same interface), `llm/openrouter.ts` (the OpenRouter client, privacy policy enforced), `log.ts` (the one place that writes the log) and `redaction.ts` (what no line may hold), `mail/log/` (what is repeated of a conversation with a mail server), `http/access-log.ts` (what is logged of a request), `crypto.ts`, `config.ts`, `html.ts`, `messages.ts`.
- `web/`: the interface's TypeScript, one page file per subject under `pages/`, and under `api/` what the server is asked: an operation object per operation, which a page runs (`run`, `web/operation.ts`), and a function per reading. The attributes, the prompts and the mailboxes of the organisation are kept between pages (`web/kept.ts`), until an operation that says it changes them is run ([decision 0064](../../doc/decisions/0064-the-browser-runs-operations-and-keeps-the-settings-it-read.md)). A thread is read ahead of the page that shows it (`web/ahead.ts`), and a card opened hands its board over to that page ([decision 0070](../../doc/decisions/0070-a-thread-is-read-before-it-is-opened.md)) (see "Design system"); `public/`: its static files (HTML, CSS, default brand, translations).
- Data: PostgreSQL, a server or the embedded one (`src/tooling/db.ts`).

### Where the state is kept

Each variable of [the state](../../tests/operations/specification/) (the `state.yml` of each module), who controls it and who monitors it, and where the code keeps it. Essential state only: what another agent can observe.

| Variable | Meaning | Controlled by | Monitored by | Concrete copies |
| --- | --- | --- | --- | --- |
| Organisation | A team's private space: its name. | Backend | Members | `organizations.name` |
| Workflow | The words the steps of a thread and its moves are said in: two camps (`camps`), a support desk (`desk`), tasks (`tasks`). The steps are the same under each ([decision 0066](../../doc/decisions/0066-an-organisation-chooses-the-words-of-its-workflow.md)). | Backend | Members | `organizations.workflow`; `Organization.workflow` in `shared/`; the words in `public/i18n/<language>/workflows.json` |
| Writing | When a proposal is written for a thread a member put in our camp: on demand (`none`), or at fetch (`fetch`). | Backend | Members | `organizations.automation`; `Organization.writing` in `shared/` |
| Organisation's AI | Its model and its own key, the same for every member. | Backend | Administrators (key: presence only) | `organizations.model`, `.openrouter_key_enc` |
| Operator | Whether a person operates the installation: sees its figures on the administration page, which carry the addresses of administrators only, and nothing of a mail ([decision 0036](../../doc/decisions/0036-an-operator-sees-the-figures-of-the-installation.md)). Set in the database only, by hand. | Backend | The operator | `users.operator`, `profile.operator` in `shared/member.ts` |
| Member | A person: address, name, password; and their membership of an organisation, with their role in it ([decision 0031](../../doc/decisions/0031-a-session-says-which-organisation-it-acts-in.md)). An administrator acts on the membership, not on the person ([decision 0033](../../doc/decisions/0033-an-administrator-acts-on-a-membership.md)). | Backend | Administrators, the member | `users.*`, `memberships`, which alone says who is a member of what ([decision 0034](../../doc/decisions/0034-a-person-says-no-organisation.md)); `session.me` in the frontend |
| Member's settings | Language, signature. | Backend (language also Frontend) | The member | `users.language`, `.signature` (`.model` and `.openrouter_key_enc` remain from before and are no longer read); `localStorage` (language) |
| Second factor | The secret a member's authenticator app shares with the server, the last code step accepted, and their recovery codes. | Backend | The member (at set-up only) | `users.totp_secret_enc` (sealed), `.totp_last_step`, `.recovery_codes_json` (hashes) |
| Sign-in in progress | That a password was accepted and a second factor is awaited, for ten minutes. | Backend | Frontend | `sign_ins_in_progress`; the `signin` cookie |
| Password reset | A pending right to choose a new password, for an hour. | Backend | Whoever holds the link | `password_resets` (the token as a hash only) |
| Session | That a browser is signed in as a person, in which of their organisations it acts, until when: the person chooses it, and signs in where they last did ([decision 0035](../../doc/decisions/0035-a-browser-acts-in-one-organisation-at-a-time.md)). | Backend | Frontend | `sessions`; `memberships.acted_at`; the `sid` cookie |
| Attempt count | Wrong guesses of a password or an invitation token from one origin, in the last fifteen minutes. | Backend | Visitors (as a refusal) | in memory (`World.attempts`) |
| Invitation | A pending right to join an organisation with a role, until a date. | Backend | Administrators, the invited person | `invitations` (the token as a hash only) |
| Mailbox | A connected address, once on the installation ([decision 0030](../../doc/decisions/0030-a-mailbox-is-connected-once-on-the-installation.md)), which passes to who contests it with a better claim ([decision 0032](../../doc/decisions/0032-a-contested-mailbox-passes-to-who-proves-it.md)): kind, personal or shared, who manages it, its credentials. | Backend | Members who may use it | `accounts.*` (credentials sealed) |
| Watched folder | The one folder of a mailbox that is fetched. | Backend | Members who may use it | `accounts.folder`, `.folder_name` |
| Fetch state | When a mailbox was last fetched and what went wrong; until when its host is not to be asked. | Backend | Members who may use it (the last, nobody) | `accounts.last_sync_at`, `.last_error`, `.fetch_after` |
| Folder marks | What is known of each folder read of a mailbox: up to where everything that entered it is known, what is left behind, when it was last read from its top ([decision 0061](../../doc/decisions/0061-a-folder-is-read-two-ways.md)). Nothing of a mail. | Backend | Nobody | `folder_marks.*` |
| Email | A message as saras keeps it, received or sent from the mailbox in a thread saras holds: who, what, when, its text and its HTML when it has one; the text and the HTML erased past retention. Of a file attached, its name, type and size. The few headers that tell automated mail, which nothing reads now: they are kept for the rules to come ([decision 0043](../../doc/decisions/0043-nothing-sorts-an-email-but-a-member.md)). | Backend | Members who may use its mailbox | `emails.*` (`.sent` says which; `.headers_json`) |
| Thread | The emails of one mailbox that one conversation links, and the step it stands in: to sort, in our camp, in their camp, solved, archived. An email stands where its thread does. It starts to sort, or where a line of the senders says, and tells then that a rule put it there; once kept, only a member moves it. | Backend | Members who may use its mailbox | `threads` (`.key`, `.status`, `.status_rule`); `emails.thread_ref`; the view `emails_standing`; `shared/workflow.ts` |
| Senders | The one rule of the organisation ([decision 0071](../../doc/decisions/0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md)): a line per pattern of an address (an address, a domain, a glob) and mailbox, every mailbox when it names none, with the step the threads it starts are given. | Backend | Members: the lines for every mailbox, and those of the mailboxes they may use | `sender_lines`; `shared/rule.ts` |
| Proposal | A text the AI wrote for an email: by which help, prompt and model; set aside once a member discarded what waited for the email or sent the reply, kept and put forward no more. | Backend | Members | `proposals` |
| Reply in progress | What a member has written or changed in the reply area, its recipients. | Frontend | The member | the editor and fields of the composer; kept as a draft as it is written, a moment after the last change and on leaving the thread (`web/pages/keeping-a-draft.ts`) |
| Reply | What a member wrote in answer to an email: sent from the mailbox, or kept as a draft that waits in saras to be finished and sent, one at most by email, which a member discards ([decision 0045](../../doc/decisions/0045-a-draft-waits-in-saras.md), [decision 0053](../../doc/decisions/0053-a-draft-is-kept-as-it-is-written.md)); to whom, by whom, the proposal it started from, whether it was edited and why. | Backend | Members who may use its mailbox | `replies` (`.mode`, `.proposal_id`) |
| New email | What a member writes that answers no email: from which mailbox, to whom, its subject and text, the step its thread will begin in and the values it will begin with, those of the board it is written on ([decision 0075](../../doc/decisions/0075-a-new-email-is-written-on-the-board-one-looks-at.md)); a draft or leaving, one at most by member in an organisation. Forgotten once it left, when it is an email of the thread it begins ([decision 0072](../../doc/decisions/0072-a-member-writes-an-email-that-answers-none.md)). | Backend | The member | the rows of `replies` that answer no email (`.mode`, `.begins_in`), read as `new_emails` ([decision 0078](../../doc/decisions/0078-what-a-member-writes-is-kept-in-one-table.md)) |
| File to send | A file a member attached to what they write: its name, type, size and content, held by the email it is a reply to or by the member who writes a new email. Forgotten once what it waited for left or was discarded ([decision 0073](../../doc/decisions/0073-a-file-waits-in-saras-until-what-it-goes-with-left.md)). | Backend | Members who may use the mailbox; of a new email, its writer | `files_to_send` |
| Prompt | A way of replying: name, when to use it, instructions. | Backend | Administrators (members: name and description) | `prompts` |
| Board | A named view of threads, those holding an email its filter keeps, shown as a list or as a kanban: a filter on the attributes of the thread and on the facts of an email (mailbox, how recent, sender, keywords, attachments), personal or shared. A condition on an attribute, the mailbox, the sender or keywords says what an email is, or what it is not (`except`). | Backend | Its owner; every member when shared | `boards` (the filter as JSON); `shared/board.ts` |
| Order of boards | The order a member gave to the boards of their menu; until they give one, the shared ones first, then their own, each as it was made. | Backend | The member | `users.board_order_json` |
| Attribute | Something the organisation wants to know of each conversation: a choice among values, or a member. One is pre-configured, with a fixed name and fixed values whose colours the organisation chooses: "Stands in". The others are the organisation's own; it starts with one, a priority ([decision 0014](../../doc/decisions/0014-the-priority-is-an-attribute-of-the-organisation.md)). | Backend | Members; administrators change them | `attributes`; `shared/attribute.ts` |
| Value of a thread for an attribute | The value a member gave it, through any of its emails, which all tell it ([decision 0044](../../doc/decisions/0044-an-attribute-says-something-of-a-thread.md)). | Backend | Members who may use its mailbox | `threads.attributes_json` |
| Mailbox contents | The messages, drafts and flags at the provider. | Mail provider | Backend, the member in their mail client | outside saras |

Accidental state, left out: fetches in flight (`running` in `fetch-mailbox.ts`), replies on their way to the mailbox (`World.handingOver`), the sign-in under way at a mail host (`sessions.oauth_state`), box counts cached in the frontend.

### Where the notions and the decisions of the domain live

What a predicate or a function of the specification names, and where the code decides it.

| Notion | Definition | Where it lives |
| --- | --- | --- |
| May use a mailbox | It is in the organisation the member acts in, and is theirs or shared. | `mayUse` (a SQL condition) and `mailboxFor` in `mailboxes/state/`, `emailFor` in `emails/state/`; `uses` in `mailboxes/computations/contest.ts`, of a mailbox at hand |
| Manages a mailbox | Shared: the member is an administrator. Personal: it is theirs. | `manages` in `mailboxes/computations/mailboxes.ts` |
| Box | One per step, by its key: To sort = `sort`; In our camp = `todo`; In their camp = `sent`; Solved = `none`; Archived = `ignored`. Each step says what it is to the workflow, a source, an active step, a done one or a sink, and what it allows follows from that ([decision 0074](../../doc/decisions/0074-a-step-says-what-it-is-to-the-workflow.md)). | `Box` in `shared/email.ts`, the steps of `shared/workflow.ts`; `emails/computations/boxes.ts` counts by it |
| Definition of a board | What a screen that lists threads is, as data: where it comes from (a board kept, or a step of the workflow), its filter, its mode, whether a reply is written from it and its threads are ticked, the attributes its cards show ([decision 0057](../../doc/decisions/0057-every-list-of-threads-is-a-board-said-by-its-definition.md)). | `definitionOfBoard`, `definitionOfStep`, `definitionOfEveryStep` in `shared/board-definition.ts` |
| Sign-up is open | The operator allows it, or no account exists yet. | `signUpIsOpen` in `access/computations/access.ts` |
| Key in force | The organisation's, else the server's. Same order for the model. | `settings/computations/key-in-force.ts` |
| Locked out | Ten wrong guesses from one origin within fifteen minutes. | `isLockedOut` in `access/computations/access.ts` |
| Proposal was edited | The final text differs from the proposed one, whitespace aside. | `wasEdited` in `replying/computations/reply.ts`; a second version in `web/pages/reply-in-progress.ts` (`norm`) |
| Passage to complete | A passage in square brackets of 2 to 80 characters. | `TO_COMPLETE` in `web/pages/reply-in-progress.ts` only |
| Thread of an email | The provider's thread, else the root of its `References`, else what it answers, else itself. | `threadKeyOf` in `emails/computations/threads.ts` |
| Sent email wanted | One the mailbox sent that joins a thread kept, and is not kept yet. | `sentIsWanted` in `emails/computations/threads.ts` |

The decisions and transformations, pure, in the `computations/` of an area of `src/domain/` unless said otherwise: no database, no network, no clock of their own, unit-tested in `test/unit/` (`computations.test.ts`, `replying.test.ts`, and a file named after each subject).

| File | What it decides or transforms |
| --- | --- |
| `access/computations/access.ts` | Is sign-up open; may this account be opened (address, password length); is the address free; the name of a new organisation; the role an invitation gives; may the last administrator be demoted; may one delete oneself; is this origin locked out. |
| `mailboxes/computations/mailboxes.ts` | Who manages a mailbox; shared or personal; who shares one later; is the address already connected; what is given to connect by servers; the same servers with a new password; is it the very mailbox to renew; is the folder one of the mailbox's; what a session remembers of a sign-in at a host, and whether an answer is to it. |
| `settings/computations/settings.ts` | Is this a model identifier; a way of writing; a workflow saras offers. |
| `sorting/computations/sorting.ts` | May an email be sorted again by a member. |
| `replying/computations/replying.ts` | The proposal as HTML; is something written; is the email's content kept; may the reply be handed over (recipients, text, status, none in flight); what a hand-over records (the proposal it started from, edited or not); which prompt a prepared proposal uses. |
| `replying/computations/reply.ts` | Who to reply to, the subject, the threading headers, the quoted body; whether the proposal was edited. |
| `emails/computations/files.ts` | What is kept of a file given: its name, its media type, its size; whether it may wait beside those that do; the files as they leave, and what the email kept says of them. |
| `composing/computations/composing.ts` | May a new email be kept as a draft, be sent, be taken back or sent now; what a hand-over that failed says of it. |
| `prompts/computations/prompts.ts` | What a prompt must contain. |
| `given.ts`, beside the areas | What a client gives, reduced: clipped text, addresses, a language tag. For the areas whose inputs are not yet checked against their types ([decision 0021](../../doc/decisions/0021-an-input-is-refused-when-it-is-not-of-its-type.md)). |
| `emails/computations/emails.ts` | A stored row as an email. |
| `settings/computations/key-in-force.ts` | Member, organisation, configuration → the key and model in force. |
| `replying/computations/llm-prompts.ts` | An email, a prompt, a text → what is sent to the LLM. |
| `tooling/llm/openrouter.ts` (`buildChatRequest`, `explainError`) | The request with its privacy clause; an error as a problem. |
| `tooling/html.ts`, `text.ts` | What a reply may contain; text ↔ HTML. |
| `tooling/mail/lookup.ts` (`classifyMx`, `domainOf`), `gmail.ts`, `graph.ts` | MX names → who hosts the mail; a provider's message → an email. |
| `web/mail-presets.ts` (`serversFor`) | An address → servers to propose. |
| `shared/board-definition.ts` (`repliesAt`, `attributesOnCards`), `web/pages/board-addresses.ts` (`originAt`, `openAt`, `boardHref`) | A board and the step of a thread → whether a reply is written; a board and the attributes of the organisation → those its cards show; an address ↔ the board it names, the thread open, what is searched. |
| `web/pages/thread-fold.ts` (`placesOf`), `reply-addressed.ts` (`addressedTo`, `addressedAs`) | The emails of a thread → its rows and what folds behind a number; the recipients of a reply → what its switch says, Reply or Reply all, and what each makes of them. |

Still buried in the interface (`web/pages/`):

| Decision | Buried in |
| --- | --- |
| Passages to complete; whether the member edited the proposal | `TO_COMPLETE`, `norm` in `web/pages/reply-in-progress.ts` |
| Where the tour goes next | `pathOf`, `leaveStep` in `web/pages/getting-started/path.ts` |

### TypeScript

Everything is TypeScript in strict mode.

- **Server and tests** run directly on Node.js, which strips the types itself: there is nothing to compile, `npm start` and `npm test` execute the `.ts` files. The code therefore only uses erasable syntax (no enums, no parameter properties), which the compiler enforces.
- **Browser code** is bundled by `npm run build` ([esbuild](https://esbuild.github.io), `scripts/build.ts`) into `public/js/` (not committed): the interface from `web/` and `shared/` with the two browser libraries (see "Third-party software"), the design system's style sheets as one file, and the translations as one file per language. A first page load is about ten requests.
- `npm run typecheck` checks both; the bundler itself does not check types. `npm run dev` rebuilds the bundles and restarts the server on change. `npm run design` does the same with the mailbox of sample emails of [`world/mailbox`](../../world/mailbox/) beside it and the demo organisation set up, for who works on the design with Node.js alone ([`DESIGN.md`](../../DESIGN.md)).
- **What the server returns is typed once**, in `shared/`: the server's read queries and operations return those types, and `web/api/` reads them. A test (`test/unit/shared-types.test.ts`) keeps either side from declaring a domain object of its own.
- **Small files, small functions**: no source file (TypeScript, CSS) has more than 200 lines, and no function more than 20. `test/unit/size.test.ts` enforces both, and lists what is over.

### Design system

The interface follows the hierarchy tokens → atoms → molecules → organisms → pages, one folder per tier and one file per component, in CSS and in TypeScript alike:

| Tier | Styles (`public/design/`) | Components (`web/ui/`) | Content |
| --- | --- | --- | --- |
| Tokens | `tokens.css`, after `public/brand/theme.css` | — | Brand inputs `--brand-*`, declared by the default brand; then the semantic tokens derived from them, `--color-*`, `--font-*`, `--space-*`, `--radius-*`… |
| Base | `base.css` | `dom.ts` | HTML element defaults; the single element-creation function. |
| Atoms | `atoms/*.css` | `atoms/*.ts` | `Icon`, `Button`, `Badge`, `Input`, `Select`, `Textarea`, `Checkbox`, `Notice`, `Avatar`, `Chip`, `Text`, `BrandMark`… |
| Molecules | `molecules/*.css` | `molecules/*.ts` | `Field`, `Card`, `PageHeader`, `Tabs`, `Table`, `Choices`, dialogs, `NavItem`, `ThreadCard`, `RichEditor`, `RecipientField`, toast… |
| Organisms | `organisms/*.css` | `organisms/*.ts` | `AppShell`, `AuthPanel`, `Page`, `Mailbox`, `Reading`, `ReadingHeader`, `ReplyArea`. |
| Pages | — | `web/app.ts`, `web/pages/`, `web/styleguide.ts` | Behaviour only, assembled from components; wording comes from the translation files. |

Rules, enforced by `test/unit/design-system.test.ts`:

- a colour or a font is written as a literal only in `tokens.css`, or in a brand's `theme.css`;
- components use semantic tokens only, never `--brand-*`;
- pages write neither class names nor HTML elements: they call components;
- dependencies only point downwards (an atom never imports a molecule);
- a brand theme may only set tokens that exist;
- the default brand declares every brand input and `tokens.css` none: each is written once.

CSS cascade layers (`@layer`) make the hierarchy effective: a molecule always wins over an atom, and `theme.css`, loaded outside any layer, wins over everything without `!important`. The default brand's is also bundled with the tokens, in their layer, so a brand that leaves an input out keeps the default's ([decision 0015](../../doc/decisions/0015-the-default-brand-declares-the-brand-inputs.md)).

To add a component: the function in `web/ui/<tier>/<component>.ts`, its style in `public/design/<tier>/<component>.css` (listed in `public/design/index.css`), an example in `web/styleguide/<tier>.ts`.

The aims of the design, its tokens and components, and how each screen is put together are in [`doc/4-design.md`](../../doc/4-design.md).
