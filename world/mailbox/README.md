# mailbox

**A member's mailbox, as the stack meets it.** saras reads and answers the email of mailboxes it does not hold: a mail provider is an agent we do not build, and no stack may talk to a real one. This one is an IMAP server holding twenty sample emails and an SMTP server that takes a reply and sends nothing. It is what makes the demo whole on one machine.

[`hoodiecrow-imap`](https://github.com/andris9/hoodiecrow) and [`smtp-server`](https://nodemailer.com/extras/smtp-server/), the two servers the tests of `software/saras` start themselves, with the sample emails.

## Public interface

- **IMAP on `127.0.0.1:1143`** and **SMTP on `127.0.0.1:1025`**, *as saras sees them*: the container runs in the network of the saras container, and listens on its loopback. User `testuser`, password `testpass`, no TLS. The address of the mailbox is `me@corp.example`.
- **Its content**: an inbox of twenty emails in English and in French — requests for quotes, invoices, problems, meetings, and the newsletters, notifications and automatic replies around them ([`emails.ts`](emails.ts)) — each dated from the moment the server starts; a `Sent` and a `Drafts` folder, and an `Archive` folder marked `\Archive` that saras archives in when a mailbox rule asks it to ([decision 0098](../../doc/decisions/0098-a-mailbox-rule-is-a-line-on-a-move.md)), and a `Trash` folder marked `\Trash` where it puts what one asks to delete ([decision 0099](../../doc/decisions/0099-a-rule-may-answer-a-stay-and-ask-to-delete.md)), both empty.
- **What it was given to send**, in its log: `emb logs mailbox`. Its log also says each IMAP and SMTP command it receives, by name and with what it asks, at `debug`: addresses masked, a password never written (`LOGIN`).
- **`POST /put-back`**, on the port `MAILBOX_PUT_BACK_PORT` names, where one is named and there only: the mailbox is as it starts again, its inbox of twenty emails dated from that moment, `Sent`, `Drafts` and `Archive` empty, its messages numbered anew. Answered `204`; anything else asked there is `404`. The stack under the suites names `1180` ([`docker-compose.test.yml`](../../docker-compose.test.yml)), which the operations suite reaches as `http://saras:1180`, in the network the mailbox shares with saras: it asks before each case, as it has the database put in a seed ([decision 0025](../../doc/decisions/0025-the-mailbox-of-the-stack-is-put-back-before-each-case.md)). No other stack names one.

It is connected to the demo organisation by `emb run demo` ([`bin/demo`](../../bin/demo)), which makes the container anew first: it keeps nothing, so that puts the mailbox back as it was. The demo then delivers its own conversations to it, on top of the twenty: threads of several emails, some of which the mailbox sent ([`scripts/demo/conversations.ts`](../../software/saras/scripts/demo/conversations.ts)). A demo in one language (`S=demo-fr emb run demo`) takes the twenty away first, which are in two. All of it is the demo's, not the mailbox's: the mailbox starts, and is put back, with its twenty emails and nothing else, which is what the suites count on.

Without the stack, `npm run design` in [`software/saras`](../../software/saras/) starts it beside a server run from the checkout, on the loopback of the laptop, and connects it the same way ([`DESIGN.md`](../../DESIGN.md)).

## What it stands in for

| Third party | What saras expects of it | Held by |
| --- | --- | --- |
| A mail provider reached by its servers (IMAP, SMTP) | It lists its folders, gives the messages of one, takes a reply to send, and remembers what was answered, read, and moved to its archive. | `software/saras/test/integration/`, against servers each test starts itself |

Not Gmail and not Microsoft Graph, which saras reaches through their own APIs.

## Must not

1. **Send anything.**
2. **Give or take mail from anywhere but saras**: IMAP and SMTP listen on the loopback of the network it shares with it. The one other hand is the demo's, on the same machine: it files the conversations of the demo over IMAP, as mail servers would have delivered them, and for a demo in one language it first takes the twenty emails away from the inbox, as a mail client deletes them ([`scripts/demo/post.ts`](../../software/saras/scripts/demo/post.ts)). Where it is asked to be put back, that is all the port takes, and it tells nothing. It publishes no port.
3. **Be published or deployed**: `publish: false`.
4. **Keep anything**: what was sent, filed or flagged is forgotten when the container is made anew, and when it is put back.

## Harness

None of its own. `emb run demo` fails when saras cannot connect it or fetches nothing from it, and CI runs it on `main`, on a development stack of its own. That saras connects it and fetches from it is also held by the operations suite, on every run. That it is put back is held by the operations suite, three cases of which fail on a mailbox an earlier case has used.

## Status

> **In flight:** nothing.

- **Why it shares the network of saras** rather than being a service beside it is [decision 0005](../../doc/decisions/0005-the-mailbox-of-the-stack-is-local-to-saras.md). One consequence to know: when the saras container alone is made anew (`emb up saras`), the mailbox is left in the network of the old one, until the next `emb up` or `emb run demo`.
- The server is a second copy of what `software/saras/test/support/mailbox.ts` sets up for the tests, which need a mailbox of their own per test.
- [`tests/operations`](../../tests/operations/) specifies the operations on mailboxes against it, and has it put back before each case. It has one state to be put back to: a Background cannot ask for another mailbox, a second one, or one with other emails.
- A connection saras holds open while the mailbox is put back keeps the folder it had selected: saras opens one per operation, and the suite waits for the server to be at rest before a case.
