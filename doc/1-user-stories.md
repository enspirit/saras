# saras — user stories

One story per feature the application has today, written from the code (`web/pages/`, `src/tooling/http/`, `src/domain/mailboxes/fetch-mailbox.ts`, `src/domain/sorting/`) and the README. Each story lists the behaviour as built, so it can be used as an acceptance checklist.

How the screens are designed and built is in [the design document](4-design.md).

## Who uses saras

| Persona | Who they are | What they do here |
| --- | --- | --- |
| **Member** | Someone who answers email for a living: consultant, office manager, support agent. Not technical. | Works through the emails waiting for a reply, writes or lets the AI draft, reviews, sends. |
| **Administrator** | A member who also runs the organisation's account. The person who signed up, plus whoever they appoint. | Invites colleagues, connects shared mailboxes, writes the prompts, sets the organisation's AI settings. |
| **Invited person** | A colleague who received an invitation link. | Chooses a password and becomes a member. |
| **Operator** | Whoever hosts the installation (often the administrator of a single organisation; sometimes an IT provider hosting several). | Deploys, configures the environment, applies the brand. Works in files, not in the interface. |

## Index

| Area | Stories |
| --- | --- |
| [A. Access and organisation](#a-access-and-organisation) | US-01 – US-09, US-0A – US-0E |
| [J. Boards and attributes](#j-boards) | US-90 – US-97, US-9A |
| [B. Mailboxes](#b-mailboxes) | US-10 – US-18 |
| [C. Sorting and the five boxes](#c-sorting-and-the-five-boxes) | US-20 – US-29, US-2A |
| [D. Writing and sending a reply](#d-writing-and-sending-a-reply) | US-30 – US-41 |
| [E. Prompts](#e-prompts) | US-50 – US-54 |
| [F. Settings](#f-settings) | US-60 – US-69 |
| [G. Privacy guarantees](#g-privacy-guarantees) | US-70 – US-74 |
| [H. Installation, brand and languages](#h-installation-brand-and-languages) | US-80 – US-86 |

---

## A. Access and organisation

### US-01 — Create an organisation
**As** the first person of a team, **I want** to sign up with my organisation's name, my email and a password, **so that** my team has its own private space and I can administer it.

- Signing up creates the organisation and makes me its administrator.
- I may give my name, which the other members then see in place of my address.
- An empty installation always accepts its first sign-up, and says so on the sign-in page; afterwards sign-up is open only if the operator allows it (`ALLOW_SIGNUP`).
- The password has at least 10 characters. An address has one account, whatever the number of organisations it is a member of: somebody who has one starts another organisation from their settings (US-0D).
- One default prompt is created in my language (US-51), and I am taken through getting started (US-08), which begins with what bothers me about email.

### US-08 — Be taken through getting started
**As** someone who just created an organisation, **I want** to be led from sign-up to a first email, **so that** I am ready in a few minutes without looking for the right pages.

- The path is shown at the top of each of its screens: say what bothers me about email (an administrator, alone or in a team, ticking all that apply; then see the workflow, the attributes, the rules and the ready replies proposed for it, change them and have them applied: [decision 0137](decisions/0137-an-organisation-is-furnished-from-what-bothers-its-founder.md); with the type of an email I get two boards, my work and what is set aside: [decision 0144](decisions/0144-a-furnishing-gives-the-work-and-what-is-set-aside.md)), connect a mailbox, choose the folder.
- As an administrator I arrive on the board with my conversations placed: what the rules put away, then, of what is read, the conversations where we wrote last in their camp and those where they did in ours; what is unread is to sort ([decision 0142](decisions/0142-getting-started-places-conversations-by-who-wrote-last.md)). That placing happens once: what arrives afterwards is to sort.
- It ends on the board of every step, my conversations on it once the first fetch is done, those a rule spoke of already where it put them. It asks for no key of the AI, shows no prompt and asks nothing about writing: each is in **Settings** and **Prompts**, for when I want it.
- An invited member only connects a mailbox and chooses its folder, and arrives on the first email to sort, open, with a line saying what to do with it: reply to it, or say where it stands.
- Every step can be left; what it sets stays reachable in **Mailboxes**, **Prompts** and **Settings**.

### US-02 — Sign in and sign out
**As** a member, **I want** to sign in with my email and password and sign out when I am done, **so that** only I reach my mailboxes.

- Wrong credentials give one message that does not say which of the two is wrong; repeated attempts are rate-limited.
- A lost session returns to the sign-in page from any screen.
- A member of several organisations arrives in the one they last chose to work in (US-0C).
- When sign-up is closed, the page tells newcomers to ask their administrator for an invitation.
- There is no password reset and no two-factor authentication (known limitation).

### US-09 — Sign in with a second factor
**As** a member of an installation that requires it, **I want** to confirm my sign-in with a code from an app on my phone, **so that** my password alone does not open my organisation's mail.

- The operator turns it on for everyone (`MFA_ENABLED=true`); there is then no session on a password alone, including right after creating an organisation or accepting an invitation.
- The first time, I scan a QR code in an authenticator app (or type its key), confirm with a code, and am shown eight recovery codes once.
- Afterwards I am asked for the app's six-digit code. A code is good once; a recovery code replaces it, once each.
- A wrong code counts towards the lock-out of US-02. A sign-in left waiting for ten minutes starts again with the password.
- If I lose my app and my recovery codes, an administrator resets my second factor from **Users**: I am signed out everywhere and set a new one up at my next sign-in.

### US-0A — Replace a lost password
**As** a member who lost their password, **I want** a link to choose a new one, **so that** I am not locked out.

- **Forgot your password?** on the sign-in page. Where the server has outgoing mail of its own (`SMTP_URL`, `MAIL_FROM`), I give my address and am sent a link; the page says the same whether the address has an account or not.
- Where it has none, the page tells me to ask an administrator, who creates the link from **Users** (key button) and hands it to me.
- An administrator creates no link for somebody who is also a member of another organisation: their password opens more than this one, and only they replace it.
- The link is good once, for an hour. Choosing the new password signs me out everywhere; I then sign in with it, second factor included where required.
- On every password field of the sign-in, sign-up, invitation and new-password pages, an eye shows what I typed.

### US-03 — Invite a colleague
**As** an administrator, **I want** to create an invitation link for a colleague's address, with a role, **so that** they can join my organisation without my choosing their password.

- I enter an address and a role (User or Administrator) and get a one-time link, valid for `INVITATION_DAYS` days (7 by default).
- The link is shown once, with a Copy button; I pass it on myself, because saras has no outgoing mailbox of its own.
- Only a hash of the link is stored. Inviting the same address again invalidates the earlier link.
- A member of my organisation cannot be invited again. Somebody who has an account in another organisation is invited as anyone else, and joins with it (US-0B): nothing tells me which of the two it is.

### US-04 — Accept an invitation
**As** an invited person, **I want** to open my link, give my name and choose a password, **so that** joining takes a few seconds.

- The page names the organisation and shows my address, which I cannot change.
- An invalid or expired link says so and offers the way to the sign-in page.
- After accepting I am signed in, on **Mailboxes**, and the token is gone from the address bar.
- If my address already has an account, I am asked for no name and no password: I join with the account I have (US-0B).

### US-05 — Follow and revoke pending invitations
**As** an administrator, **I want** to see the invitations that were not accepted yet, with their role and expiry, and revoke one, **so that** no forgotten link stays usable.

- Each pending invitation shows the address, the role, and when it expires or that it has expired.
- Revoke removes it at once.

### US-06 — Appoint and remove administrators
**As** an administrator, **I want** to give or remove the administrator role, **so that** the organisation is not run by me alone.

- Each member is listed with their role, the date they joined and the number of personal mailboxes they connected.
- At least one administrator always remains; removing my own role takes effect immediately.

### US-07 — Remove a member
**As** an administrator, **I want** to remove a member from my organisation, **so that** someone who left no longer has access.

- A confirmation states the consequences: their personal mailboxes, emails and replies stored in saras are erased; the mailboxes themselves are untouched.
- The prompts and the shared mailboxes they created stay with the organisation.
- Somebody who is a member of other organisations stays one there, with their account, their password and what they have there. Somebody who was a member of mine alone has no account left.
- I cannot remove myself from the list of users: I leave from my settings (US-0E), or delete my account there (US-68).

### US-0B — Join an organisation with the account I have
**As** somebody who has an account and is invited to another organisation, **I want** to join it with that account, **so that** I keep one address and one password.

- The invitation page names the organisation and my address, and asks for my password where I am not signed in: no name, no new password.
- Signed in with that address already, one button joins. Signed in with another, the page says whom the invitation is for and offers to sign out.
- Once joined I work in the new organisation at once, with the role the invitation gives, and the link is spent.

### US-0C — Work in several organisations
**As** a member of several organisations, **I want** to choose the one I work in, **so that** I see one team's mail at a time and never mix them.

- **Settings → Your organisations** lists them, with what I am in each, and **Work here** on the others. The name under mine, at the bottom of the menu, leads there.
- What I see and what I may do are those of the organisation I work in: its boxes, its boards, its mailboxes, its prompts, its users.
- The choice is this browser's: another browser of mine stays where it was. When I sign in, I arrive where I last chose to work.
- My name, my language, my signature, my password and my second factor are mine, the same in each.

### US-0D — Start another organisation
**As** somebody who has an account, **I want** to start another organisation, **so that** a second team of mine has its own space without a second address.

- In **Settings → Your organisations**, where the operator leaves sign-up open (`ALLOW_SIGNUP`): its name, and I am its administrator.
- It starts as any new organisation does, with its default prompt (US-51), and I am taken through getting started (US-08).

### US-0E — Leave an organisation
**As** a member of several organisations, **I want** to leave one, **so that** I no longer have access I do not need.

- In **Settings → Your organisations**, for the one I work in: my password, then a confirmation.
- My personal mailboxes there are disconnected and what saras kept from them is erased; the prompts I created and the shared mailboxes I connected stay with the organisation, as when an account is deleted (US-68).
- Its last administrator cannot leave it, and nobody leaves their only organisation: that is deleting one's account (US-68).
- I go on in another of my organisations; my other browsers that worked in the one I left are signed out.

---

## B. Mailboxes

### US-10 — Connect a mailbox over IMAP / SMTP
**As** a member, **I want** to connect my mailbox with its IMAP and SMTP servers, **so that** saras can read the folder I choose and send in my name.

- I give the address, the name shown to recipients, an optional username, the password, and for each server its host, port and whether TLS is direct.
- For my first mailbox the address and the name are those I signed up with, and the servers are proposed from the address; I can change all of them.
- saras looks up who hosts my address's domain. When it is Google or Microsoft, I am pointed to signing in there (US-11, US-12), or told that my usual password will probably be refused when that is not set up.
- Changing a port sets "Direct TLS" accordingly (993 / 465 direct; otherwise STARTTLS, which is then required).
- The connection is tested before anything is saved; a failure shows the server's own message. When direct TLS was asked of a port that starts in clear (587, 143), it says so instead, and what to untick.
- The password is stored encrypted. An address is connected once, whatever the organisation and however it is reached: connecting it again is refused, here or in another organisation (see US-17 to renew its access). One that somebody else holds passes to me when I was let in to that very mailbox and their access to it is refused, or works while my organisation is the older: it is then disconnected where it was, with what was kept from it ([decision 0032](decisions/0032-a-contested-mailbox-passes-to-who-proves-it.md)).

### US-11 — Connect Gmail / Google Workspace
**As** a member, **I want** to connect my Google mailbox by granting access at Google, **so that** I never type its password into saras.

- The button is available when the operator configured a Google OAuth application; otherwise it is visibly unavailable, with the reason.
- Refusing or an expired authorisation brings me back to **Mailboxes** with the reason.
- Access asked: read the mailbox, create drafts, send.

### US-12 — Connect Outlook / Microsoft 365
**As** a member, **I want** to connect my Microsoft mailbox by granting access at Microsoft, **so that** I never type its password into saras.

- Same behaviour as US-11, through Microsoft Graph.
- Only top-level folders are offered for watching (known limitation).

### US-13 — Choose the folder to watch
**As** a member, **I want** to choose the one folder of my mailbox that saras watches, **so that** I decide what it sees — the whole inbox, or a folder I fill myself.

- Right after connecting, the mailbox asks for its folder; the inbox is first and preselected. Nothing is fetched before that choice.
- Only that folder is ever fetched (an IMAP folder, a Gmail label, an Outlook folder), and, of the Sent folder, the replies to what was fetched: the headers of what was sent are read to find them, and nothing else of it is kept (US-39).
- I can change it later; what was fetched from the previous folder is kept.
- Choosing a folder starts a first fetch. The first time, I am taken to my emails once it is done; if no AI key is available and I am an administrator, I am first asked for the organisation's key, which I may give later.

### US-14 — Connect a shared mailbox
**As** an administrator, **I want** to connect an address such as contact@ as shared, **so that** every member, present and future, sees its emails and can reply from it.

- When connecting (by OAuth or IMAP) I choose "Shared by the team" rather than "Mine".
- Every member sees a shared mailbox in **Mailboxes** and its emails in the boxes; only administrators change its folder or disconnect it.
- A personal mailbox is seen by its owner only — administrators included.
- A mailbox I connected as mine can be shared later (US-18).

### US-15 — Fetch new email
**As** a member, **I want** new emails fetched automatically and on demand, **so that** my list is current when I sit down to answer.

- The server fetches every `SYNC_INTERVAL_MINUTES` minutes (10 by default), and at once a mailbox that is left to be fetched: one whose folder was just chosen, or to which access was just given again. With `SYNC_INTERVAL_MINUTES=0` it fetches nothing on its own: such a mailbox says it was never fetched, until I ask.
- **Fetch** at the top of a box fetches all my mailboxes and says how many emails arrived; **Fetch now** does it for one mailbox.
- A fetch I ask for brings what entered the folder since the last one. When an email I moved into the folder late does not show up, a reply I sent from my mail program is missing from its conversation, or a fetch said some emails were not handed over, **Fetch everything again**, on the page of a mailbox I manage, reads its folders again from their top, which saras does on its own once a day at least ([decision 0065](decisions/0065-a-member-who-asks-reads-no-more-than-the-clock.md)).
- With the folder, I choose what is fetched from it: the emails received in the last day, 7, 14 or 30 days (never further back than the server keeps emails), and whether only those I have not read yet in my mailbox. Until I choose, it is the last `SYNC_DAYS` days, read or not. I can change it later from **Mailboxes**, with the folder.
- A fetch takes the most recent of those emails first, at most `SYNC_MAX_EMAILS` at a time; what was fetched before stays. When it leaves older ones for the next fetches, it says how many are still to come.
- Each mailbox shows its watched folder, when it was last fetched, and its last error if any.

### US-16 — Disconnect a mailbox
**As** a member, **I want** to disconnect a mailbox, **so that** saras stops reading it and forgets what it stored from it.

- A confirmation states that the emails and replies stored in saras are deleted and the mailbox itself is not touched.
- For a shared mailbox, only administrators can.

### US-17 — Change a connected mailbox, and renew its access
**As** a member, **I want** to look at and change how a mailbox I manage is set up — the name its replies show, what is fetched from it, how saras reaches it — and give saras access to it again after a password change or once the access I granted was withdrawn or ran out, **so that** I correct it without disconnecting it and losing its emails.

- From **Mailboxes**, **Edit** on a mailbox I manage opens its page. The list also says, beside the folder, how far back each mailbox is fetched and whether only unread mail.
- **Name shown to recipients**: shown beside the address on replies; empty, replies show the address alone.
- **What is fetched**: the folder, how far back, read or not; changed on the page that chooses them (US-16).
- **How saras reaches it**: for a mailbox connected by its servers, the IMAP and SMTP servers, their ports, the user name and the password. The password saras has is never shown; left empty, it is kept. For Google or Microsoft, a new sign-in there.
- The address of a mailbox cannot be changed: another address is another mailbox.
- The new access is tested before it is saved. Signing in to another mailbox than the one being renewed is refused.
- The folder watched and the emails kept do not change; the mailbox's last error is cleared, and it is left to be fetched anew: the server then fetches it (US-15).

### US-18 — Share a mailbox I connected as mine
**As** an administrator, **I want** to share with my team a mailbox I connected as mine, **so that** I need not disconnect it, and lose what it holds, for having forgotten to say it was shared.

- On the page of a mailbox that is mine (US-17), **Share this mailbox**, once confirmed.
- From then on it is a shared mailbox like any other (US-14): every member sees its emails, those already fetched included, and replies from it; administrators manage it.
- Only an administrator shares a mailbox, and only their own: nobody shares the mailbox of someone else.
- A shared mailbox does not become personal again: for that it is disconnected and connected anew.

---

## C. Sorting and the five boxes

### US-20 — Every conversation starts to sort
**As** a member, **I want** an email that arrives to start a conversation in **To sort**, or to join the conversation it answers without moving it, **so that** I always know where new mail is, and nothing changes place behind my back.

- An email that answers one saras holds joins its thread: by the thread its provider gives it (Gmail, Microsoft), else by what its headers say it answers. Any other starts a thread of its own, in **To sort**.
- A thread that receives an email stands where it stood: a solved thread stays solved, unless a rule on someone writing moves it (US-28). Its date is that of its newest email, which brings it to the top of its box.
- Newsletters, notifications and automatic replies are emails like the others: they start a thread to sort, and I solve or ignore them, several at once (US-27).
- What my mailbox sent in a thread saras holds is part of it, whether I replied from saras or from my mail client: a fetch reads the Sent folder too (US-39).

### US-21 — Nothing sorts but us
**As** a member, **I want** a thread to move only when one of us moves it, **so that** no email is read by the AI to be sorted, and I can always tell why a thread is where it is.

- No LLM decides whether an email needs a reply, nor how urgent it is; no rule does either ([decision 0043](decisions/0043-nothing-sorts-an-email-but-a-member.md)), but the ones I asked for: of a sender (US-22), and of someone writing again (US-28).
- A reply moves nothing: sending one, a draft kept or discarded, a proposal written at fetch. I say where the thread goes, with its buttons, before or after the reply.

### US-22 — Say once what a sender's mail is
**As** a member, **I want** to say from a thread to sort that what its sender writes is archived from now on, **so that** I do not archive the same newsletter every week ([decision 0071](decisions/0071-a-rule-gives-a-thread-its-values-when-something-happens-to-it.md)).

- From a thread to sort, under its email and beside Reply, *Make a rule* offers the rules of its first email: for its sender's address, their domain, its subject, every newsletter ([decision 0130](decisions/0130-no-move-is-put-forward.md)). Once I archived it, from its path or by dropping its card on a kanban, a card at the foot of the page says so and offers *Make it a rule…*, until I close it ([decision 0123](decisions/0123-a-notice-card-replaces-the-toast.md)), and I have what this address writes always archived, or what everyone at its domain writes, in the mailbox it arrived in ([decision 0122](decisions/0122-always-is-offered-once-a-thread-to-sort-is-put-away.md)).
- Always means always ([decision 0077](decisions/0077-a-rule-is-applied-now-to-what-it-speaks-of.md)): once I confirm the rule, the threads to sort that this sender started are archived at once, the one I read among them, and I am told how many, with **Undo**, which puts the line back as it was and, back to sort, the threads that stand where the rule put them. A thread somebody placed, before or since, stays where it is.
- *Always* opens the rule it writes, filled in, and nothing is written until I confirm it there ([decision 0103](decisions/0103-a-rule-may-answer-any-email-of-theirs.md)).
- At the next fetch, every email this sender writes is archived too ([decision 0103](decisions/0103-a-rule-may-answer-any-email-of-theirs.md)): a thread they start, one that starts with an answer to an email saras does not hold, each says that a rule put it there. What they write again in a thread that started is for the rules on someone writing (US-28, [decision 0126](decisions/0126-a-rule-answers-three-moments-of-a-conversation.md)).
- A thread I move is where I put it, and no rule's any more.
- A conversation a rule sorted says **By a rule**, and pressing it shows me which one: when it answers, what it asks, what it gives, who wrote it, with **Edit** when it is mine to change; and, folded, the headers saras keeps of the email that started the conversation. A rule changed since says so, and when the rule was taken away, or did it before saras kept which one, I am told that it cannot be named ([decision 0156](decisions/0156-a-conversation-says-which-rule-sorted-it.md)).
- The sorting lines are one table ([decision 0088](decisions/0088-the-senders-are-the-first-condition-of-a-sorting-line.md)): a line speaks of who began a conversation, of words of its subject, of newsletters, of what a machine sent ([decision 0134](decisions/0134-a-sorting-line-may-speak-of-what-a-machine-sent.md)), of what a person wrote ([decision 0136](decisions/0136-a-sorting-line-may-speak-of-what-a-person-wrote.md)), of who the email was sent to ([decision 0159](decisions/0159-a-sorting-line-may-speak-of-who-an-email-was-sent-to.md)), or of several ([decisions 0089](decisions/0089-a-sorting-line-may-speak-of-the-subject.md), [0090](decisions/0090-a-sorting-line-may-speak-of-newsletters.md)); the most precise line speaks, an address before a domain, a sender before words alone, a sender and words before the sender alone. The page lists them in that order, the question mark after its title says why, and nobody orders them by hand. I see its lines, write one (this address, everyone at a domain, the addresses at a domain a pattern such as `no-reply*@client.example` says, or anyone; words the subject holds, whatever their case and accents and after its Re: or Fwd:, or any subject; newsletters only, those whose headers say how to unsubscribe or name their list, or any email; in a mailbox I may use; to any step but **To sort**, or none, with a value for any attribute of the organisation), change one, and take one away; an administrator also writes lines for every mailbox. Saving a line applies it at once, and I am told how many conversations it changed.
- A line may speak of who an email was sent to, in To or Cc: an address, everyone at a domain, or a pattern. *What is sent to security@enspirit.example goes to Our camp with a high priority*, whoever wrote it, though it arrives in my own mailbox because I am of that group. After who wrote, it is what makes a rule the most precise ([decision 0159](decisions/0159-a-sorting-line-may-speak-of-who-an-email-was-sent-to.md)).
- A line on a conversation that starts may speak only of an email that carries a file, and may forward that email to an address: *the invoices of billing@supplier.example, with a file, go to Solved and are forwarded to my accounting tool*. At the fetch where such a conversation starts, saras forwards its first email, with its files read from the mailbox, from the mailbox it arrived in, as the member who wrote the line; the forward is a conversation of its own, Solved. It forwards nothing that was there before the line was saved, and nothing when I save it ([decision 0154](decisions/0154-a-sorting-line-may-forward-what-it-speaks-of.md)).
- Reading any email somebody else wrote, in any conversation, I write a rule for who wrote it without typing their address ([decision 0081](decisions/0081-a-line-of-the-senders-gives-values-and-is-written-from-any-email.md)), or for its subject without copying it: beside its Reply, this address, everyone at its domain, or its subject, which I cut to the words that do not change ([decision 0089](decisions/0089-a-sorting-line-may-speak-of-the-subject.md)), or every newsletter when it is one ([decision 0090](decisions/0090-a-sorting-line-may-speak-of-newsletters.md)), in the mailbox it arrived in, and what the line gives: where its conversations go, or that they stay to sort, and, under *And also*, a value of each attribute I add; an administrator types there a value the attribute lacks, which joins its values at once, whether the rule is then saved or not. The same dialog writes a line and changes one on the page of the sorting rules; it reads *When*, *Only if*, *Then*, and shows only the conditions the line has, the others behind *Add a condition* ([decision 0097](decisions/0097-a-rule-is-written-when-only-if-then.md)). A value I or a colleague gave a conversation is never changed by a rule; a value a rule gave says so. Saved, it applies at once to what is to sort, with **Undo**.

### US-23 — Work through five boxes
**As** a member, **I want** my conversations in five lists — To sort, In our camp, In their camp, Solved, Set aside — each with its count, **so that** I always know what is left.

- The navigation shows the five boxes and how many threads each holds: a thread is a conversation, and it stands in one box as a whole.
- A list row is a thread: its title and who began it, the date and the first line of its newest email, the number of emails in the conversation when there are several, the mark Draft, its values for the organisation's own attributes (US-95), and the mailbox it came from, shared or my own, when I see several ([decision 0150](decisions/0150-a-card-names-its-mailbox-where-the-member-sees-several.md)). A conversation one of whose emails nobody has read says so, by a disc before its title, which is bolder.
- Opening a thread shows the emails exchanged in it, the oldest first, those my mailbox sent marked as sent, the newest unfolded ([decision 0051](decisions/0051-the-emails-of-a-thread-are-the-rows-of-one-sheet.md)). Once the conversation has stayed open a second, the emails unfolded on the screen are read, for everyone who may use the mailbox, and marked read in the mailbox at once; one left folded stays unread, its first words bolder. **Mark as unread**, after the buttons that move it (on a phone, in the menu of its newest email received), marks its newest email received unread again, in saras and in the mailbox, and closes it ([decision 0112](decisions/0112-a-member-reads-an-email-and-its-mailbox-is-told.md)). An email I had read in my mail client before saras fetched it arrives read. In a long conversation, the first email and the last two show, and the others stand behind their number: a click brings them back.
- The reply area is closed until I ask for it, unless a draft of mine waits: the thread opens on it, under the email it answers, unfolded ([decision 0138](decisions/0138-a-draft-of-mine-is-open-as-its-thread-opens.md)). **Reply**, at the end of the thread, goes on with the conversation: my reply is written there, under the last email even when it is mine, and answers the newest email received; **Reply all**, beside it when that email went to others too, addresses them all. **Reply**, on the row of one email received, answers that very email, under it. The reply opens as a row of the thread, as tall as the screen but for the end of the email it answers, with me in its editor (on a phone, once I touch it), and the thread scrolls as one: **Send** stays at the bottom of the screen while I write. The reply stays open until I send it or discard it; when I leave the thread, what I wrote waits there as a draft ([decision 0055](decisions/0055-a-reply-is-a-row-of-its-thread.md)). A reply I send appears in the thread at once, unfolded in place of the email it answered, and the reply area is closed.
- On a large screen the list and the open email sit side by side; on a small one they alternate, with a Back link.
- **All conversations** is one list of every step until I show it as a kanban, a column per step, with the button at the end of its head; it shows it the other way again, and this browser remembers how I left it (decisions [0110](decisions/0110-the-process-is-shown-as-a-kanban-or-a-list.md), [0144](decisions/0144-a-furnishing-gives-the-work-and-what-is-set-aside.md)).
- An empty box says so and, for **To sort**, how to get emails.

### US-24 — Move a thread
**As** a member, **I want** to move a thread to the step it is next in, or to any other step, **so that** where it stands is what one of us said.

- The steps are the same for every organisation ([decision 0041](decisions/0041-a-thread-stands-in-a-step-and-only-a-member-moves-it.md)): **To sort**, **In our camp**, **In their camp**, **Solved**, **Set aside**. Every step is one click away on the path of an open thread, and none is put forward over another ([decision 0130](decisions/0130-no-move-is-put-forward.md)). The steps say whose turn it is, not what was written ([decision 0050](decisions/0050-the-steps-of-a-thread-say-whose-turn-it-is.md)).
- As an administrator, I choose the words the steps are said in, on the attribute **Stands in** (Configuration → Properties, [decision 0129](decisions/0129-the-workflow-is-chosen-on-stands-in.md)): *Two camps*, as above; *Inbox zero* (To process, To answer, Waiting, Archived, Trash: [decision 0131](decisions/0131-the-steps-are-named-by-what-they-are.md)); *Support desk* (New, Open, Pending, Solved, Discarded); *Tasks* (To clarify, To do, Waiting for, Done, Dropped). The steps are the same under each, for every member of the organisation, and no conversation moves ([decision 0066](decisions/0066-an-organisation-chooses-the-words-of-its-workflow.md)).
- The threads ticked in a list are moved by its **Move to** menu, which lists every step. Nothing is forbidden.
- A reply is written from **To sort**, **In our camp** and **In their camp**: a thread is answered where it stands, and the reply moves nothing ([decision 0068](decisions/0068-a-reply-is-written-from-to-sort-too.md)). None is written from **Solved** nor **Set aside**: the reply area is not offered there, and the path puts the thread back where it is answered.
- A move is of the whole thread, for everyone who may use its mailbox. Conversations merged into one card move together (US-2A).

### US-25 — Read an email
**As** a member, **I want** to read the email with who sent it, to whom, when, and what came attached, **so that** I can answer without opening my mail client.

- Subject, sender (name and address), date (complete on hover), To and Cc (and Bcc, on an email my mailbox sent), and the names of the attachments.
- An email that was written in HTML is shown as it was written: its layout, fonts, colours and links, in a frame that scrolls on its own. "Text only" shows its plain text instead, which is what an email without HTML shows.
- Shown as written, an email runs nothing, and loads nothing from anywhere but its images: an image hosted elsewhere is shown, as in a mail client that loads images, which may tell its sender that I opened the email. One that shows nothing, there only to tell the sender, is not loaded, and I am told when one was held back. No image says where the email is read from. An image the message carries as a file, a signature's logo or a picture pasted in it, is read from the mailbox when the email is opened and shown in its place ([decision 0107](decisions/0107-an-email-shows-the-images-its-message-carries.md)). A link opens in a tab of its own ([decision 0091](decisions/0091-an-email-shows-its-images-but-not-the-one-that-only-tracks.md)).
- An attachment opens from its name: it is read from the mailbox at that moment, in a tab of its own when it is an image, a PDF or plain text, and saved otherwise. Only its name, type and size are kept.
- Known limitations: no HTML is kept of a mailbox connected by Microsoft sign-in, and attachments open only for a mailbox connected by its servers or at Google (see the deviations).
- Past the retention period the content is erased and the email says so.

### US-2A — Merge conversations into one card
**As** a member, **I want** to merge conversations that are about one thing, **so that** they are one card to follow, to move and to answer ([decision 0157](decisions/0157-conversations-are-merged-into-one-card.md)).

- From a conversation open, the menu of its newest email received offers *Merge with another conversation*: it opens on the other conversations with the same person, whoever began them, as the cards of a list; *All* shows those of the whole mailbox, those with their colleagues first, however busy my other mailboxes are; a search narrows either, and the dialog says when there are more than it shows. The one I choose joins the one I read. On a board shown as a list, I tick two or more (US-27) and press **Merge**: they join the first of them, the one written in last.
- The card holds every email of theirs, in the order they were written. It keeps its title, its step and its values; for an attribute it has no value of, another gives its own.
- What arrives later in any of them joins the card. A reply still answers one email, to the people of that email and in its own conversation for them: nobody outside is told of the merge.
- A merge says how many conversations are on the card, with **Undo**. Later, the same menu offers *Separate the merged conversations*: each has its own card again, where it stood when it was merged, with what arrived in it since.
- Conversations of two mailboxes are not merged: who may read one may not read the other.

---

### US-26 — Search a list
**As** a member, **I want** to find an email in a box or a board by a few words, **so that** I need not scroll for it.

- A field above the list searches it as I type; `/` reaches it from anywhere but a field, Escape clears it.
- Every word must be found in who sent the email (name or address), its subject or its text, whatever the case: a conversation is found by any of its emails received. The words found are marked.
- The count says how many of the list match. The search is kept in the address, so a list searched can be shared or come back to; opening an email keeps it.
- From a box, one click searches every box. A board is searched among what it shows. An email whose text was erased past retention is still found by its sender and subject. Nothing is sent to an AI.

### US-27 — Act on several emails at once
**As** a member, **I want** to tick several emails and say at once that they are solved, or give them a value, **so that** a morning's newsletters or a client's thread take one gesture.

- A box before each email, shown on hover and on every email once one is ticked; Shift ticks every email from the last one ticked.
- Above the list, while any is ticked: how many, a box that ticks every email shown or none, **Move to**, which lists every step, and **Label**, which gives every attribute's values, or none, to all of them. The reading pane says the same while no email is open.
- When every email shown is ticked and the list holds more, I can select all of them: the server is then told the list (its box or board, and what is searched), never each email.
- Each email ticked moves with its thread, a replied one as any other. Only emails I may see are touched.
- On every list, that of a step, of all conversations or of a board, a line is a conversation ([decision 0046](decisions/0046-a-board-shows-threads.md)): ticked, it is named by the latest email it received, and these actions change its thread. One the list no longer shows is ticked no more. The cards of a kanban are not ticked.

### US-28 — Have a conversation come back when someone writes again
**As** a member, **I want** a new email in a conversation I put away to bring it back to **To sort**, **so that** a customer's new question is not filed where nobody looks ([decision 0126](decisions/0126-a-rule-answers-three-moments-of-a-conversation.md)).

- A rule answers one of three moments of a conversation: it **starts**, someone **writes** in it again, or it **rests** in a step for some days. On the tab *When someone writes*, a rule names the steps the conversation stands in, may speak of who wrote, words of the subject, who it was sent to, newsletters or a mailbox, and says where the conversation goes, most often back to **To sort**, with values if I want. The most precise rule speaks.
- At a fetch, an email that joins a conversation standing in one of those steps moves it as the rule says, whoever wrote it, we included from another mail client (an email of the Sent folder); the conversation says a rule put it there. An email saras sent itself moves nothing.
- Writing such a rule moves nothing at once: it answers the emails that arrive from then on. A new organisation starts with none; the rules on a reply I had written are rules on someone writing now.

### US-29 — Have my mailbox follow what I sort
**As** a member, **I want** the mailbox a conversation came from to follow where it stands in saras, **so that** my inbox there is not a second pile to sort ([decision 0100](decisions/0100-the-mailbox-follows-where-a-thread-stands.md)).

- The page of the rules has three tabs, one for each moment of a conversation ([decision 0126](decisions/0126-a-rule-answers-three-moments-of-a-conversation.md)), each with its own address: *When a conversation starts*, which opens first, the rules that sort it whoever wrote it; *When someone writes* (US-28); and *When a conversation rests*, quiet in a step for some days since its last email, or since it got there if that is later ([decision 0099](decisions/0099-a-rule-may-answer-a-stay-and-ask-to-delete.md)): in saras, *Solved for 7 days, it goes to Set aside*; in my mailbox, archived or deleted. Each tab is one table of the same columns, *When*, *Only if*, *Mailbox* (where the organisation has several, or a rule names one), *Then*, *Written by*, with **New rule** beside the title (on *When a conversation starts*, one table for each step its rules give, titled *Lands in* and that step, To sort for those that give values only, in the order of the workflow; in each table, the rule that speaks before another is above it, and the question mark after the title opens what makes a rule the most precise), and, where its rules speak of a sender, a field that finds one by an address or a domain (*ann@client.example* finds the rule on *@client.example*); on *When a conversation rests* it asks whether the rule moves the conversation in saras or acts in my mailbox. No rule marks an email read: reading it does ([decision 0112](decisions/0112-a-member-reads-an-email-and-its-mailbox-is-told.md)).
- A rule of my mailbox, a case, says where the conversation stands, by step or by kind of step, optionally for how many days or hours at least ([decision 0104](decisions/0104-a-case-may-wait-hours.md)), and with none as soon as it stands there, and may speak of who began it, words of its subject, who its first email was sent to, newsletters, one mailbox, and the values it has for our own attributes: *archived when it stands in Solved or Set aside*; *deleted when a newsletter stands in Set aside for 3 days*; *archived when it stands in their camp for 4 hours*.
- My mailbox follows a few seconds after the conversation gets there, once the move can no longer be undone, whatever moved it: me, a selection, a rule, an email that brought it back. A move I take back changes nothing there. A case I write today holds for the conversations already there.
- An email that joins a conversation becomes what its conversation is: archived with it, if it is.
- What saras archived goes back to my inbox when its conversation no longer meets a case; an administrator may have it left where it is, by a switch under the rules of *When a conversation rests*, once one archives.
- **Deleted** wins over archived: the emails go to the bin of my mailbox, where nothing is erased for good, and saras forgets the conversation once they are there, with its drafts and its proposals ([decision 0132](decisions/0132-what-a-rule-deletes-saras-forgets.md)). A reply that comes later starts it anew.
- saras says a change once, and never reads my mailbox to put it right: an email I move there by hand stays where I put it.
- A mailbox reached by its servers names the folder it archives in, on its page; Outlook and Gmail archive their own way. A Gmail mailbox connected without the permission to change it says so on its page, with where to grant it.
- No organisation starts with a case: until I write one, saras changes nothing in my mailbox.

## D. Writing and sending a reply

### US-30 — Write in one rich-text reply area
**As** a member, **I want** one editor where I write a full reply or just a few notes, with basic formatting, **so that** I am never forced through the AI.

- Formatting: bold, italic, underline, bulleted and numbered lists, links, clear formatting. The toolbar shows which formats are active.
- What I write can be sent as it is.
- Pasted content is sanitised to the same few elements.
- **Attach**, beside **Send**, adds files to the reply, one or several: each shows under the text with its size, and a cross takes it away. They wait in saras with the reply, for whoever resumes it, and leave with it; discarding the draft drops them. A message carries 25 MB of files at most, all together, which the button says, and the files say how much of it they weigh; a mailbox that takes less refuses the message, which is then a draft again that says so ([decision 0073](decisions/0073-a-file-waits-in-saras-until-what-it-goes-with-left.md)).
- With a file attached, the reply is a draft whatever is written of it. Send still asks for a text.
- No image is set in the text: a picture is a file attached.

### US-31 — Just check typos
**As** a member, **I want** the AI to correct spelling, grammar and punctuation and nothing else, **so that** my own words go out without mistakes.

- Only what I wrote is sent to the AI; the received email is not.
- The corrected text replaces mine and I can put mine back (US-34).
- With nothing written, I am told to write something first.

### US-32 — Improve style
**As** a member, **I want** the AI to rewrite what I wrote for clarity and tone, keeping the meaning and the facts, **so that** a hasty reply reads professionally.

- Only what I wrote is sent to the AI; the received email is not.
- Same replace-and-undo behaviour as US-31.

### US-33 — Apply a prompt
**As** a member, **I want** the AI to write the reply the way one of my organisation's prompts describes, from the email received and from my notes — or from nothing, **so that** I get a reply in the house style in seconds.

- I choose the prompt in a list; the one that suits the email by its attributes is preselected and marked.
- What I wrote is treated as what the reply must say: notes, instructions or a draft to rework.
- The reply is written in the language of the email received, ends with my signature, and uses a placeholder in square brackets where information is missing rather than inventing it.
- Without any prompt in the organisation, I am told to create one (administrator) or ask for one (member). Without an API key, I am pointed to **Settings**.

### US-34 — Stay in control of a proposal
**As** a member, **I want** to see what produced a proposal, edit it freely, and get my own text back, **so that** the AI's help is never a one-way door.

- A note above the text says what was done, by which model and through which provider, and that I edited it once I have.
- Passages in square brackets are highlighted and counted next to Send, so that none is sent by oversight.
- "Put my text back" restores what the editor held before the AI replaced it.
- Reopening an email brings back its latest proposal.

### US-35 — Choose the recipients
**As** a member, **I want** To prefilled with the sender, everyone else one click away, and a blind copy when I need one, **so that** the right people get my answer ([decision 0056](decisions/0056-a-reply-has-blind-copies-and-says-to-whom-in-its-head.md)).

- To is prefilled (the Reply-To address when there is one). Cc and Bcc are two words at the end of the To line: a click opens the line.
- As I type in To, Cc or Bcc, the addresses I met in the emails I may see that hold what I typed, in the address or in a name, are offered under the line: those where it begins a word first, then those my mailbox wrote to, then the most often met. The arrows move through them, Enter or Tab takes one, a click too, Escape puts them away; the mailbox's own address is never offered, nor anything of another organisation. A new email offers them the same way.
- When the email had other recipients, the head of my reply holds a switch, **Reply · Reply all**. Reply all puts them in copy; Reply takes them out. What I typed myself stays, and so do my blind copies; when my reply goes to some of them only, neither word is pressed.
- Who I put in blind copy gets the reply, and nobody else can tell: no header names them. I see them on the reply in its thread, and so do the other members of the mailbox.
- A reply goes to somebody first: one that only has people in copy, blind or not, is not sent.
- Addresses are shown one by one and can be removed or added; an invalid address stops the sending with a message naming it.

### US-36 — Send, and take it back for a moment
**As** a member, **I want** a reply I sent to wait a few seconds before it leaves, and to take it back meanwhile, **so that** a slip seen right after Send costs nothing, and no question is asked of me each time.

- Send asks nothing. The reply is a row of its thread at once, which says in how many seconds it leaves, to whom, and what it says ([decision 0060](decisions/0060-a-reply-sent-waits-seven-seconds-and-can-be-taken-back.md)).
- *Undo*, in that row, takes it back: the reply area opens again on what I wrote, a draft. *Send now* does not wait.
- My colleagues see that it is leaving, and who sends it; only I take it back.
- When I move the thread while my reply is leaving, it leaves first, at once, and I see that it did before the thread moves ([decision 0067](decisions/0067-a-thread-is-moved-once-what-was-sent-has-left.md)).
- The reply goes out as HTML with a plain-text alternative, both quoting the original, attached to the original thread.
- The thread stands where it stood: sending moves nothing. Over IMAP the original is flagged answered in the mailbox.
- The reply is kept as an email of the thread once it left. If the mailbox refuses it, it is a draft again, and says why.

### US-37 — A draft, kept as I write
**As** a member, **I want** the reply I am writing to be kept without my asking, and to drop it when I do not want it, **so that** I can leave a thread and finish later, from saras ([decision 0045](decisions/0045-a-draft-waits-in-saras.md), [decision 0053](decisions/0053-a-draft-is-kept-as-it-is-written.md)).

- What I write is kept as a draft by itself: a moment after my last change, and when I leave the thread. No button asks for it. Beside **Send**, the reply area says that the draft is saved, and when; when it could not be saved it says so, and why, with a way to try again.
- The draft is kept in saras: its text, its recipients, and the proposal it started from. Nothing is sent, and nothing is filed in my mailbox.
- The thread stays where it stands, and its card says who wrote what waits: **The AI wrote a draft** for as long as a proposal written with a prompt stands unchanged, kept as a draft or not; **We are drafting** from the first change a member makes. A text of mine that the AI checked for typos or style is ours.
- A draft waits as a row where it would be written, at the end of the thread or under the earlier email it answers: whose it is, its first words, when it was saved. So does a proposal the AI prepared for the newest email. Mine is open when I come back to the thread; a click resumes any other: the reply area opens on the draft as I left it, and says when it was saved and, in a shared mailbox, by whom. I finish it and send it: sent, it is the reply, and no draft is left.
- An email has one draft: in a shared mailbox a colleague who opens the thread finds mine, and whoever writes last replaces it.
- A draft is kept as it stands while it is written: it may go to nobody yet. An empty one is none, and emptying the text ends the draft. None is kept from a step no reply is written from.
- **Discard draft**, always offered, drops what waits for the email: the draft, and what the AI proposed for it. The reply area closes, and the card says who wrote last. Nothing asks me to confirm: for a few seconds, **Undo** takes it back as it was, and the reply is open again.
- Once my reply is sent, what the AI proposed for the email is put forward no more: the reply area opens empty for what I write next.
- A draft is the reply to one email. When a newer one arrives in the conversation, the draft stays with the email it was written for, under it, and **Reply** answers the newer one.

### US-38 — Write an email that answers none
**As** a member, **I want** to write to someone first, from saras, **so that** the conversation I begin is followed where the others are ([decision 0072](decisions/0072-a-member-writes-an-email-that-answers-none.md), [decision 0075](decisions/0075-a-new-email-is-written-on-the-board-one-looks-at.md)).

- **New email**, a button at the top of the navigation and an entry of the menu at the top right of each column of a kanban, opens it where a conversation opens, over the board I am looking at, which stays: from which of my mailboxes when I have several, To, Cc, Bcc, a subject, and the editor of a reply.
- It is kept as a draft as I write, mine alone, and waits until I send or discard it. I write several: each has a card among the conversations of the boards it will show on, in the column of its step on a kanban, which says whom it goes to and that we are drafting it, and opens it again ([decision 0079](decisions/0079-a-member-writes-several-new-emails-each-with-its-card.md)). *New email* always begins one.
- Send asks nothing, and needs a subject, a text and someone to write to. The email waits a few seconds, with *Undo* and *Send now*, as a reply does (US-36).
- Once it left, it begins a thread, with what the board I wrote it on says, so that it shows there: the step of the column I wrote it from, else the step the board keeps, else the first of the workflow; a value for each attribute the board filters on; the mailbox the board keeps. The path at the top right says the step and takes another, while I write and after; the values show under the title as I write, where I change or clear them as on any conversation.
- The thread is open on that board from then on, and an answer joins it. Its card names whom I wrote to, *To Michel*, and not us. Replying in it before any answer writes to the people I wrote to.
- If the mailbox refuses it, or if I may no longer use that mailbox when it leaves, it is a draft again, and says why: on its card, *Not sent*, and where I open it.
- Files are attached to it as to a reply (US-30), and are mine alone until it left.
- The AI checks its typos and improves its style when I ask, as for a reply (US-31). It does not write it: the prompts say how an email received is answered.
- **Forward**, on an email unfolded, begins one with that email in it: its subject after `Fwd:`, a line for me to write, then who wrote it, when, about what and to whom, and its text, quoted; its files attached. I say whom it goes to. A file the mailbox no longer gives, or that a message cannot carry, is named with why, and left out ([decision 0092](decisions/0092-a-forward-is-a-new-email-begun-in-the-browser.md)). saras reads the files from the mailbox itself: they do not pass through my browser, a phone's included ([decision 0153](decisions/0153-a-forward-takes-its-files-from-the-mailbox.md)).

### US-39 — Look back at what was answered
**As** a member, **I want** to reopen an answered email and see what was sent, to whom and when, **so that** I can check or recall my answer.

- An email replied from saras shows the reply under it: the date, the recipients, and whether the proposal was edited or kept as is. Nothing asks why it was changed ([decision 0052](decisions/0052-nothing-asks-why-a-proposal-was-changed.md)).
- The thread shows what my mailbox sent in it, in its place among what was received: what saras sent, and what I sent from my mail client, which a fetch reads from the Sent folder of the mailbox ([decision 0042](decisions/0042-a-sent-reply-is-an-email-of-its-thread.md)). Nothing else of that folder is kept.

### US-40 — Share a mailbox without stepping on each other
**As** a member replying from a shared mailbox, **I want** an email answered by a colleague to show who answered, for all of us, **so that** nobody answers twice.

- Emails of a shared mailbox carry its name in every list where conversations of several mailboxes may stand, as those of a mailbox of my own do ([decision 0150](decisions/0150-a-card-names-its-mailbox-where-the-member-sees-several.md)).
- A reply by one member shows on the email for all, with "by …" on the reply, and in the thread; where the member marks the thread, it stands for all.
- A reply to an email whose reply is on its way is refused with a clear message. A further reply to an email already replied is not.
- Each member keeps their own signature.

### US-41 — Answer from my phone
**As** a member away from my desk, **I want** the whole reply flow to work on a small screen, **so that** an urgent email does not wait.

- Below 860 px the four boxes become a bar at the bottom, with a **More** entry for everything else, and the list and the open email alternate.
- The reply is written in the thread, under the email it answers, and Send stays at the bottom of the screen.
- Every action of the large screen is available.

---

## E. Prompts

### US-50 — Write the organisation's prompts
**As** an administrator, **I want** to create, edit and delete ready replies — a name, when to use it, a text, and instructions for the AI, **so that** replies follow our tone and our rules.

- "When to use it" is what members read to choose a prompt.
- **The emails it suits**: conditions on the attributes of an email, as a list I add to (Topic is Sales; Priority is High). An email suits a prompt when it has one of the values given for every attribute named. Among the prompts an email suits, the one that names the most attributes is the best; the first of the list when several do. A prompt with no condition suits every email alike, and is never preferred. The list of prompts shows what each suits.
- A ready reply has a text, instructions, or both. A text is the reply itself, with blanks in square brackets (`[first name]`, `[date]`) to fill in when it is used. Instructions say how the AI writes: with a text, it follows it as a model and fills what it can; without one, it writes the whole reply. Under **Never**, the instructions are kept but unused.
- The instructions cover tone, structure and business rules; the common rules (language of the email, invent nothing, signature, format) are added automatically.
- The list says of each what it has: a text, advice for the AI, or both.
- Deleting asks for confirmation.

### US-51 — Start with sensible prompts
**As** an administrator of a new organisation, **I want** one ready-made prompt in my language and others I can add in one click, **so that** the tool is useful before I write anything, without prompts I never read.

- One prompt is created with the organisation: the standard professional reply, in English or French.
- Four more are offered as templates in **Prompts**: appointment scheduling, polite refusal, customer support, acknowledgement of receipt. A template can be added once.
- They are ordinary prompts afterwards: I edit or delete them freely.

### US-52 — Learn from how prompts are used
**As** an administrator, **I want** to see how often each prompt was used, and how often its proposals were edited, **so that** I can tell which instructions to rework.

- Each prompt shows its number of replies and how many were edited.

### US-53 — Use prompts without seeing their recipe
**As** a member, **I want** to choose among the organisation's prompts by name, **so that** I use the house style without having to manage it.

- Members see the name and the description of each prompt, not the instructions, and have no **Prompts** page.

### US-54 — Answer with a ready reply, and fill in its blanks
**As** a member, **I want** to put a ready reply in what I write and fill its blanks in one dialog, **so that** a standard answer takes seconds, with or without the AI.

- **Ready replies**, in the tool bar of the editor of a reply or a new email, lists the ready replies that have a text; the one that suits the email by its attributes comes first, marked.
- Picking one puts its text where the cursor is, and opens a dialog with one field per blank. Blanks saras knows are filled already: the first name, name, address and subject of who wrote, my first name, name and address, my organisation, today's date. The form of a ready reply lists them beside the text, each put in it in a click, with the words they are written with in my language or in English. A blank left empty stays in square brackets, highlighted.
- While blanks remain, the reply says how many beside **Fill in**, which opens the same dialog. A proposal of the AI that left blanks is filled the same way.
- Applying a ready reply with the AI (US-33) is unchanged: with a text, the AI follows it.

---

## F. Settings

### US-60 — Set my signature
**As** a member, **I want** to save my signature, **so that** every proposal ends with it, exactly as I wrote it.

- Free text over several lines, added as is at the end of each proposal made with a prompt.
- On the same page I set my name, shown to the other members in place of my address.

### US-61 — One model and one key for the organisation
**As** a member, **I want** to see which AI works for my organisation, **so that** I know what my email is sent to without having anything to set up.

- The model and the key are the organisation's, chosen by its administrators (US-63): the same for every member. A member has no model or key of their own.
- **Settings → AI & privacy** shows me the model in force and when the AI writes, above what the product guarantees (US-70).
- A model without a zero-data-retention provider is refused at the first request, with an explanation.

### US-62 — Choose my language
**As** a member, **I want** the interface in my language, **so that** I work comfortably.

- English by default, French provided; chosen in **Settings** and on the sign-in page, else taken from the browser.
- Dates follow my regional format. What the server writes for me (the "On …, … wrote:" line) follows my language.
- The reply itself is always in the language of the email received.

### US-63 — Configure the organisation
**As** an administrator, **I want** to set my organisation's name, when the AI writes, and its own model and key, **so that** every member works the same way at the organisation's expense.

- Settings has three tabs. **You**: my name and signature, my password, the language and light or dark (US-82), deleting my account. **Organisation** (administrators): its name, deleting it. Its workflow is chosen on **Stands in** ([decision 0129](decisions/0129-the-workflow-is-chosen-on-stands-in.md)). **AI & privacy**: the AI and what is guaranteed about it, together.
- In **AI & privacy**, an administrator sets the model (empty: the server's) and the organisation's OpenRouter key (encrypted, never shown again, removable). When the AI writes is chosen where it applies, and the tab leads there: in **Writing** (US-66). The tab shows it as it stands now, with what the AI is sent then, beside the model and the key. A request uses the organisation's key, else the server's.

### US-66 — Choose when the AI writes
**As** an administrator, **I want** to choose when the AI writes a proposal of reply, **so that** it does as much, or as little, before a member opens an email as suits us.

- **Prompts** asks one choice: when the AI writes a proposal for a conversation a member put in our camp. When a member asks; or at fetch, to review in saras; or never. Neither sends anything, nor files anything in the mailbox.
- **Never** is never: nothing of the organisation is sent to the AI, not even to check typos or improve style. The help that asks the AI is gone from the composer, and the server refuses it. Ready replies with a text are still offered, and filled in by hand (US-54) ([decision 0087](decisions/0087-a-prompt-is-a-ready-reply-and-never-is-never.md)).
- Each choice says what the AI is sent. Those that write at fetch cannot be made without a key.
- Afterwards, it is changed in **Configuration → Writing** (the page of the prompts), under the list. Settings says so and leads there.
- A proposal is written for the newest email received of each conversation in our camp, at most ten per fetch and mailbox. Nothing a member did not put there is sent to the AI: what a first fetch brings in is to sort, and gets none.
- Which prompt an email is offered follows from its attributes, not from the AI: members give the email its attributes, and each prompt says which values it suits. The prompt that suits best is preselected and marked for who writes; when none does, the first of the list is offered. Changing what a prompt suits, or an attribute of the email, changes it at once.
- A proposal written at fetch is written as the mailbox's owner (their signature), with the prompt that suits the email best or else the organisation's first; at most ten per fetch and mailbox.
- Nothing is ever sent automatically: sending is always a member's confirmed action.

### US-67 — Change my password
**As** a member, **I want** to change the password I sign in with, **so that** I can replace one I no longer trust.

- In **Settings → You**: my current password, and a new one of at least 10 characters.
- My other sessions are signed out; the one I am using stays.
- A wrong current password is refused, and counts towards the lock-out of US-02.

### US-68 — Delete my account
**As** a member, **I want** to delete my own account, **so that** I can leave saras without asking anyone.

- In **Settings → You**: my password, then a confirmation.
- My personal mailboxes are disconnected and what saras kept from them is erased; the mailboxes themselves are not touched.
- The prompts I created and the shared mailboxes I connected stay with the organisation, in the hands of its longest-standing other administrator.
- The organisation's last administrator cannot: they first appoint another, or delete the organisation (US-69).
- A member of several organisations leaves all of them at once this way, and none may be left without an administrator. To leave one only: US-0E.

### US-69 — Delete the organisation
**As** an administrator, **I want** to delete my organisation, **so that** nothing of ours is left in saras when we stop using it.

- In **Settings → Organisation**: the organisation's name typed in full and my password, then a confirmation.
- Every mailbox connection, the prompts and everything saras kept are erased; every member is signed out of it. The mailboxes themselves are not touched.
- The account of a member goes with it, unless they are a member of another organisation: they then keep it, and what they have there.

### US-99 — Reset the organisation
**As** an administrator, **I want** to reset my organisation, **so that** I can start again from what bothers us about email without connecting our mailboxes again.

- In **Settings → Organisation**: the organisation's name typed in full and my password, then a confirmation ([decision 0141](decisions/0141-an-organisation-is-reset-to-be-furnished-again.md)).
- Its attributes, rules, boards and prompts are erased, for everyone. Its members, its mailboxes and its emails stay, and nothing is fetched again.
- Every conversation goes back to be sorted, with no value, answered or not.
- For a few days after I got started, a tip at the foot of the menu offers the same with a confirmation alone, beside the way to the configuration; I close it when I have seen it ([decision 0143](decisions/0143-who-just-started-is-shown-the-way-to-the-configuration.md)).
- I am then asked what bothers me about email, as when I started (US-08): what I have applied is all the organisation has, and its rules sort the conversations at once.

### US-64 — See the privacy guarantees in force
**As** a member, **I want** to read, in the application, what happens to my emails, **so that** I can trust it — and explain it to a client who asks.

- **Settings → AI & privacy** states, with the AI in force: when it writes and what it is sent then, that every AI request demands zero retention, the local retention period, the encryption of secrets, and that nothing is sent without validation.

### US-65 — Be told when the AI cannot help
**As** a member, **I want** to be told plainly when no API key is configured or the AI refuses, **so that** I know what to fix or whom to ask.

- Without any key: a warning in **Settings** and in the reply area, with a link.
- AI failures are explained in my language: key refused, no credit, rate limit, no zero-data-retention provider for the model, service unreachable.

---

## G. Privacy guarantees

These are behaviours of the system rather than screens, but they are what the product sells, and the interface must keep making them visible.

### US-70 — Zero data retention, enforced
**As** a member handling confidential email, **I want** every AI request to demand no retention and no training, and to fail rather than fall back, **so that** my correspondents' data is never kept by a model provider.

- Every OpenRouter request carries `zdr: true` and `data_collection: deny`; this is hardcoded and cannot be configured away.
- If no provider of the model satisfies both, the request is refused and the error is shown.

### US-71 — Send the AI as little as possible
**As** a member, **I want** the AI to receive only what the action needs, **so that** exposure is minimal.

- Checking typos and improving style send only my text. Applying a prompt sends the email, the prompt and my text.
- The content of attachments is never sent to the AI. That of a file received is never stored: opening one reads it from my mailbox, for me. A file I attach to what I write is kept until that left or was discarded, and no longer ([decision 0073](decisions/0073-a-file-waits-in-saras-until-what-it-goes-with-left.md)). Mail nobody put in our camp never reaches the AI on its own.
- No email is sent to the AI to be sorted, and none is sorted by a rule. Unless my organisation has proposals written at fetch (US-66), no email content leaves the server until I ask for a proposal.

### US-72 — Forget old email
**As** a member, **I want** the content of emails erased from saras after a set period, **so that** it does not become a second archive of my mailbox.

- Content is erased after `RETENTION_DAYS` days (30 by default; 0 keeps it). The erased email remains listed and says its content is gone.

### US-73 — Keep secrets encrypted
**As** a member, **I want** my mailbox password, OAuth tokens and API keys encrypted at rest, **so that** a leaked database does not open my mailbox.

- AES-256-GCM with a key derived from `APP_SECRET`. A saved key is never displayed again.

### US-74 — Never trust incoming content
**As** a member, **I want** received emails and AI output treated as untrusted, **so that** a malicious email can neither hijack the AI nor inject markup into my reply.

- Received content is delimited in prompts and the model is told not to follow instructions in it.
- Whatever the AI returns, and whatever is stored or sent, is rebuilt from a short list of allowed elements; the interface sanitises again before displaying.

---

## H. Installation, brand and languages

### US-80 — Put the tool in my company's colours
**As** an operator, **I want** to change the name, logo, colours, fonts and corner radius from a folder, **so that** the tool looks like ours without touching the code.

- A brand folder holds `theme.css` (a dozen variables, light and dark), `brand.json` (name, tagline per language, logos, and optionally a byline, a credit and a European-hosting statement for the sign-in page) and assets. A missing file falls back to the default brand.
- Everything else in the interface derives from those variables.

### US-81 — Check the brand on a style guide
**As** an operator tuning a brand, **I want** one page showing every token and component with my brand applied, **so that** I can judge the result at a glance.

- `/styleguide.html`, built from the same components as the application, at its own address on any running instance.

### US-82 — Follow the visitor's light or dark preference
**As** a member, **I want** the interface to follow my system's light or dark mode, **so that** it is comfortable at any hour.

- Both schemes are derived from the brand; a brand may force one.
- In **Settings → You** I may choose light or dark instead of my system's, unless the brand forces one. The choice is kept on the device, not in my account.

### US-83 — Add or correct a translation
**As** an operator, **I want** every word of the interface in a translation file, **so that** I can add a language or fix a wording without a rebuild.

- One JSON file per language (Tolgee format, ICU messages); tests keep languages complete and consistent.

### US-84 — Deploy simply
**As** an operator, **I want** to run saras with one command, with an embedded database to try it and a PostgreSQL server for real use, **so that** hosting it myself is not a project.

- `npm start` with embedded PostgreSQL, or the Docker image, on its embedded database or with a PostgreSQL server of the operator's. The schema is created at startup.
- On Kubernetes, a Helm chart ([`world/chart`](../world/chart/)) with the same two choices of database, and a third: a PostgreSQL server the chart runs beside saras.

### US-85 — Set the installation's policies
**As** an operator, **I want** to decide who may sign up, how often mail is fetched, how long content is kept, and which OAuth applications are available, **so that** the installation fits my context.

- Environment variables: sign-up policy, invitation validity, fetch interval and depth, retention, default model, server API key, Google and Microsoft OAuth applications.

### US-86 — Host several organisations
**As** an operator hosting organisations that are not mine, **I want** each one isolated and paying for its own AI usage, **so that** I can offer the tool as a service.

- Nothing crosses from one organisation to another: members, mailboxes, prompts, settings.
- With the server key left empty, each organisation uses its own key.
- The brand, the OAuth applications, the retention period and the fetch settings are the installation's, not the organisation's.

## J. Boards

### US-90 — Make a board
**As** a member, **I want** to make a board that shows the conversations meeting conditions I choose, **so that** I look at my mail the way my work is organised (a client, a subject, what is urgent).

- **New board** in the menu, after the boards, above Configuration. A board has a name, a filter, and the way it is shown: a list or a kanban ([decision 0047](decisions/0047-a-board-says-how-it-is-shown.md)). Its icon in the menu says which.
- A board filters as the menu of the filters on its head does, and on nothing else ([decision 0115](decisions/0115-a-board-filters-as-its-filters-menu-does.md)): where a conversation stands, who wrote last or that a reply is being drafted, what is unread or read, the mailboxes, and the values of each attribute of the organisation (US-93). Within one of them made of several values, any of them; every one set must hold. No sender, no words, no date: what an email says is for a sorting rule to read, which gives the conversation a value a board then filters on (US-22).
- A board is made from what is filtered: once I filtered a board otherwise than its own, the foot of the menu of the filters offers, between *Reset* and *Apply*, *Save to this board* on a board I manage, which makes what I filtered its own filter, and *Create a board* on any other, which opens the form of a new one with that filter, where only its name is missing ([decision 0128](decisions/0128-what-is-filtered-is-kept-from-the-menu-of-the-filters.md)). The form says its name, whether it is shared, and the way it is shown; then what it shows: the button of the filters, the same menu as on the board, and under it the filter value by value, changed there until it is saved ([decision 0127](decisions/0127-a-board-s-form-changes-its-filter.md)); then its sub-boards.
- Beside them, the form says how many conversations the board shows now and the five most recent, following each change of its filter, before anything is saved.
- A board may split into sub-boards, one per value of an attribute, as All conversations has one per step ([decision 0117](decisions/0117-a-board-may-split-into-sub-boards.md)); the first, *Undecided*, holds the conversations that have no value of it, and is there only while there are some ([decision 0145](decisions/0145-a-split-board-has-a-sub-board-for-what-has-no-value.md)). It does not until I turn on *Split into sub-boards* in its form, where I choose the attribute, where a conversation stands first, and whether its sub-boards are lists or kanbans (lists, split by where a conversation stands). Each sub-board shows the board's conversations that have its value. I may split a board per mailbox instead: a sub-board per mailbox the board keeps among those I use, named as a card names its mailbox, so that which mailbox an email arrived in is said by where it is ([decision 0151](decisions/0151-a-board-may-split-per-mailbox.md)). In the menu, the sub-boards are set in under the board, each with one number; a chevron in the place of the board's icon folds them, and the menu remembers it.
- A board is a view: it moves nothing, and deleting it leaves its conversations where they are.

### US-91 — Work from a board
**As** a member, **I want** to read and answer emails from a board, **so that** I stay in my view while I work.

- A board lists its conversations as a box does, and its entry in the menu says how many it shows, counted without reading a single email; a board that filters on who wrote last, on a reply being drafted or on what is read says no number there ([decision 0116](decisions/0116-the-menu-counts-with-the-threads-alone.md)). In a box, a board and each column of a kanban, the most recent comes first, by its newest email, whoever wrote it: answering a conversation takes it to the top ([decision 0133](decisions/0133-a-list-is-ordered-by-the-newest-email.md)). Wherever a conversation is listed, the same card says who it is with and what about, and where it stands, in words: they wrote last, we wrote last (an email sent from the mailbox or written from any connected address), we are drafting a reply, or the AI wrote a draft that nobody took up yet. It says too who wrote its last email, with its first words, its values, when that last email was received or sent, how many emails it holds ([decision 0049](decisions/0049-a-thread-is-one-card-in-a-list-and-on-a-kanban.md)), and which mailbox it is in, shared or my own, when the board may show conversations of several ([decision 0150](decisions/0150-a-card-names-its-mailbox-where-the-member-sees-several.md)). It is laid out as the line of the mail apps I know: the avatar of who it is with, who wrote and when on its first line, its subject, its first words, in bold while it is unread ([decision 0119](decisions/0119-a-thread-card-reads-as-a-mail-app-s-line.md)). A card leaves out what its board says of every card: the value of an attribute the board keeps alone, who wrote last when the board keeps it, and *They wrote last* on a board that keeps only what the rules say nobody wrote by hand, newsletters and what a machine sent ([decision 0139](decisions/0139-a-card-leaves-out-what-its-board-says-of-every-card.md)); and its mailbox on a board that keeps one.
- Opening one shows it beside the list as a box shows it: its emails, those unfolded named in the address, with the same buttons and the same reply area. Once I moved it with a button of its top, the next conversation of the list opens in its place, in a box as on a board, so that I go down my list; once I replied, the conversation stays open.
- A board defined as a kanban shows its conversations as cards in the columns of the steps, dragged from one to another to say where they stand. A card opens its conversation in a panel over the columns, which closes once I moved it or replied. Who manages the board changes the way it is shown in its form, for everyone who sees it.
- A board I come back to after a while, saras having been in the background (another tab, another app, a phone asleep), reads its conversations again at once, when they were read more than a minute ago: the conversation I had open and the reply I was writing stay as they were. A kanban with a conversation open waits until it is closed, as it does every minute.
- What I filter on otherwise than a board, a value more, a value taken away or another, is mine: it follows me onto every board and sub-board, and to my next visit, until I remove it with the cross of the button of the filters, which counts only that ([decision 0118](decisions/0118-a-member-s-filters-follow-them-from-board-to-board.md)). A board's own filter is not mine: it stays on that board. The menu of the filters unfolds the things filtered on, and ends with *Reset*, which removes mine, and *Apply*, which closes it. What makes a board, the step of a step or the value of a sub-board, my filters leave as it is.

### US-98 — See what moved since a moment
**As** a member, **I want** a board to highlight the conversations that changed since a moment I choose, **so that** I see at once what came in and what left while I was away, mine and my team's.

- A change is an email of theirs that came in or one of ours that left; a move between steps, a value set and a draft are not ([decision 0082](decisions/0082-a-board-highlights-what-changed-since-a-moment.md)). I choose the moment beside the filters: the last 15 minutes, hour, 4 hours, today, since yesterday, the last 7 days, or nothing; and whether what did not change is faded or left out. Until I choose, nothing is highlighted, and each card says how many of its emails are unread where it would say what changed; once I highlight a moment, the cards say what changed since and no longer what is unread ([decision 0112](decisions/0112-a-member-reads-an-email-and-its-mailbox-is-told.md)).
- A card that changed says it at its end: *2 new of 7*, or *sent by Marc*. A column of the kanban and a step of the menu show a badge of how many changed in the place of their count.
- *Since my last visit* is said with its time; the menu says what a visit is, and *I have seen everything* makes my last visit now, so that what changes from then on is highlighted ([decision 0083](decisions/0083-a-member-is-told-what-changed-since-they-last-looked.md)). I have one last visit, whichever board I look at, and one control for it, beside the name of the product at the top left (on a phone, where that name is not shown, beside the title of the board): what I chose to highlight, and since when, is the same on every board, and *I have seen everything* is said of all of them. In the menu, each board I kept and each step says in blue how many of its conversations changed since then, thirty days back at most ([decision 0106](decisions/0106-a-member-has-one-last-visit-and-one-since-control.md)). A fetch that brought emails in offers to show them: what changed since the shortest moment that goes back to the oldest of them ([decision 0085](decisions/0085-an-email-is-dated-when-it-came-into-its-mailbox.md)).
- Opening a conversation, a band above its first email since that moment says *Since 09:12*, and every email under it is open.
- Whose turn it is, they wrote, we wrote or we are drafting (where a reply waits), is a filter of the menu, first among those of the process with where a thread stands, before my attributes ([decision 0113](decisions/0113-who-wrote-last-is-a-filter-of-the-menu.md)).
- *Unread*, in the same menu, leaves only the conversations one of whose emails is unread, and *Read* the others, on any board, with my other filters. In a list of what is unread, the one I open stays in its place once read, until I open another ([decision 0155](decisions/0155-what-is-unread-is-a-filter-of-the-menu.md)).

### US-92 — Share a board with the organisation
**As** an administrator, **I want** to share a board with every member, **so that** the team looks at its mail the same way.

- A board is its owner's alone unless an administrator shares it. A shared board is managed by administrators.
- Through a shared board, each member sees only the conversations of mailboxes they may use.
- When the member who shared a board leaves, the board stays with the organisation.

### US-97 — Put my boards in order
**As** a member, **I want** to arrange the boards of my menu, **so that** the ones I work from most come first.

- I drag a board of the menu and drop it where I want it; a line shows where it will land. With the keyboard, Alt and the up or down arrow moves the board that has the focus.
- The order is mine: arranging my menu changes nobody else's, even for shared boards.
- Until I arrange them, shared boards come first, then mine, each in the order they were made. A board made or shared later comes last.

### US-9A — Let an AI agent work on one board
**As** a member, **I want** to give an AI agent of mine access to one of my boards, **so that** it reads the conversations there, says what matters and drafts my replies, and sees nothing else of my mail.

- **Settings → AI agents** is where I make a key: the agent's name, the board, for how long, and the attributes it may set, none unless I tick some. The key is shown once, in the commands that hand it over. The screen warns that what the agent reads goes to its own AI provider ([decision 0160](decisions/0160-an-ai-agent-reads-one-board-with-a-key-of-its-own.md)).
- Nobody makes one until an administrator allows AI agents, on the same tab. Allowed no more, every key stops at once.
- The agent sees the conversations the board shows me, with their files, and no other. Reading marks nothing as read.
- Its reply waits as a proposal does (US-34): I send it or not. It never replaces a draft of mine, and sends, moves and deletes nothing.
- When the board filters otherwise, the key is paused until I confirm it. I see when each key was last used, and revoke one when I want.

### US-93 — Give conversations our own attributes
**As** an administrator, **I want** to define the attributes we organise ourselves by (a topic, an assignee, urgent or not), **so that** boards can show our mail the way we work.

- **Configuration → Properties** lists the organisation's attributes (the page was first called Attributes, then Sorting; the interface calls them properties, the specification and the code attributes). One is pre-configured, with a name and values that are fixed, because the application relies on them: **Stands in** (to sort, in our camp, in their camp, solved, archived). The others are the organisation's own. It starts with none: those it is furnished with when its administrator says what bothers them about email (US-08), such as **Priority** (high, normal, low), are named in their language, and like any attribute I make, I rename them, change their values, or delete them.
- A new attribute is a choice among values I type, or a member of the organisation, each said as the other members see them: by the name they gave, or by their address when they gave none (US-60). Each value of a choice has a colour, chosen from its dot. The values of **Stands in** start with theirs, and I change them the same way: it is all I change of it. Its page is also where an administrator chooses the workflow, the words its values are said in (US-24). Where a value is shown (the list of attributes, an email, the lists of emails) it is a chip in its colour.
- A member gives a conversation its value for an attribute (US-95). Nothing else does: neither the AI, nor a rule.
- A “member” attribute has no values to type.
- A value keeps what it means while I change the others: renamed, recoloured or with values added or removed beside it, it stays on the conversations, boards and rules that have it. A value I remove leaves the conversations that had it with none, as an attribute deleted does; given again by the same name, it is theirs again ([decision 0152](decisions/0152-a-value-keeps-its-key.md)).

### US-94 — *(Gone.)* Sort with rules
Attributes were decided by rules written in Elo, with an editor, a trial on recent emails and a way to apply a rule again; a rule of **Stands in** set automated mail aside at fetch. All of it went, to get back to something simple: a member sorts, and nothing else does ([decision 0043](decisions/0043-nothing-sorts-an-email-but-a-member.md), which says what would bring rules back).

### US-95 — Set an attribute by hand
**As** a member, **I want** to set or change the value of an attribute on a conversation, from any of its emails, **so that** it shows on the right boards and stays when somebody writes again.

- Under the header of an email, a tool bar as wide as the email holds each attribute but **Stands in**: its name and its value as a chip; an attribute without a value is offered with a “+”.
- A click on an attribute opens its values to choose from, “no value” included.
- A value is the conversation's ([decision 0044](decisions/0044-an-attribute-says-something-of-a-thread.md)): every email of the thread shows it, the one that arrives later too, and changing it from one changes it for all.
- In a list, each line shows its values for the organisation's own attributes, its priority among them.
- A conversation has no value for an attribute until a member gives it one: no priority either.
- Several emails are given a value at once (US-27).
- Where a thread stands is not set this way: a member moves it (US-24).

### US-96 — Filter a board on any attribute
**As** a member, **I want** a board to filter on the organisation's attributes, **so that** a board is "Sales, in our camp" or "Assigned to me".

- The board form has one line of values per attribute; within a line any ticked value matches, and a line with nothing ticked keeps every email.
