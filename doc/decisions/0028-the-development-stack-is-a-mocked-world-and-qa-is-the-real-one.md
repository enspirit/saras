# 0028 — The development stack is a mocked world, the QA stack is the real one, and the explorer of the operations runs on the first

## Context

The development stack was the laptop's own: its server read the laptop's `.env`, which holds the real secrets, the real OpenRouter key, and a real mail server when there is one. Its database held what the developer used, and nothing in the stack told the two apart. Running the operations suite there was refused, because every case empties the database, and the suite could not be run anywhere but a second stack of its own (`saras-try`), which made the explorer's runs a thing to set up by hand.

The rule that followed was right for what it guarded: real data is not emptied by a test. But it made the development stack depend on the developer's own state, and made the one place that reads and runs the specification (`tests/operations`) a stack apart.

Two facts settle the split. A stack with real secrets must not give a test the chance to spend money, send mail or empty a table. A development stack with a mocked world has nothing real to lose, so running the suite there is safe, and it is where a developer wants to read the specification and run it.

## Decision

- **The development stack (`docker-compose.devel.yml`, `emb up`) is a mocked world.** Its server takes development values only (`software/saras/env/devel.env`): the stand-in LLM ([world/llm](../../world/llm/)), the fake mail server ([world/fakesmtp](../../world/fakesmtp/)), a disposable database. It takes nothing from `.env`.
- **The QA stack (`docker-compose.qa.yml`, with `COMPOSE_PROJECT_NAME=saras-qa`) is the real world.** Its server takes what `.env` names, as `software/saras/env/qa.env` says: the real secrets, the real LLM, the real mail. It has a database of its own, on its own volumes and port (`QA_PORT`). It never runs the operations suite.
- **The operations service is first-class on the development stack, and absent from the QA stack.** It moves out of `docker-compose.base.yml` into the development and test overlays, so that a stack that holds real data does not have it. On the development stack it serves the explorer read-only on `127.0.0.1:7280` (`EXPLORER_PORT`), from the checkout, and `emb run test:operations` runs the suite there. `OPERATIONS_MAY_EMPTY_THE_DATABASE` is set on the development stack and the test stack, and on no other.
- **The test stack is unchanged in purpose**: what CI runs, no published port, no secret.
- **`env/test.env` pins what the QA stack takes from `.env`**, as it did for the development one: the suites see none of a laptop's secrets, whichever stack they run on.
- **The explorer's runs from its page are not offered on the development stack yet.** opspicy refuses its API on any address but the machine's own, because a run empties a database. It is the operator's call to lift that, and it is asked of opspicy in [doc/upstream/opspicy-api-on-any-host.md](../upstream/opspicy-api-on-any-host.md). Until then the runs are made from the terminal, which is a CLI and needs no API.

## Alternatives

- **Keep one development stack that reads `.env`, and add an operator's flag to run the suite on it.** The flag would be one line to forget, and the developer's secrets would still reach every test that runs on the laptop, and a case that calls the LLM would spend money with them. Rejected: the suite's guarantee should not depend on a developer's care.
- **Keep the suite on a second stack, as before.** It was safe and had no data to lose, and it made the explorer's runs a manual setup, with a second database to keep in mind. Rejected as the default, kept as the way to run the suite on any stack that is not the development one.
- **Run the explorer's API from inside the container, behind a proxy, to get around opspicy's refusal.** It would defeat a guard opspicy keeps on purpose, and let any service of the compose network run cases. Rejected.

## Consequences

- `emb up` no longer reads `.env`. A developer who had secrets there and wants the real LLM or mail on the development stack now uses the QA stack, which is a different stack with a different database and port.
- The QA stack still starts the mock services of the base file (`mailbox`, `fakesmtp`, `llm`). They are harmless there, and the QA stack's mail and LLM are the real ones by configuration, not by which services run.
- The development database is emptied whenever the suite runs on it. Its contents are the developer's to lose.
- The explorer on the development stack is read-only until opspicy offers its API from a container.
- `software/saras/env/devel.env` and `test.env` carry the same development values for the secret and the software token, so that a case can open the sealed mailbox of the test seed on either stack.
- `test/unit/configuration.test.ts` now reads what the QA stack takes from `.env` (`qa.env`), and holds `test.env` to pin it.

## What would reverse it

- opspicy offering the explorer's API from a container, which makes the development stack's runs possible from its page.
- A developer who needs the real LLM or mail on every day of development: then the QA stack is the one they use for it, or a mocked world is extended to replay what the real service said.
- A second real environment that holds data the QA database must not share: then `qa` becomes one of several, each with its own `.env` section.
