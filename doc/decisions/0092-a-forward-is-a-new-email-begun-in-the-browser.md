# 0092 — A forward is a new email, begun in the browser

> **Amended by [0153](0153-a-forward-takes-its-files-from-the-mailbox.md)**: the files of a forward are read from the mailbox by the server, not by the browser, and a file that does not come says why.

## Context

The product owner wants to forward an email from saras: to a colleague who is not a member, to an accountant, to a supplier. A member could write a new email ([0072](0072-a-member-writes-an-email-that-answers-none.md)) and attach files to it ([0073](0073-a-file-waits-in-saras-until-what-it-goes-with-left.md)), but had to copy the text of the email by hand and download its files to give them again. saras keeps the text of an email and the description of its files, never their content: a file is read again from the mailbox when it is opened (ReadAttachedFile).

## Decision

**Forward, on an email unfolded, begins a new email on the board it is read from, and opens it.** Its subject is the email's after `Fwd:`, unless it says it forwards already; its text is an empty line to write in, then the email under a line that says it was forwarded, with who wrote it, when, about what and to whom, then its text, quoted; its files are the email's. Nobody is written to yet.

- **The browser begins it with the operations there are.** It keeps the new email as a draft (SaveNewEmailAsDraft), then reads each file of the email again from its mailbox (ReadAttachedFile) and attaches it (AttachFileToNewEmail), one after the other, as a member attaches theirs. No operation is added, nor a table, nor a column.
- **It is an email of its own**, which begins a thread of its own once it left, where the board says, as New email does ([0075](0075-a-new-email-is-written-on-the-board-one-looks-at.md)); it leaves from the mailbox the email is in, when the member may write from it.
- **What is quoted is its text, not its HTML.** The editor of a reply keeps few elements ([`web/ui/sanitize.ts`](../../software/saras/web/ui/sanitize.ts)), and what it would keep of a page laid out with tables is not the page.
- **A file that does not come is named, and the forward opens without it**: one the mailbox no longer gives, one past the retention, one more than a message carries. The member forwards the rest, or attaches it by hand.
- **Every email may be forwarded, ours too**, in every step: it is not a reply, and the board does not need to let one be written.

## Alternatives

- **Generalise the new email**, which is what this is: a forward is a new email that begins with something written and files attached. Nothing that a new email cannot do is asked.
- **An operation ForwardEmail, on the server**, which reads the files from the mailbox and keeps them with the draft in one call. Rejected for now: it would be a second way of attaching a file, specified and tested again, for files that the member's browser may already read; and its call would hold the request while every file is read, where the browser says each as it comes. It is the way if the files of a forward should not pass through the browser, or a forward must happen where no browser is (a rule).
- **A forward as a reply, in the thread**, which would keep the forwarded email with the conversation it belongs to. Rejected: a reply goes to who wrote, a forward to someone else; the thread would show an email to a third person as an answer, and the turn of the conversation would change with it ([us and them](../7-us-and-them.md)).
- **The HTML of the email, forwarded as it was written.** Rejected for now: the editor cannot hold it, and an HTML part kept apart from what the member edits would be a second body for a new email.
- **`TR:` in French.** Rejected: the subject is read by whoever receives it, in their language; `Fwd:` is what most mail clients write and read, and a sorting line knows both ([0089](0089-a-sorting-line-may-speak-of-the-subject.md)).

## Consequences

- US-38 says Forward. Nothing changes in the specification of the operations, the schema, the demo or the seeds: a forward is, to the server, a new email with files.
- A file forwarded passes through the browser, as one opened does, and waits in saras as one attached does, until the new email left or was discarded ([0073](0073-a-file-waits-in-saras-until-what-it-goes-with-left.md)).
- What the head of the forwarded email says is in the language of the member who forwards it (`public/i18n/*/forward.json`).

## What would reverse it

Forwards of large files that the browser of a phone fails to carry, or a wish to forward by a rule; either is when ForwardEmail becomes an operation of the server. Members who ask for the layout of the email forwarded, often enough, is when the HTML is forwarded too.
