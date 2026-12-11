# 0062 — The log says what the server does, as events

> **Amends [0012](0012-the-server-logs-json-lines-and-never-what-it-protects.md)**: the format, the redaction and the never-list stand. What changes is what a line is: an event name, not a sentence, and which events there are.

## Context

The log of the server said things in sentences (`task done`, `request answered`, `mailbox fetched`), each its own. A reviewer following one fetch had to join lines by hand: which request started it, which job, which operation, what it asked the mail host, what it wrote to the database. The clock's jobs were called tasks, a word the rest of the code does not use. And the stand-ins of `world/` printed what they were given, the mailbox one printing the addresses of the recipients of a reply.

## Decision

**A line says an event, and the things the server does come in pairs.** The event is the `msg`, a dotted name; each thing the server does has a `.started` and an `.ended` line with the same fields, the `outcome` (`ok`, `refused`, `failed`, or `unanswered` for a request left so) and the milliseconds. `src/tooling/events.ts` is where the pair is made (`span`), and `services` wraps the calls to a component.

| Event | What it is | Started | Ended |
| --- | --- | --- | --- |
| `api.started`, `api.ended` | A request of a member or of the software, from the route to its answer. `req` is its id, the gateway's `x-request-id` when it gave one | trace | info for an API answer; debug for the interface's files and the health check; warn for a failure of the server |
| `operation.started`, `operation.ended` | An operation run by the server: its name in the specification, a `run` id, and its `trigger`: `request`, `job`, or `server` (the server acting on its own) | trace | debug; a refusal debug, a failure warn |
| `job.started`, `job.ended` | A job of the clock: its name, its `every` interval (`10 min`, `1 h`: the clock keeps an interval, not a time of day), whether it was `asked`. A failed job is an error | trace | debug; error when failed |
| `fetch.started`, `fetch.ended` | One fetch of a mailbox: its `mailbox` number, and whether a member `asked` | trace | debug |
| `service.started`, `service.ended` | The server asking a world component: `service` (`mail-host:imap`, `mail-host:google`, `mail-host:microsoft`, `llm`), and `call`. A consequence of an operation, not one of its own | trace | trace; a failure warn |
| `state.read`, `state.changed` | A statement on the database: its verb, its tables, the state columns it names, how many rows, and whether it is `essential` or `accidental` state | trace (one line, no pair) | |
| `imap: sent`, `smtp: received`… | The mail libraries' exchanges with a host, and the steps of getting in: a consequence of an operation | trace | |
| `emails.kept` | A batch of emails kept: how many, and the thread numbers they joined | debug | |

Each line carries a `category`, the first word of its event (`operation`, `state`, `api`…). The mail libraries' own lines keep their words, and their category is the library's name (`imap`).

Every line written while one of these runs carries its fields: a `state.changed` line says which operation, which job, which request and which mailbox it belongs to, without anyone joining lines.

**Identifiers are numbers.** A mailbox, a member, an organisation, a thread, an operation run: each is a number or a generated id, as decision 0012 already allows. **A folder is a keyed pseudonym.** Its name can name a person's work, so it is never logged. Its pseudonym is `f-` and eight hexadecimal digits: an HMAC of the folder and its mailbox, keyed with the server's secret (`src/tooling/pseudonym.ts`). The same folder has the same pseudonym on every server while the secret is kept; another folder, mailbox or secret, another one. Every line written while a folder is read carries it.

**Essential and accidental state.** The state in [`doc/6-fetching.md`](../6-fetching.md) is written as essential state (what a member or the specification says: the watched folder, the window, the mark, the cursor, the last fetch and its error, `fetch_after`, the credentials, the emails and threads kept) and accidental state (the bookkeeping of the server: its clock, its migrations). `src/tooling/db/access.ts` classifies each statement by its table: a statement on `scheduled_tasks` or `schema_migrations` is `accidental`, any other is `essential`. A statement's *columns* are not judged: a thread or an email is essential state even where its statement names the host's identifier of it. Accidental state of the host's naming (identifiers, Message-IDs) is a finer distinction than the statements can carry; it is not classified. The statement's verb (`read`, `write`, `set`, `delete`) is read from its keyword, an UPDATE's alias included.

**The stand-ins of `world/` say the same.** The LLM, the mail host and the mailbox write the same `api.*`, `server.listening` and `message.accepted` lines, with their `component`. The mailbox stand-in counts the recipients of a reply and does not name them. The fake SMTP server is a third-party image and is left as it is.

