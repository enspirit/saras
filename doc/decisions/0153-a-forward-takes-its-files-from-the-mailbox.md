# 0153 — A forward takes its files from the mailbox

> **Amends [0092](0092-a-forward-is-a-new-email-begun-in-the-browser.md)**, where the browser read each file of a forward and gave it again.

## Context

The product owner forwards invoices, a PDF each, from a Gmail mailbox to the address of an accounting tool. saras opened the forward and said that the file could not be attached, and nothing else. A forward read each file in the browser (ReadAttachedFile), turned its bytes into base64 there, and gave them back to the server (AttachFileToNewEmail): two trips of every byte through the member's connection, and any failure on the way, of the mailbox, of the network or of the browser, ended in the same sentence, which named the file and not why. Decision 0092 named the way out: an operation of the server that reads the files from the mailbox, when the files of a forward should not pass through the browser, or a forward must happen where no browser is.

## Decision

**AttachFileToNewEmail takes a file of an email, by its place among that email's files, as it takes one given in base64: the server reads it again from the mailbox the email is in, and keeps it with the new email.**

- **The browser attaches each file of a forward by its place**, one after the other, as it did: it says each as it comes, and a file that does not come is named with the reason the server gave: the mailbox no longer has it, its content is past the retention, this kind of mailbox does not give its files, the mailbox failed to answer, or a message cannot carry it.
- **What may be read is what ReadAttachedFile shows**: an email the member may see, not past the retention, in a mailbox that gives its files. Both ask the same function (`domain/emails/attached-file.ts`), and refuse with the same codes.
- **The operation takes its transactions itself** (`within_call`): it holds none while the mailbox answers, then keeps the file in one, with the clauses it had.
- **Its name is the one the mailbox gives**, else the one the email lists; its type is the mailbox's.

## Alternatives

- **Generalise AttachFileToNewEmail**, which is what this is: a file of a forward is a file attached to a new email, from somewhere else. Its clauses, its limits, its table and its route are those of every file.
- **An operation ForwardEmail**, as 0092 sketched: the draft and every file in one call. Rejected: it would be a second way of attaching a file and of keeping a draft, and its call would hold the request while every file is read, where one call per file says each as it comes.
- **Keep the browser's trip, and say why it failed.** Rejected: the bytes would still go down and up the member's connection, which a phone does badly, and a forward by a rule, where no browser is, would need the server's way anyway.

## Consequences

- `FileGiven` takes `email` and `place`; AttachFileToNewEmail says the file of an email, and reaches the mailbox for it alone. Its transaction policy is `within_call`.
- The browser no longer reads a file's bytes (`web/api/emails.ts` lost `readAttachedFile`, `web/api.ts` its `apiBytes`); a chip of a file is still a link to ReadAttachedFile.
- `forward.fileLeft` says a file and why, in every language. US-38 says it.
- Nothing changes of the schema, the seeds or the demo. A server of the previous version answers a file given by its place as a file with no content: refused as empty, and named as not attached.

## What would reverse it

Mailboxes that answer so slowly that one request per file runs past what a proxy waits for: the file would then be read in the background, and the new email told when it is there.
