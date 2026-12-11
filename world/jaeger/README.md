# jaeger

**The call trees of the stack, drawn: each request, operation, job and fetch with the calls it made, and how long each took.**
[Jaeger](https://www.jaegertracing.io/) is open source (Apache 2.0, a CNCF project). It takes spans over OTLP, the OpenTelemetry protocol,
and shows each trace as a tree with a timing waterfall.

## Public interface

- **The interface**, on `http://localhost:7260` (`JAEGER_PORT`): choose the service `saras` (or `llm`, `mailhost` when they send theirs) and find a trace.
- **The collector**, OTLP over HTTP on `jaeger:4318` on the compose network. saras is pointed at it by `OTLP_ENDPOINT` in
  [`software/saras/env/devel.env`](../../software/saras/env/devel.env). Nothing else sends to it, and nothing is kept when it stops.

## What it is, and is not

- It is in the **development stack only** (`docker-compose.devel.yml`), never in the QA stack, which holds real mail: the spans carry the same
  numbers the log carries (decision 0062), and no field beyond the log's list.
- Without an endpoint (`OTLP_ENDPOINT` empty, the default, and in the test environment) saras sends nothing.
- The IMAP and SMTP sessions of the mailbox have no header to carry a trace: they appear in the log, not in the tree.

## Commands

```sh
emb up                                                      # starts it with the development stack
node world/jaeger/sequence.ts --since 10m                   # every exchange of the last ten minutes, as a Mermaid chart
node world/jaeger/sequence.ts --since 1h --level systemic   # only the verbs: who asks whom to do what
node world/jaeger/sequence.ts --since 1h --drop probe,job,accidental  # without the health check, the clock's jobs and bookkeeping
node world/jaeger/sequence.ts --recent                      # the latest traces, to pick one
node world/jaeger/sequence.ts <traceId>                     # one trace
node world/jaeger/traces.ts --since 10m --drop probe,job    # the same traces as JSON
node world/jaeger/traces.ts --since 1h --only operation,outcome   # keep only these tags of each span
```

`--drop` names what is left out, in the same way for both: `probe` (the health check), `job` (the clock's jobs), `state` (the statements
on the database) and `service:<name>` (a component, as its service is named). A dropped request or job takes everything under it with it.

The chart draws each exchange in order: a member's request (`Member`), the clock's job (`Clock`), the server (`saras`), its storage
(`Storage`, the statements it ran), and each component it called (`LLM`, `Google`, `Microsoft`, `IMAP`), in that natural order from left to
right. Two levels. `detail` (the default) draws every exchange, with its results, timings and the rows of each statement. `systemic`
draws only the verbs: `Member->>saras: MoveEmail`, `saras->>Storage: Write(emails)`, `saras->>LLM: chat`. A reply is drawn only when it
matters, a refusal or a failure, as `refused <code>`. A component is never asked by a reply, and the calls of the protocols (IMAP, HTTP)
are not drawn at systemic level.

Jaeger draws the tree of one trace and its timings; these tools draw the exchanges of many, and give them as JSON when a reviewer wants the
attributes themselves.