**The clock's vocabulary is the jobs'.** `tasks.ts` is `jobs.ts`, `Task` is `Job`. The table that keeps when each job is next due keeps its name (`scheduled_tasks`): renaming a table is a migration, and the name is nobody's to see.

## Alternatives

- **OpenTelemetry spans and traces.** The right tool for a fleet with a collector. Here the consumer is a reviewer with `jq`, and a span library is one more dependency in the one place that must not leak. The `started`/`ended` pairs carry the same structure in a line.
- **Logging every statement at info.** A fetch runs many statements; at info the lines of the interface would drown the events. Statements are at debug, and `LOG_LEVEL=debug` shows them.
- **Logging the folder by name**, as the operator might want to read it. Refused by 0012 and not needed to follow a fetch: the mailbox number and the run id are enough to find it in the database.

## Names for development

Numbers are hard to follow by hand, and a UUID is worse. Where `LOG_NAMES=true` (env/devel.env; false by default and in every other env file), each identifier of a line is shown as a name of two words: a mailbox `7` reads `glad-seal`, a run reads `glad-bison`. A name is made from the kind and the value alone (`src/tooling/names.ts`), so it is the same on every server and at every start, and it is never a secret. The numbers stay in the database and in production. Two values may share one name (1,024 names), so a name tells values of one kind apart only by chance.

## Filtering

`LOG_LEVEL=trace` writes every event; `debug` the ends of the pairs and the statements' starts left out; `info` what an operator's eye needs; `warn` only the failures. `LOG_EVENTS` keeps only some categories: `LOG_EVENTS=operation,state` writes the operations and the database accesses, and nothing else. Empty, the default, writes all of them. Both are read at the server's start (env/base.env). A reviewer follows one category with `jq 'select(.category=="state")'`.

## Call trees

Each span has a `trace` (the id of the whole tree: a request, a job, or a fetch), its own `span`, and the `parent` it is nested in, as the W3C Trace Context writes them (16 and 8 random bytes in hexadecimal). Any tracer that reads those (OpenTelemetry, Jaeger, Zipkin) draws the tree from them: a request's `api` span holds its `operation` spans, which hold their `service` spans and their `state` lines.

A call to one of the stack's own components (the LLM and the mail host stand-ins, the mailbox) carries the trace as a `traceparent` header (`src/tooling/traced-fetch.ts`), and the stand-in logs its own `api.started` and `api.ended` under that trace, at debug, as a public service of its own. `docker compose logs mailbox` shows what the stand-in served, with the trace of each call. A call to a public host carries no header. The mailbox's IMAP and SMTP sessions have no header to carry: the stand-in logs each command it receives by name, at debug, and correlates a command to a trace by its connection only.

**Levels, from the consumer's side.** The server's own pairs, its requests, operations, jobs and fetches, are what it does publicly: info for an API answer, debug for the rest of the ends, trace for the starts. Its consequences (service calls, the mail libraries' exchanges, the database's statements, the DNS lookups) are trace. The stand-ins' answers are debug, because serving them is what they do. So `LOG_LEVEL=debug` shows what the server does and what the stand-ins serve, and `LOG_LEVEL=trace` shows every consequence as well.

## A tracer: Jaeger

The spans the server ends are also sent to a tracer over OTLP/HTTP (`src/tooling/otlp.ts`), when `OTLP_ENDPOINT` says where: Jaeger in the development stack (`world/jaeger`, on http://localhost:7260), nowhere by default and in the test environment. Jaeger is open source (Apache 2.0, a CNCF project). Its tree is the one of the ids above: a request's span is the root, its operations and their service calls are beneath it, a job is a root of its own. What is sent is the log's own list of fields (`SENT` in `src/tooling/otlp.ts`), and nothing else of what a span was given. The IMAP and SMTP sessions of the mailbox have no header to carry the trace, and stay in the log.

## Storage and the charts

Each statement on the database is also a `state` span, nested in the operation that ran it, so the trace shows the server calling its storage (`Storage` in the chart). The spans are exported only when a tracer is set (OTLP_ENDPOINT). The charts and the JSON tool (`world/jaeger`) apply the same filters, and draw the members' operations (`--level operations`) or every exchange.

## Open

None for now.
