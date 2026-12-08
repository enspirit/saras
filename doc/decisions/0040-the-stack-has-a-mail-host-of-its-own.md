# 0040 — The stack has a mail host of its own, and the server is told where

## Context

A member connects a Gmail or a Microsoft mailbox by signing in at its host: saras sends them there (BeginHostSignIn), and the host sends them back with a code, which saras exchanges for an access and for whose mailbox it is (ConnectMailboxByHostSignIn). No stack may talk to a real host, and none was set up for one. So the operations suite said the refusals of a server set up for no host, and nothing more: that a mailbox is connected, the one of somebody else refused, a part of the grant missing told, an access renewed, were held by unit tests of each piece and seen together nowhere.

The language model had the same shape, and got a stand-in in the stack ([0023](0023-the-stack-has-a-stand-in-for-the-llm.md)), which the server reaches because where OpenRouter is was already a setting (`OPENROUTER_BASE_URL`). Where Google and Microsoft are is not: five hosts, written in the code, since an installation has no business choosing them.

What is sent to those hosts is the secret of the application and the code a member came back with; what comes back opens a mailbox. An address for them that a setting may point anywhere is a way to have all of it sent elsewhere.

## Decision

- **[`world/mailhost`](../../world/mailhost/) stands in for Google in the stacks of this repository**: the development stack, the stack under the suites, and the stack of processes ([0039](0039-the-operations-also-run-on-a-stack-of-processes.md)). It exchanges a code for an access, says whose mailbox it is, renews an access, and shows a mailbox with an inbox and no mail. A code says what the member did at the host: `granted-to:<address>`, `partly-granted-to:<address>`.
- **One setting, `MAIL_HOSTS_STAND_IN_URL`, says a stand-in exists.** The addresses of the hosts stay in the code. With a stand-in, an address `https://<host>/<path>` of one of the five is reached at `<stand-in>/<host>/<path>`, and a member is sent on to the same ([`hosts.ts`](../../software/saras/src/tooling/mail/hosts.ts)). Empty, as in every installation: the hosts themselves, by the very code that ran before.
- **The server takes a stand-in on its own machine only**: `localhost`, `127.x`, `::1`, or it does not start. It is the rule a mail server without TLS is already held to ([0005](0005-the-mailbox-of-the-stack-is-local-to-saras.md)), for the same reason, and the stand-in runs in the network of the saras container as the mailbox does. A server with a stand-in says so in its log when it starts.
- **The stacks are set up for Google, with an application that is a test value, and for no Microsoft.** The suite keeps the refusals of a host the server is not set up for by asking for Microsoft.
- **What the suite cannot do is be the member at the host.** A case calls the callback with the code the host would have sent them back with, and a session that remembers a sign-in begun is a seed (`test/signing-in-at-a-host`, `test/renewing-at-a-host`): the secret of a sign-in is told to nobody, so no case could carry it from one call to the next.

## Alternatives

- **A setting per address** (`GOOGLE_AUTH_URL`, `GOOGLE_TOKEN_URL`, …), as OpenRouter has one. Five settings an installation must never touch, each a way to send a secret elsewhere, and all to be kept in step. Rejected: one setting, which only ever names this machine.
- **The stand-in reached by name on the compose network** (`http://mailhost:8080`), as `world/llm` is. Then the server accepts a stand-in that is not on its machine, and the rule above is a list of names instead. Rejected: the key of an organisation is sent to the language model's address by design; the secret of the application and a member's access are sent to Google and nowhere else.
- **The stand-in inside the server, switched on by a setting.** Code of the product that pretends to be Google, in every installation. Rejected.
- **The hosts' names resolved to the stand-in by the stack** (an alias on the network, a certificate of the stack's own). Nothing of the server changes; but the server then trusts a certificate authority made for the suites, and the stack of processes has no network to alias on. Rejected.
- **Unit tests alone, as before.** What was missing is what only the whole shows: the session, the callback, the mailbox kept, the refusals as a member meets them.

## Consequences

- BeginHostSignIn and ConnectMailboxByHostSignIn are specified with their checked clauses and their cases, and FetchMailboxNow has a mailbox at a host whose access ran out.
- The development stack offers the button of Google, and a browser that follows it finds no page: the stand-in answers the server, not a person. Said in the README of [`world/mailhost`](../../world/mailhost/).
- A server could be started with a stand-in on its own machine by who operates it. They hold the machine, the secret that seals every access and the database: the setting gives them nothing they lack, and the log says it.
- The mail of a Gmail mailbox, and a reply handed to one, are still held by the unit tests of what is asked and read.

## What would reverse it

- A host that checks where it is called from, or pins what answers it, so that an address under another one no longer stands for it: then the stand-in takes the hosts' names, with the cost said above.
- A stack that must show the page where a member signs in: the stand-in grows that page, and the suite a browser; or that is left to a person on the QA stack, which has the real hosts.
- The stand-in drifting from what Google answers: the unit tests hold what saras reads of an answer, nothing holds that Google still answers so. A recorded exchange, checked against the real host on the QA stack, would.
