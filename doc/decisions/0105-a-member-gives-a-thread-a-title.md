# 0105 — A member gives a thread a title of their own

## Context

A conversation is titled by the subject of its first email, which its sender chose: *Re: question*, *Hello*, *Fwd: devis*, or a subject that no longer says what the conversation became. The product owner asked to rename a conversation in saras, so that a board says what each one is about. A thread already holds what members say of it: where it stands, and its values for the attributes of the organisation (decisions 0041, 0044).

## Decision

A thread has a **title**, none until a member gives one (`NameThread`, `PUT /api/emails/:id/title`): saras shows it in the place of the subject of its first email, on its card and at the top of its reading pane.

- **It is the members' alone.** No email changes, the subject a reply is written to stays the one of the email it answers, and nothing is told to the mailbox: renaming moves nothing.
- **A blank title takes it away**, and the subject is shown again. A title is trimmed, and holds 200 characters at most.
- **It is named through an email of the thread**, as a value is given (`SetEmailAttribute`): who may see the email may rename its thread.
- **Every email tells it**, as `title` beside `subject` (`EmailSummary`, `ThreadSummary`): none, while nobody gave one.

## Alternatives

- **Generalise the attributes**, the closest concept: what a member says of a thread. Rejected: an attribute is a list of values an administrator declares, chosen from, filtered and grouped on; a title is free text, one of a kind for each conversation, and would be an attribute of no list, which no board filters by.
- **Change the subject of the emails.** Rejected: an email is kept as it was received, and a reply must be written to the subject its recipient knows.
- **Keep the title in the browser.** Rejected: a conversation is shared by the members of a mailbox, and each would see their own name for it.

## Consequences

- The schema: `threads.title`, nullable (migration 0044). The previous version neither reads nor writes it.
- The specification: `NameThread` in `sorting`, and `title` in `EmailSummary` and `ThreadSummary`.
- Retention erases the content of an email, not its subject: a title, which says what a subject says, stays with its thread, and goes when the thread does.
- What sweeps a thread sweeps its title with it: the end of a mailbox, the deletion of an organisation. The demo and the seeds give none.

## What would reverse it

Members who want a title to be searched and filtered by as a value is, or a mail provider that lets saras rename a conversation in the mailbox itself, so that the title would better live there.
