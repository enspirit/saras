# 0054 — The demo delivers its conversations to the mailbox

## Context

The demo showed the twenty emails the mailbox of the stack starts with ([`world/mailbox`](../../world/mailbox/)): threads of one email, two of two, none that the mailbox had written in. A thread takes many shapes, and the interface has to hold in each: long, started by us, answered in no order, between several parties, standing in a step that who wrote last does not tell. None of them could be looked at without a real mailbox.

Those twenty emails are also what the suites count on: the operations suite fetches them in every run, and its Backgrounds were flushed from them. The mailbox has one state to be put back to ([0025](0025-the-mailbox-of-the-stack-is-put-back-before-each-case.md)).

## Decision

- **The conversations of the demo are the demo's**, written in `software/saras/scripts/demo/conversations/`: who writes, when, what, and where a member put the thread.
- **The demo delivers them to the mailbox over IMAP**, once it is connected, as mail servers would have: what they wrote in the inbox, what the mailbox sent in its Sent folder, each email dated and naming the ones before it (`scripts/demo/post.ts`). saras then fetches the mailbox as it fetches any, and the threads are made by the same code that makes them from a real one.
- **The mailbox starts with its twenty emails, and is put back to them.** Nothing of the suites changes.
- **A member's part is done through the API**, as before: each thread put in its step, attributes given, a reply begun and kept as a draft.
- **A unit test holds the shapes the demo promises**, and an integration test that the conversations, delivered and fetched, are the threads they say.

## Alternatives

- **Add the conversations to the emails of `world/mailbox`.** Rejected: every count of the operations suite and both Backgrounds would change with each conversation added, for the sake of the demo.
- **A second content of the mailbox, chosen by a variable.** Rejected: one more state of the mailbox to start and to put back, in three compose files, and the demo and the suite share the mailbox of the development stack.
- **Write our side through SendReply.** Rejected: a reply sent now is dated now, so no conversation would have a past; and no thread could be started by us, which saras only learns from the Sent folder ([0042](0042-a-sent-reply-is-an-email-of-its-thread.md)).
- **Insert the threads in the database, or carry them in the demo seed.** Rejected: the demo would show what a fetch never made, and the seed holds no mail ([`software/storage`](../../software/storage/README.md)).

## Consequences

- The mailbox takes mail from one other hand than saras: the script of the demo, on the same machine. Its contract says so.
- The demo fetches more than one fetch takes: it fetches until nothing is left to come.
- A thread of one email of ours is not in the demo: saras does not keep what the mailbox sent to nobody it holds an email of.
- On the development stack, the mailbox holds the conversations after `emb run demo` until it is put back, which the operations suite asks before each case.
- A demo already set up holds the twenty emails only, until it is started over.

## What would reverse it

Suites that need threads of these shapes themselves: the conversations would then belong to the mailbox, as a state a Background asks for, and the demo would take them from there.
