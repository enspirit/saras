# Security

Two parts. The first is how to run saras so that it keeps its promises: the deployment it relies
on, the settings, the checks. Each requirement there says what it protects against, so the
weaknesses that a correct deployment does not have are explained where they are avoided, not
listed apart. The second part is what remains even when every requirement is met. It is the part
to read.

The guarantees that do not depend on a setting (zero retention towards language models, TLS towards
mail servers, sealing of credentials with `APP_SECRET`, no secret or mail in a log) are in the
[README](../README.md) and in [`CLAUDE.md`](../CLAUDE.md). No configuration turns them off.

To report a weakness, open an issue on the repository.

## 1. Running saras safely

### The deployment

**One reverse proxy in front, and nothing else reaches saras.** The proxy terminates TLS and appends
the address of each connection to `X-Forwarded-For` (the usual behaviour of an ingress controller,
`proxy_add_x_forwarded_for`). saras takes the client's address from that header, one hop back
(`software/saras/src/tooling/http/server.ts`). A cloud load balancer in front of the ingress is
a hop too: it must hand the client's address on with the PROXY protocol, and the ingress must read
it. Otherwise the ingress sees the load balancer's address, every client shares one origin, and
the brake locks everyone out together.

*If skipped:* a client that reaches saras directly, or through a proxy that passes its own
`X-Forwarded-For` on, chooses its address. Each request then gets a new origin, and the limit of ten
wrong guesses per origin never applies: passwords and second-factor codes can be guessed without
limit.

**One replica per guess budget.** Several replicas on one PostgreSQL server work for migrations,
fetching and sending, which the database decides. The count of wrong guesses is kept in each
replica's memory.

*If skipped:* the budget is the number of replicas times ten per origin, and a restart clears it.

**A private database.** It holds the password hashes, the session tokens in hashed form, the sealed
mailbox credentials and second-factor secrets, and all the mail. Whoever reads it reads the mail.
Back it up with the same care.

**`APP_SECRET`: 32 characters at least, kept apart from the backups.** It seals every credential
saras stores: mailbox passwords, OAuth tokens, each member's second-factor secret. A dump of the
database without it gives none of them; with it, all of them. Changing it makes every sealed secret
unreadable.

### Settings

| Setting | Default | For a real installation | If skipped |
| --- | --- | --- | --- |
| `BASE_URL` | empty | `https://` and the public address | Cookies are `Secure` only when it starts with `https://`. |
| `MFA_ENABLED` | `false` | `true` | A password alone opens a session. Switch it on once every member has set up a second factor (see below). |
| `ALLOW_SIGNUP` | `false` | `false`, unless anyone may create an organisation | Anyone can test which addresses have an account. |
| `APP_SECRET` | none | 32 characters at least, random, never changed | Nothing starts: the server refuses it. |
| `SOFTWARE_TOKEN` | empty | Empty. It exists for the operations suite, on its test stack | Empty: no `/api/software` route answers. Set: its holder can fetch any mailbox and run every job, in every organisation. |
| `SMTP_URL` | empty | `smtps://`, or a server that offers STARTTLS | Reset letters, which carry a link that changes a password, may travel in clear. Empty: an administrator gives reset links instead. |
| `LOG_LEVEL` | `info` | Any level | No level logs a password, a key, a cookie, an address or the content of a mail. |
| `RETENTION_DAYS` | `30` | As your policy requires | Email content is erased past it. |

