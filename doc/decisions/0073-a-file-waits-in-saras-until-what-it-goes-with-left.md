# 0073 — A file waits in saras until what it goes with left

## Context

A reply carried no file: who had to send a quote or a signed form left for their mail client. A new email ([0072](0072-a-member-writes-an-email-that-answers-none.md)) has the same need.

saras keeps the content of no file. Of one received it keeps a name, a type and a size, and reads it from the mailbox when it is opened; the privacy stories say so. A file to send is another matter: it comes from the member's machine, and what is written waits in saras, as a draft then for the seven seconds a send can be taken back ([0045](0045-a-draft-waits-in-saras.md), [0060](0060-a-reply-sent-waits-seven-seconds-and-can-be-taken-back.md)). The file has to wait somewhere for that long.

## Decision

**A file attached to what a member writes waits in saras, whole, until that left or was discarded, and nothing is kept of its content after that.**

- **Attach, in the actions of the reply area and of a new email**, beside Send: one or several files are chosen, and each is a chip under the text, with its size and a cross that takes it away. A file is given to the server when it is chosen: nothing waits in the browser.
- **Four operations**, each specified: AttachFileToReply and RemoveFileFromReply, in `replying`; AttachFileToNewEmail and RemoveFileFromNewEmail, in `composing`. A file is given in base64, in JSON as everything is, so that the barrier against forged forms holds for it too: the two routes that take one read a larger body, and no other does.
- **A file is held by the draft it will leave with**, the row of `replies` that is the reply or the new email ([0078](0078-what-a-member-writes-is-kept-in-one-table.md)). So whoever may use the mailbox finds the files of a reply, as they find its draft, and those of a new email are its writer's alone. A file may be attached before anything is written: a draft is then begun for it, with nothing written, addressed as a reply is, or from the first mailbox the member may use, which the interface then says again as the member has it.
- **With a file waiting, what is written is a draft whatever it says**: emptying the text no longer ends it. Send still asks for a text.
- **A message carries 25 MB of files at most, all together, and twenty files.** It is what Gmail and Microsoft 365 take: a message of 35 MB once its files are encoded, which is what the upload address of Gmail accepts and the default of Exchange Online. The button says the limit, the files say how much of it they weigh, and files that would pass it are refused before they are read, with how much room is left.
- **A mail server that takes less refuses the message as it is sent.** It is then a draft again, with its files, which says that the mailbox refused it as too large and to remove one (552 of a mail server, 413 of a host). saras does not ask a server its limit beforehand.
- **The files leave with the message**, as attachments, the way each host documents for a message that weighs something. Over SMTP, in the message itself. At Gmail, in the message itself, handed in bytes to its upload address (`/upload/gmail/v1/users/me/messages/send`, 35 MB), not as text in JSON, which stays the way of a message without files. At Microsoft, added to the draft Graph sends: a file under 3 MB in one request, a larger one by an upload session, in pieces of 4 MB at most put at the address Graph gives; a draft that could not be completed is taken out of the mailbox again. The email kept for what left says the name, type and size of each, as it does of a file received, and the files are forgotten in the transaction that keeps it.
- **They go with what they waited for otherwise**: DiscardDraft and DiscardNewEmail drop them; past retention, at the end of a membership or when an email or a person is deleted, they go with their draft, by the database: no file outlives the row that holds it.
- **Nothing of a file is sent to the AI**, whatever help is asked for the reply, and no log names one.

## Alternatives

- **Keep the files in the browser until Send.** Rejected: a draft resumed from another screen, or by a colleague, would have lost them without saying so, and the seven seconds are the server's to count.
- **File the draft, with its files, in the mailbox's Drafts.** Rejected as in [0045](0045-a-draft-waits-in-saras.md): three hosts, three ways, and a draft saras cannot take back.
- **A multipart upload from the browser.** Not taken: it is the one request that would not be JSON, which is what keeps a form of another site from writing here. Base64 costs a third more on the wire and in the database, which 25 MB still bears.
- **Files kept on a disk or in an object store.** Not taken: several servers share one database and nothing else, and a file waits for minutes or days, not for good. It is what to do if files grow large.
- **A link to the file instead of the file.** Rejected: saras would host what it sends, for as long as the link is good.

## Consequences

- US-30 and US-38 say it, and US-71 that the content of a file waits until it left; the README's limitation goes.
- Migration 0030 adds `files_to_send`. A server of the previous version sends a reply without the files that wait for it, and leaves them waiting: both versions do not run together for longer than a deployment.
- The two routes that take a file read a body of 34 MB, from a member who is signed in only. What stands before saras must let it through: an ingress controller often takes 1 MB unless told otherwise ([the chart](../../world/chart/README.md)).
- The content of a file is in the database, and so in its backups, for as long as it waits.
- The upload to Gmail and the upload sessions of Graph are written from their documentation and held by tests against stand-ins that answer as it says (`test/unit/files-leave-by-the-hosts.test.ts`): neither was run against Google or Microsoft. A first message with a file from each kind of mailbox is to be sent on the QA stack before this is relied on.
- A refusal for size that a host words otherwise than by 413 says only that the mailbox did not send the message.
- A file of an email saras sent does not open from its name: nothing of it was kept, and the email kept is not the mailbox's copy.
- Undoing *Discard draft* brings the text back, and not the files.
- A reply that is leaving shows its text and not its files; a new email that is leaving says how many it carries.
- Images are not set in the text: a picture is a file attached.

## What would reverse it

Files that weigh on the database, by their size or because drafts with files pile up: then they are kept elsewhere, by reference, and only their description here. Or members who expect the files of a reply the mailbox shows in its own Drafts: then the draft is the mailbox's, and 0045 is what is reversed.
