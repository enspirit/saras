# 0032 — A contested mailbox passes to who was let in to it, when the credentials held are refused or their organisation is the older

## Context

An address is a mailbox once on the installation ([decision 0030](0030-a-mailbox-is-connected-once-on-the-installation.md)). A mailbox held by the wrong organisation therefore stayed there until that organisation, or the operator, released it: a former supplier that never disconnected it, an organisation nobody signs in to any more, a password that changed and that only the new holder of the mailbox knows.

[The brief](../multi-organisation-brief.md) settled who gets a mailbox two claim: working credentials win over refused ones; when both work, the older organisation; when the credentials held cannot be tried, nothing changes hands; and what the loser kept is erased, not moved.

Building it showed what the brief had taken for granted. **The address of a mailbox reached by its servers is what the member typed.** Nothing ties it to the servers, the user and the password given beside it: the suite itself connects `me@corp.example` as the user `testuser`. Credentials that work are therefore proof of a mailbox, and not of that address. Held as the brief wrote it, the contest would let a member of an older organisation type the address of another organisation's mailbox, give the servers of any mailbox of their own, and have the other's disconnected, with everything kept from it erased.

## Decision

**ConnectMailbox contests a mailbox that somebody else holds only when the member was let in to the very mailbox held.**

| How the member connects | It is the mailbox held when |
| --- | --- |
| By sign-in at Google or Microsoft | Always: the host says whose mailbox it is. |
| By servers | The mailbox held is reached by its servers too, at the same incoming server and as the same user. The password that was just taken there is then that mailbox's. |

Anybody else is refused as before, `409 mailboxes.alreadyConnected`, and nothing is tried.

**A mailbox the member may already use is never contested.** Theirs, or a shared one of their organisation: it is renewed (RenewMailboxCredentials, ChangeMailboxServers), which keeps its emails, and connecting it again is refused whatever its credentials have become.

**The credentials held are then put to the test the member's just passed**, and what it shows decides:

| The credentials held | Outcome |
| --- | --- |
| Refused | The mailbox passes to the member's organisation. |
| Work, and the member's organisation is the older | The same. |
| Work, and the holder's organisation is the older, or of the same age | Refused, as before. |
| Cannot be tried | Refused; nothing changes hands. |

**Refused means that who was asked said so of the credentials, for good**: the incoming server answering no to the login, with no reason or one that is the credentials' (`AUTHENTICATIONFAILED`, `AUTHORIZATIONFAILED`, `EXPIRED`); the outgoing server refusing them with a permanent answer; a host taking back its lasting access (`invalid_grant`) or no longer taking what it gave (`401`). Everything else leaves them untried: no answer in time, a server that is down or moved, a refusal for now (`UNAVAILABLE`, a `4xx` of SMTP), TLS, our own client refused by a host. The decision is a pure one, on the kind of the failure and never on its words (`src/domain/computations/contest.ts`).

**One organisation is of the same age as itself**: a colleague's own mailbox, which the member may not use, passes when its credentials are refused and stays when they work.

**A mailbox that passes is disconnected where it was and connected anew, in one transaction.** Everything kept from it goes: its emails, their proposals, the record of their replies. The new one watches no folder and has fetched nothing. Who held it sees a mailbox disconnected, and is told nothing more. Several servers share the database: the mailbox is forgotten only while it holds the credentials that were tried, so that one renewed meanwhile stays, and of two members contesting it at once one is refused.

**Every refusal is the one there was**, `409 mailboxes.alreadyConnected`: the member is not told whether the mailbox was contested, nor what trying showed.

## Alternatives

- **The contest as the brief wrote it, for whoever gives credentials that work.** What is described above: it hands a mailbox, and the erasing of what was kept from it, to whoever types its address.
- **Proving the address**, by a message sent to it and found in the mailbox. It would make every connection by servers a round trip through the mail, and still prove only that the mailbox receives for that address, which an alias does too.
- **The same server, port and user.** A member who chose 143 where the holder chose 993 reaches the same mailbox. The port is how a server is reached, not which mailbox it is.
- **Trying the credentials held at the member's servers**, which were just seen to answer, when those held no longer do. It would settle a holder whose provider moved; and it would send a password to a server its holder never named.
- **Contesting a mailbox the member may use.** Connecting it again would erase its emails where renewing its access keeps them, for the same result.
- **Telling the incoming server alone.** A holder whose outgoing server refuses them still reads their mail; but they could not connect the mailbox today, and the member can.
- **Handing over what was kept.** Emails sorted by another organisation's rules, with proposals written by its key and its prompts: nothing of an organisation is reachable from another.
- **A key held for the time of the trial** (`db.hold`). The transaction decides it without one: a trial takes as long as a mail server takes to answer, and nothing needs to wait for it.

## Consequences

- A mailbox reached by its servers and held under another server name, another user, or by a sign-in at a host, is not contested by servers: it is released by who holds it, or by the operator, as before. So is one whose holder's server no longer answers.
- **An address is still claimed by typing it.** Whoever connects an address by servers of their own holds it on the installation, and its true owner is refused: by servers always, and by sign-in at its host unless the squatter's credentials are refused or their organisation is the younger. Only the operator settles it. This was so since decision 0030, and before it within one organisation.
- **The refusal of decision 0030 tells more than it argued.** It says that whoever is told that an address is connected could already read the mailbox. That holds for a sign-in at a host, and not for servers: a member of any organisation learns whether an address is connected on the installation by typing it beside any servers that let them in. It is listed for the product's owner in [the deviation candidates](../deviation-candidates.md).
- Trying takes as long as the servers held take to answer, half a minute at most each: the member waits for it.
- The failures of a mail host now carry their kind (`status`, `code`), which the log of a mailbox not fetched tells too.
- While an upgrade is under way, a server of the version before refuses every contest, as it did.

## What would reverse it

An address that is proven when a mailbox is connected by its servers: the contest would then be the brief's, for whoever proves it. Or a product owner for whom an organisation's emails outweigh the mailbox's holder: what was kept would be put aside for a time rather than erased.
