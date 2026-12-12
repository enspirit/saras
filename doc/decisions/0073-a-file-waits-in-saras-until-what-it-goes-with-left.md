# 0073 — A file waits in saras until what it goes with left

## Context

A reply carried no file: who had to send a quote or a signed form left for their mail client. A new email ([0072](0072-a-member-writes-an-email-that-answers-none.md)) has the same need.

saras keeps the content of no file. Of one received it keeps a name, a type and a size, and reads it from the mailbox when it is opened; the privacy stories say so. A file to send is another matter: it comes from the member's machine, and what is written waits in saras, as a draft then for the ten seconds a send can be taken back ([0045](0045-a-draft-waits-in-saras.md), [0060](0060-a-reply-sent-waits-ten-seconds-and-can-be-taken-back.md)). The file has to wait somewhere for that long.

## Decision

**A file attached to what a member writes waits in saras, whole, until that left or was discarded, and nothing is kept of its content after that.**

- **Attach, in the actions of the reply area and of a new email**, beside Send: one or several files are chosen, and each is a chip under the text, with its size and a cross that takes it away. A file is given to the server when it is chosen: nothing waits in the browser.
- **Four operations**, each specified: AttachFileToReply and RemoveFileFromReply, in `replying`; AttachFileToNewEmail and RemoveFileFromNewEmail, in `composing`. A file is given in base64, in JSON as everything is, so that the barrier against forged forms holds for it too: the two routes that take one read a larger body, and no other does.
- **A file is held by what it will leave with, not by a draft.** For a reply, by the email it answers: whoever may use the mailbox finds it, as they find the draft. For a new email, by its writer in their organisation, and theirs alone. So a file is attached before anything is written.
- **With a file waiting, what is written is a draft whatever it says**: emptying the text no longer ends it. Send still asks for a text.
- **A message carries 15 MB of files at most, all together, and twenty files.** It is what the mail hosts take once the files are encoded (25 MB at Google).
- **The files leave with the message**, as attachments: over SMTP and at Gmail in the message itself, at Microsoft added to the draft Graph sends. The email kept for what left says the name, type and size of each, as it does of a file received, and the files are forgotten in the transaction that keeps it.
- **They go with what they waited for otherwise**: DiscardDraft and DiscardNewEmail drop them; those of a reply nobody sent go past retention, as its draft does, and so do those of a new email, with its draft when it is that old; those of an email or of a member that is deleted go with it, and those of a new email with the membership it was written in, when the person stays a member elsewhere.
- **Nothing of a file is sent to the AI**, whatever help is asked for the reply, and no log names one.

## Alternatives

- **Keep the files in the browser until Send.** Rejected: a draft resumed from another screen, or by a colleague, would have lost them without saying so, and the ten seconds are the server's to count.
- **File the draft, with its files, in the mailbox's Drafts.** Rejected as in [0045](0045-a-draft-waits-in-saras.md): three hosts, three ways, and a draft saras cannot take back.
- **A multipart upload.** Not taken: it is the one request that would not be JSON, which is what keeps a form of another site from writing here. Base64 costs a third more on the wire, for files of a few megabytes.
- **Files kept on a disk or in an object store.** Not taken: several servers share one database and nothing else, and a file waits for minutes or days, not for good. It is what to do if files grow large.
- **A link to the file instead of the file.** Rejected: saras would host what it sends, for as long as the link is good.

## Consequences

- US-30 and US-38 say it, and US-71 that the content of a file waits until it left; the README's limitation goes.
- Migration 0030 adds `files_to_send`. A server of the previous version sends a reply without the files that wait for it, and leaves them waiting: both versions do not run together for longer than a deployment.
- The content of a file is in the database, and so in its backups, for as long as it waits.
- At Microsoft a file over 3 MB is refused by Graph as it is attached: the message is then a draft again, which says that the mailbox did not send it. Graph was run against no host.
- A file of an email saras sent does not open from its name: nothing of it was kept, and the email kept is not the mailbox's copy.
- Undoing *Discard draft* brings the text back, and not the files.
- A reply that is leaving shows its text and not its files; a new email that is leaving says how many it carries.
- Images are not set in the text: a picture is a file attached.

## What would reverse it

Files that weigh on the database, by their size or because drafts with files pile up: then they are kept elsewhere, by reference, and only their description here. Or members who expect the files of a reply the mailbox shows in its own Drafts: then the draft is the mailbox's, and 0045 is what is reversed.
