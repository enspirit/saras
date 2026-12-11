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
emb up                                              # starts it with the development stack
node world/jaeger/sequence.ts --since 10m                  # every exchange of the last ten minutes, as one Mermaid chart
node world/jaeger/sequence.ts --since 1h --drop probe,job  # without the health check, nor the clock's jobs
node world/jaeger/sequence.ts --since 2026-12-11T13:00Z    # since an instant
node world/jaeger/sequence.ts --recent                     # the latest traces, to pick one
node world/jaeger/sequence.ts <traceId>                    # one trace
```

Jaeger draws the tree of a trace and its timings. `sequence.ts` draws the exchanges of many traces, merged in time, who asked whom and what came back, as a
Mermaid `sequenceDiagram` that any markdown preview shows. A member's click is the root (`Member`), the operations it runs are notes on
`saras`, and each call to a component (`LLM`, `Google`, `Microsoft`, `IMAP`) is an arrow and its answer. The stand-ins' own spans join the
chart through the trace they were called in.