Setting the second factor: before `MFA_ENABLED=true`, have every member sign in once, then check the
overview, which shows per member whether a second factor is set up. Until a member has one, the
window in [the second-factor window](#the-second-factor-window) is open for them.

The complete list of settings is `software/saras/env/base.env`. Keep secrets out of version control:
`SMTP_URL`, `OPENROUTER_API_KEY` and the OAuth client secrets carry some.

### Who does what

- **Administrators** of an organisation invite members, reset a member's password (by giving a link)
  and reset a member's second factor. Each acts on a member of that organisation alone.
- **Operators** of the installation are people marked so in the database. They see an overview of
  organisations and members (names, roles, counts, whether a second factor is set up), not mail.
  Mark as few as possible.
- **Members** see the mailboxes they connected and the shared ones of their organisation. A personal
  mailbox is seen by its owner alone, and by no administrator.

### Checks

Before opening the installation to members:

1. `BASE_URL` is `https://`, and a sign-in's `Set-Cookie` carries `Secure`.
2. `MFA_ENABLED=true`, and every administrator has set up a second factor before anyone else is
   invited.
3. `ALLOW_SIGNUP` is `false`, unless you chose otherwise.
4. The brake sees the real client, and per origin, not for everyone. From outside the cluster, send
   ten wrong passwords to an existing address from one machine. Then, from a second machine, send one
   wrong password to the same address: it must get the wrong-password answer, not "too many attempts".
   If the second machine is refused, every client shares one origin, and the proxy is wrong: fix it
   first. The first check alone (an eleventh refusal) passes in that case too, so it proves nothing.
5. A reset letter arrives, and its link opens the page to choose a password.
6. `SOFTWARE_TOKEN` is empty, and appears in no log or manifest.

## 2. What remains when the deployment is right

These weaknesses are in the code. Following section 1 does not remove them. They are listed in order
of importance. Each says what it allows, and what an operator can do about it.

### R1. Passwords can be guessed from many origins

The brake allows ten wrong guesses per origin in fifteen minutes. It counts per origin, not per
account: an attacker with many addresses gets ten tries from each, against the same account. The
password is the only factor when `MFA_ENABLED` is `false`, and a password of ten characters is the
only requirement on it.

*Manage it:* `MFA_ENABLED=true`, so a guessed password is not enough; long passwords, for instance
from a manager. *Fix:* a second count per account, with its own window and lock-out, kept in the
database.

### R2. Sign-in reveals which addresses are members

For an address with no member, sign-in refuses before it computes the password hash. The answer is
the same message, but a member's address takes the time of a scrypt check and an unknown one does not.
A visitor who measures the time learns which addresses are members. Not measured yet on a stack.

*Manage it:* nothing short of the fix; the brake slows the measuring down, it does not stop it.
*Fix:* always run a password check, against a fixed dummy hash for an unknown address.

### R3. A session lasts thirty days

A session has no idle timeout: it lasts thirty days from sign-in, on the browser that holds its
cookie. Changing a password closes the member's other sessions; a reset closes all of them; leaving
an organisation closes the sessions that act there. Signing out closes one.

*Manage it:* sign out on shared computers; change the password after a suspected theft. *Fix:* an
idle timeout, and a shorter maximum for administrators.

### R4. The software's token is all-powerful

`SOFTWARE_TOKEN`, when set, lets its holder fetch any mailbox, erase any email past retention and
expire any session, in every organisation. The comparison is in constant time, but nothing limits
what the holder asks for.

*Manage it:* leave it empty in production; only the operations suite's test stack sets it. Keep it out
of logs and manifests, and rotate it when a person who knew it leaves. *Fix:* a token per job.

### R5. Invitations tell the holder whether the address has an account

`CheckInvitation` tells whoever holds a live invitation link whether the invited address is known.
The specification asks for it, since the holder is the person invited. It discloses a fact about an
account to someone who holds only a link.

*Manage it:* send links only to the people they are for. They last `INVITATION_DAYS`, seven by default.

### R6. An administrator learns of a member's other organisations

When an administrator resets a member's access, the refusal says that the member belongs to another
organisation (`members.memberElsewhere`). The operator's overview shows the same memberships.

*Manage it:* nothing; this is a choice of the specification. Keep the operators few.

### R7. OAuth failures put their message in the redirect URL

When a mailbox sign-in at Google or Microsoft fails with an error that is not a refusal, the message
goes into the query of the page the member lands on. The content of these messages was not reviewed.

*Manage it:* nothing beyond not sharing the address of the page a failed mailbox connection leaves
you on. *Fix:* give the member a code only, as the other failures do.

### R8. An AI agent reads what strangers write

Where an organisation allows it, a member gives an AI agent a key to one board
([decision 0160](decisions/0160-an-ai-agent-reads-one-board-with-a-key-of-its-own.md)). The content of that
board then goes to the agent's provider, without the zero-retention clause saras puts on its own
requests. And an email, or a file, may be written to have the agent do something: with its key it can
only propose replies on that board and set the values the key names, but on its own machine it can do
what it is let do there. Whoever holds the key reads the board until it expires or is revoked; a
password changed does not end it. A key asks the same routes as a member, and what it may do is said in one place: a route is shut to
it unless it is let through, and what is read for it is kept to its board
([decision 0161](decisions/0161-one-api-and-permissions-say-who-may-do-what.md)). An email of the board is told
it as to a member, with the draft being written and who got a blind copy of what the mailbox sent.

*Manage it:* leave it off where it is not needed; make a board that holds only what the agent needs,
and a key of a few days; run the agent in a container, without other credentials and with little
network, above all when it opens files; check its provider's retention. *Fix:* none on this side for
what an agent does elsewhere.

## The second-factor window

When `MFA_ENABLED` is switched on, a member without a second factor is given a secret at their next
sign-in, which asks for the password only. Whoever holds the password can sign in first, make the
secret theirs, and lock the owner out until an administrator resets the second factor. Section 1
closes the window for the members who exist at the switch: each sets up a factor before it. A member
who joins afterwards is in the window from their password to their first code, which is one sitting.
