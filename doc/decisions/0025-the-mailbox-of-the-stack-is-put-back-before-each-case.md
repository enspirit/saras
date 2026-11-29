# 0025 — The mailbox of the stack is put back before each case

## Context

A case of the operations suite starts from a Background: the database is put in a seed, so that what a case made is gone before the next. The mailbox of the stack was not: a reply a case sent, a draft it filed, a flag it set stayed until the container was made anew. The suite ran twice on one mailbox fails three cases of PrepareProposals, which count the emails a fetch leaves to handle; and its emails are dated from the moment the container starts, so a container a fortnight old fails FetchMailbox.

The mailbox is an agent of the world as the database is the state of saras: what a case starts from is both. And the mailbox is local to saras ([0005](0005-the-mailbox-of-the-stack-is-local-to-saras.md)): nothing but saras reaches it, and the suite is another container.

## Decision

- **The mailbox can be put back as it starts**: `POST /put-back`, on a port of its own. Its inbox holds the twenty sample emails again, dated from that moment; `Sent` and `Drafts` are empty; its messages are numbered anew, as those of a container just made are.
- **Only where a port is named for it**, `MAILBOX_PUT_BACK_PORT`, which the stack under the suites alone does ([`docker-compose.test.yml`](../../docker-compose.test.yml)). Its IMAP and SMTP servers stay on the loopback it shares with saras: the port takes that one request and tells nothing of a mail. It is not published.
- **The suite asks for it before each case**, then has the seed installed: both are what its `config.ts` calls setting a Background. The mailbox first, since a seed holds emails fetched from the mailbox as it starts.

## Alternatives

- **Make the container anew before a run.** It puts the mailbox back once a run, not once a case: a case still starts from what the cases before it handed over, and passes or fails by their order.
- **Have saras put it back**, through a route of its own. The product would hold a route that exists for its tests.
- **Put it back over IMAP**, from the suite. The suite cannot reach the mailbox ([0005](0005-the-mailbox-of-the-stack-is-local-to-saras.md)), and would have to speak IMAP to delete, to unflag and to append twenty messages before each case.
- **A mailbox per Background**, named as a seed is. What a Background would then say (a second mailbox, one with other emails) no case asks for yet: the mailbox has one state to start from.

## What would reverse it

- A Background that needs another mailbox: `put-back` then takes the name of the state it is put in, as dbagent takes the name of a seed.
- A mailbox that keeps connections of saras open across cases: put back under one, it would answer for a folder that is gone. Then it is closed and started again, not emptied.
