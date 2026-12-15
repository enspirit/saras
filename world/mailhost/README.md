# mailhost

**A mail host, as the stack meets it.** A member connects a Gmail or a Microsoft mailbox by signing in at its host, which then gives saras access to it and says whose it is: an agent we do not build, and one no stack may talk to. This one stands in for Google: it answers what saras asks of Google, always the same way, so that a mailbox is connected, renewed and fetched in a stack as it is in an installation ([decision 0040](../../doc/decisions/0040-the-stack-has-a-mail-host-of-its-own.md)).

It is a stand-in written for the stack: a small Node.js server with no dependency. Nothing of Google is in it.

## Public interface

saras reaches a mail host at its own address, `https://<host>/<path>`; told of a stand-in (`MAIL_HOSTS_STAND_IN_URL`, in [`env/devel.env`](../../software/saras/env/devel.env) and [`env/test.env`](../../software/saras/env/test.env)), it asks the same at `<stand-in>/<host>/<path>` ([`hosts.ts`](../../software/saras/src/tooling/mail/hosts.ts)). So this one answers, on `127.0.0.1:1190`:

| | |
| --- | --- |
| `POST /oauth2.googleapis.com/token` | A code a member came back with, or a lasting access to renew, exchanged for an access to a mailbox. Refused `401 invalid_client` for another application than the one of the stacks' env files, a test value which opens nothing; `400 invalid_grant` for a code it does not know. |
| `GET /gmail.googleapis.com/gmail/v1/users/me/profile` | Whose mailbox an access is to. `401` without an access it gave. |
| `GET /gmail.googleapis.com/gmail/v1/users/me/labels`, `/messages` | The folders of that mailbox, an inbox, and its mail: none. |

**A code says what the member did at the host**, which no stack shows:

- `granted-to:<address>`: they signed in to that mailbox and granted everything. The access given is `access-to:<address>`, lasting as `lasting-access-to:<address>`, good for an hour.
- `partly-granted-to:<address>`: they unticked what lets a reply be filed, which Google allows and saras refuses.
- `unchanged-granted-to:<address>`: they unticked only what lets saras change the mailbox (`gmail.modify`), which its switches need and connecting does not ([decision 0091](../../doc/decisions/0091-the-mailbox-follows-the-steps-when-its-switches-say-so.md)).
- anything else: a code Google does not know.

It runs in the network of the saras container, as [`world/mailbox`](../mailbox/) does: saras takes a stand-in of the mail hosts on its own machine only. `MAILHOST_PORT` says another port.

## What it stands in for

| Third party | What saras expects of it | Held by |
| --- | --- | --- |
| Google, where a member signs in and which gives access to a Gmail mailbox | A code exchanged for an access that lasts and covers reading and replying; whose mailbox it is; an access renewed when it ran out; the mailbox read through its API | The operations: [`BeginHostSignIn`](../../tests/operations/specification/mailboxes/operations/BeginHostSignIn.yml), [`ConnectMailboxByHostSignIn`](../../tests/operations/specification/mailboxes/operations/ConnectMailboxByHostSignIn.yml), and a mailbox at Google fetched in [`FetchMailboxNow`](../../tests/operations/specification/mailboxes/operations/FetchMailboxNow.yml). What is asked of a host and read of its answer, each apart: `software/saras/test/unit/mail-host.test.ts` |

## Must not

1. **Answer for a real host, nor reach one.** It listens on `127.0.0.1` and calls nothing.
2. **Be published or deployed**: `publish: false`, and no stack but those of this repository names it.
3. **Answer differently for the same request**: a suite asserts on what it answers.
4. **Keep anything**: not the secret of the application it is sent, not an access it gave. An access is recognised by what it says, which is why it opens nothing anywhere else.

## Harness

None of its own. That saras reaches it, and what it does with its answers, is seen by the operations above, on both stacks.

## Status

> **In flight:** nothing.

- **Microsoft is not stood in for.** The stacks are set up for no Microsoft, which is how the suite shows the refusals of an installation set up for no host; its sign-in and its mailboxes are held by the unit tests alone.
- **The page where a member signs in is not there.** A browser sent on by saras finds nothing at the address: on the development stack the button of Google is offered, and leads nowhere. A case comes back with a code as if the member had been there.
- **A mailbox here holds no mail, and takes none**: a reply sent is answered `404`. What is read of a Gmail mailbox and handed to one is held by nothing yet.
- **The container follows saras**, as the mailbox does: recreating `saras` alone leaves it in the old network, and `emb up` puts it right.
