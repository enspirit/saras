# 0056 — A reply has blind copies, and says in its head whether it answers them all

> **Completes [0055](0055-a-reply-is-a-row-of-its-thread.md)**: *Reply all* opened a reply addressed to everyone; whether it still was, and how to change one's mind, was a tick box among the recipients.

## Context

The recipients of a reply were two fields side by side, *To* and *Cc*, each half the width, and a tick box, *Reply to all*, after them. *Cc* took half the line of every reply, and most replies have nobody in copy. The tick box said the same as the button that had opened the reply, in another place and another shape, and it lied as soon as one address was removed by hand: still ticked, with one person less. And a reply could not be sent in blind copy at all, to a colleague or to the archive of a team, which every mail client can.

Three ways were drawn side by side before one was kept: lines opened when asked for; one sentence that unfolds into the fields; a switch in the head of the reply.

## Decision

- **The recipients are lines, one each over the whole width.** *To* is always there. **Cc** and **Bcc** are two quiet words at its end: a click opens the line with the member in it. A line that holds an address is always shown; a line emptied by hand stays open while the reply is (`RecipientLines`).
- **The head of the reply's row holds a switch, Reply · Reply all**, when the email went to others too, and nothing otherwise. It takes the place of the tick box, and stands where the thread says what is being written.
- **The switch only touches the people the email went to.** *Reply* takes them out of *To* and *Cc*, and closes a line left empty; *Reply all* puts back in copy those the reply lacks. An address typed by hand stays, and so does every blind copy.
- **The switch never says what the recipients do not.** *Reply all* is pressed when everyone the email went to gets the reply, *Reply* when none of them does, and neither when some do: the lines are then what says to whom.
- **Reply all never fills Bcc**, and nobody is put there by saras: a blind copy is typed by a member.
- **A blind copy leaves in the envelope, never in a header.** Over SMTP, the message handed to the server names nobody in blind copy; who gets one is told to the server beside it. Gmail's API reads its recipients in the message, so that message names them, and Gmail delivers it without the header; Microsoft Graph takes them as `bccRecipients`.
- **The members of the mailbox see whom they put in blind copy.** It is kept with the reply, draft or sent (`replies.bcc_json`), and with the reply kept as an email of its thread (`emails.bcc_json`, [0042](0042-a-sent-reply-is-an-email-of-its-thread.md)), whose line says *To … · Cc … · Bcc …*. The copy saras files in the *Sent* folder names them too, as a mail client's does; an email received names nobody there, unless its own copy does.
- **A blind copy is no recipient to answer to.** A reply goes to somebody first: one that goes to blind copies alone is refused, as one in copy alone is. And a blind copy is never told to the model: the prompt names who wrote and who was in copy, as before.

## Alternatives

- **One sentence, *To Dana, Cc Marta and Rui*, that unfolds into the fields.** Rejected: it reads well and hides the place where an address is typed; adding one person is two gestures, and the sentence must be written in every language for every count.
- **The switch alone, the fields as they were.** Rejected: *Cc* still takes half of every reply, and *Bcc* has no place.
- **Keep the tick box, in the head.** Rejected: a box has two states, and the recipients have three; it would be ticked, or not, on a reply that goes to some.
- **Bcc always shown.** Rejected: it is the rarest of the three, and a line that stays empty in nearly every reply is what *Cc* was.
- **Leave the Bcc header in what is handed to an SMTP server**, which removes it. Rejected: most do, none must; the envelope says it without the risk.

## Consequences

- *Cc* is one click away where it was a field in view. A reply opened with *Reply all* shows it filled.
- Where a host files the copy of what it sent by itself (Gmail over IMAP), that copy names nobody in blind copy: the host never saw the header. The email saras keeps of the reply does.
- A reply sent from a mail client and fetched from the *Sent* folder tells its blind copies as far as the mailbox's copy names them.
- The switch needs the head of a row to hold something else than a button: `ThreadMessage` takes a `control` in the place of its action.
- The seeds of the suites say nothing of blind copies, and need not: the column has a default.

## What would reverse it

Members who put the same address in blind copy of every reply: it would then be a setting of the mailbox, and the line a word that says so. Or a mail host that delivers a blind copy only when the header is there, which none of the three kinds of mailbox does.
