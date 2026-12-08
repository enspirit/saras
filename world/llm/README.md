# llm

**The language model, as the stack meets it.** saras sends the email of a member, and what a member wrote, to a model through OpenRouter, and keeps what the model answers as a proposal. No stack may send them to a real provider, and no suite may spend money: this one answers, deterministically, for a model the stack names, and shows what it was sent.

It is a stand-in written for the stack: a small Node.js server with no dependency, which answers the chat-completions API of OpenRouter as saras calls it ([`openrouter.ts`](../../software/saras/src/tooling/llm/openrouter.ts)). Nothing of OpenRouter is in it.

## Public interface

- **`POST http://llm:8080/api/v1/chat/completions`**, on the compose network, without a published port. `LLM_PORT` and `LLM_HOST` say another port and address: only the stack without containers sets them ([`world/local`](../local/)), to this machine's own address. saras is pointed at it by `OPENROUTER_BASE_URL` in [`software/saras/env/test.env`](../../software/saras/env/test.env), and nowhere else.
- **Its answer**: the proposal is an HTML fragment that names the subject of the email it was asked about, `<p>Test proposal for: <subject></p>`, whatever the prompt. It is the same for the same request.
- **What it refuses**, as OpenRouter does: a request without the privacy clauses of saras (`provider.zdr` true and `provider.data_collection` `deny`) is answered `404` with *No endpoints found matching your data policy*, which saras tells as `llm.noZdrProvider`; so is the model `nozdr/model`, which has no provider that keeps nothing. A request whose bearer is not the test key of the stack is answered `401`.
- **What it was sent**: `GET http://llm:8080/api/v1/requests`, the oldest first, each with when, whether it was authorised, and the body as saras sent it; `DELETE` forgets it.
- Its tasks, which run on the host and exec into the container:

```sh
emb run llm:requests   # what it was sent: when, authorised or refused, the model, the subject
emb run llm:forget     # forget it
```

The key of the stack's organisations under the suites is a test value written in [`software/storage/data/test/`](../../software/storage/data/test/), sealed with the `APP_SECRET` of `env/test.env`. It opens nothing else.

## What it stands in for

| Third party | What saras expects of it | Held by |
| --- | --- | --- |
| OpenRouter, the only place email leaves the application | A chat completion for a model, for a request that carries the zero-retention and data-collection clauses; an error it can tell apart otherwise | The operations, `PrepareProposals` and `FileProposalAsDraft` through the fetch; the integration tests, against their own in-process stand-in ([`test/support/language-model.ts`](../../software/saras/test/support/language-model.ts)) |

## Must not

1. **Answer for a real provider, nor reach one.** It is on the compose network and listens on no published port, or on this machine's own address. Its model names are the stack's own.
2. **Be published or deployed**: `publish: false`, and no stack but those of this repository names it.
3. **Answer differently for the same request**: a suite asserts on what it answers.
4. **Keep a secret**: the key it accepts is a test value, which opens nothing else.

## Harness

None of its own. That saras reaches it, and what it does with the answer, is seen by the operations that call it: [`PrepareProposals`](../../tests/operations/specification/replying/operations/PrepareProposals.yml) and its Backgrounds, which hold the key of the stack's test organisations.

## Status

> **In flight:** nothing.

- The stand-in refuses a request without the privacy clauses, as OpenRouter does, so a suite that sees a proposal written has seen the clauses sent. It does not check the other fields of the request.
- Its answers are not what a model would write: they show that the request arrived, for whom, and with which clauses, and nothing of the quality of a reply.
- Its recorded requests are in memory: a container started anew forgets them.
