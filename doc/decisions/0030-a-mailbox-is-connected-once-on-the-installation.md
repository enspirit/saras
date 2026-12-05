# 0030 — A mailbox is connected once on the installation, and known by its address alone

## Context

A person will come to belong to several organisations, and to look across them ([the brief](../multi-organisation-brief.md)). An email takes its attributes, its rules, its prompts, its key and its way of writing from the organisation of its mailbox: a mailbox held by two organisations would give one email two of each, and one person two copies of it on the same board.

Until now an address was connected once per organisation and per way of reaching it (`accounts_identity (org_id, kind, email)`). Two organisations could hold the same mailbox, each fetching it; and one organisation could hold it twice, by its servers and by a sign-in at Google or Microsoft, which fetched its emails twice ([deviation 3](../2-deviations.md)).

## Decision

**An address is a mailbox once**, across the installation, whatever its kind: IMAP, Google, Microsoft. It lives in exactly one organisation. The schema holds it, with a unique index on `accounts (email)`; **ConnectMailbox** refuses an address somebody has with `409 mailboxes.alreadyConnected`, the status and the code the same organisation already got.

**The refusal tells that somebody has the address**, here or in another organisation, and not who. It is given only once the credentials were seen to work: whoever is told could already read the mailbox. A wrong password is answered as before, that the server did not let us in.

**No database is known to hold an address twice.** The migration assumes it: on one that does, the index cannot be made, the migration is taken back whole and the server does not start. The address PostgreSQL names in the detail of its error is not repeated in what the server says of the failure, which is logged.

## Alternatives

- **The address and its kind.** What the index said, less the organisation. The same mailbox reached two ways is the same emails fetched twice: the kind is how a mailbox is reached, not which one it is.
- **Keep one mailbox per organisation, and let a board across organisations drop the copies.** Each copy would have its own status, its own attributes and its own reply: nothing says which one a person acting on the board acts on.
- **Refuse without saying why**, as a connection that failed. The member would try again for ever. Since the credentials worked, nothing is revealed to somebody who could not find it out by opening the mailbox.
- **A migration that settles duplicates itself**, keeping the older organisation's. It would erase what an organisation kept, at an upgrade, with nobody asked.

## Consequences

- A mailbox held by the wrong organisation is released by that organisation (**DisconnectMailbox**), or by the operator, where it does not pass to who contests it ([decision 0032](0032-a-contested-mailbox-passes-to-who-proves-it.md)).
- A member who cannot see a colleague's own mailbox is told the same when they ask for its address: connected, here or in another organisation.
- While an upgrade is under way, a server of the version before looks for the address in its own organisation only, meets the index, and answers `500` where `409` is due.
- An operator who upgrades a database holding an address twice sees the server stop at start, naming the migration. One of the two mailboxes is to be disconnected first.

## What would reverse it

An organisation that must hold a mailbox another already has, both for good: a shared support address of two legal entities, say. The answer would then be a mailbox shared between organisations, with one of them owning its emails, and not two copies of it.
