# 0023 — The stack has a stand-in for the language model

## Context

[0003](0003-third-parties-stood-in-inside-the-tests.md) kept the LLM out of the stack: the test process stood OpenRouter in, and the stack had no key and an address where nothing listens. Now an operation that cannot be checked without an LLM is specified: PrepareProposals, which writes a proposal for each email to handle at fetch, and files it as a draft. Its clauses are about what the model was sent (the privacy clauses, the email in the prompt) and what came back, and a suite sees that only through the front door.

## Decision

- A stand-in for OpenRouter's chat-completions API joins `world/` as `world/llm`: a stack service, on the compose network, answering deterministically, refusing what OpenRouter refuses (a request without the privacy clauses, a model with no provider that keeps nothing, an unknown key), and keeping what it was sent.
- Only the stack under the suites points saras at it (`OPENROUTER_BASE_URL` in `software/saras/env/test.env`). The development stack keeps OpenRouter.
- **The server's own key stays empty** under the suites. An organisation holds its own key instead, sealed in the seed of its Background with the test secret. So `test/base` still has no key in force, and the refusals that need one (`llm.noKey`) stay true of it.
- The suite sees the answer through the front door only: a proposal names the subject of the email it was written for, and a refused request is told as the code it is.

## Alternatives

- **mmock or another mock server image.** It would answer the same, but its configuration would be one more thing to keep honest, and it would still need the recording and the privacy refusal written for it. A small server with no dependency does both in one file.
- **The server key set in `test.env`.** It would put a key in force in `test/base`, and turn the `502 llm.noKey` refusals of CheckTypos, ImproveStyle and WriteWithPrompt into answers: those clauses would have to be rewritten.
- **The stand-in inside the integration tests only.** What the suite asserts on, the request the LLM was sent, is then not seen black-box.

## What would reverse it

- A suite that must read what the stand-in was sent: it has no route to it through the front door, and opspicy reads the state through saras only. Then the stand-in gets a read route of its own, or the proposal is asked to echo more.
- Models that differ in what they answer, which a deterministic stand-in cannot tell apart: then a recorded fixture per model, not a stand-in.
