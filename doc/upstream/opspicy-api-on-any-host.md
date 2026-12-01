# opspicy: serve the explorer's API on any host, at the operator's choice

*A request from saras (the project that takes opspicy as an image). Self-contained: read it without the rest of the repository.*

## Context

`opspicy serve <suite> --api` offers the explorer's API: the page can run a case, every case of an operation, area or suite, and call an operation by hand. A run empties the database the suite's `config.ts` points at, so the server is built to refuse the API unless it is reached on this machine:

- `src/`, `dist/explorer/serve.js`: `benchOf` stops with `The API runs cases, which empties a database: it is offered on this machine only, not on <host>.` whenever `--host` is not a loopback address.
- `dist/explorer/server.js`: a request whose `Host` names another machine, or whose origin is another, is refused.

Both are deliberate and good for a laptop. They make the API impossible to use from a container: a container's server must listen on `0.0.0.0` for Docker to publish its port, and so `--api` cannot be served from one at all.

saras is moving to a layout where that is the wrong default. The development stack (`docker compose`, started by `emb up`) runs its own mocked world: a stand-in LLM, a fake mail server, a disposable database. The suite runs there as a first-class service, and the explorer with its API must run there too, reachable from the host through a published port. The database it empties is one the developer owns and is willing to lose. The stack that holds real secrets is a different one, which does not run the suite.

## What is asked

A way to serve the API from a container, which opspicy does not forbid on purpose, but which the operator must ask for explicitly and understand. Two forms would serve:

1. **A flag**, for example `--api-listen=any` or `--api --host=0.0.0.0 --allow-api-on-any-host`. With it, `--api` is accepted on a non-loopback host. Without it, nothing changes: the refusal stays the default.
2. **Or** the origin and host checks, which are not about the address the server listens on, relaxed when the operator has said so with the same flag.

Either way:

- The default stays as it is. A plain `opspicy serve --api` on a laptop still refuses a non-loopback host, and says why.
- The refusal message says the flag is the way to serve it from a container, and that a run empties the database the suite points at.
- The explorer page, when served from a container, still refuses a request whose origin is another site (this is the protection against a web page running cases in the reader's browser). Only the machine-level restriction is lifted.

## Why this is the operator's call, not opspicy's

The database-emptying behaviour is the suite's, and the suite's `config.ts` already says `mayEmptyTheDatabase`. The explorer's machine check is a second, host-level guard on the same action. A developer who runs the suite on their own stack, in a container they started, has already made that decision. The guard should answer to the operator's explicit flag, not to the address the process happens to bind.

## Acceptance

- `opspicy serve <suite> --api --host=0.0.0.0` is refused without the new flag, with a message that names it.
- With the flag, the same command serves the API, and a `POST /api/runs` from the host (through a published port) reaches the suite's `config.ts` and runs.
- A request with a foreign `Origin` is still refused with the flag.
- Test: `test/` covers the refusal without the flag, the acceptance with it, and the foreign origin under both.
- The explorer's documentation (`doc/explorer.md`, the section *Served with `--api`*) says what the flag is for and what it empties.

## Why saras needs it

With the flag, saras's `docker-compose.devel.yml` can run `opspicy serve /suite --host=0.0.0.0 --api` in the `operations` container, publish it on `127.0.0.1:7280`, and the explorer's Run buttons work against the development stack. Without it, the runs are done from the terminal (`emb run test:operations`, which is a CLI and needs no API), and the explorer stays read-only on that port.

Version wanted: the next release after 0.6.0. saras pins it in `.env.commons` (`OPSPICY_IMAGE`).
