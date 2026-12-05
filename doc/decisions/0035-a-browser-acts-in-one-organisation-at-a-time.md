# 0035 — A person is a member of several organisations, and a browser acts in one at a time

## Context

A person has memberships, apart from what they sign in with ([decision 0031](0031-a-session-says-which-organisation-it-acts-in.md)); what an administrator does to a member is done to a membership ([decision 0033](0033-an-administrator-acts-on-a-membership.md)); and `memberships` alone says who is a member of what ([decision 0034](0034-a-person-says-no-organisation.md)). Nobody could have a second one yet: InviteMember and the sign-up refused an address that has an account. [The brief](../multi-organisation-brief.md), 3c, says what opens it.

## Decision

**An address that has an account is invited as any other.** InviteMember refuses only who is a member of the organisation already, `409 members.alreadyMember`, and its answer is the same whether or not the address has an account.

**Who has an account joins with it**: JoinOrganization, `POST /api/invitations/join`, by somebody signed in with the address the invitation is to. They choose no password and are a member of one organisation more, with the invitation's role. Signed in with another address, they are refused, `403 invitation.forAnother`. AcceptInvitation stays what it was, for who has no account, and refuses who has one, `409 auth.emailTaken`: a link never chooses the password of an account that exists. CheckInvitation tells which of the two the link is for (`known`).

**A person who has an account starts another organisation**: StartOrganization, `POST /api/organizations`, where sign-up is open, since an organisation is made where the operator lets one be. The sign-up is unchanged, for a visitor.

**One browser acts in one organisation at a time**: its session names it. ChooseOrganization, `PUT /api/me/organization`, changes it among the person's memberships, and any other organisation is not found, whether or not there is one. Every route keeps meaning "in the organisation my session acts in". A sign-in under way at a mail host is forgotten when the organisation changes: the mailbox would be connected in the other one.

**A person signs in where they last chose to act**: a membership says when (`memberships.acted_at`, migration `0012`), and the oldest is taken until they choose.

**A person leaves an organisation**: LeaveOrganization, `DELETE /api/me/membership`, with their password, as they delete their account. Not its last administrator; and not their only organisation, `409 members.onlyOrganization`, which is DeleteOwnAccount. What they made for the organisation passes to its longest-standing other administrator, what was theirs alone there goes, and the browser they leave from acts in the oldest of their other organisations.

**`GET /api/me` lists the person's organisations**, the oldest membership first, each with its number, its name and what they are there; and tells the number of the one acted in. Nothing is removed from it.

## Alternatives

- **The organisation in the address of every route**, so that two tabs act in two organisations. Every route, every link and every specification would carry it. Not taken, for what is built. How a person looks at several at once is open ([the brief](../multi-organisation-brief.md), 3d), and its answer may bring this back.
- **AcceptInvitation for both**, the password given being the one the person has. One route with two meanings of the same field, and a wrong password would be told apart from one too short.
- **Not telling whether the address has an account** when a link is opened. The page could not say which of the two to do, and the refusal of AcceptInvitation tells it anyway.
- **Where a person last acted kept on the person.** It would name an organisation they may no longer be a member of. On the membership, it goes with it.
- **StartOrganization where sign-up is closed.** A member would make organisations the operator closed the door to.

## Consequences

- **Who holds an invitation link learns whether its address has an account on the installation**: the administrator who made it, and whoever they pass it to. Before, InviteMember told any administrator at once, by refusing; it now takes a link. B8 of [the deviation candidates](../deviation-candidates.md).
- The other browsers of a person keep acting where they did: only the one that asks changes.
- The other tabs of the browser that asks act in the organisation chosen, while they show the one before. A tab that comes back to the front asks where its browser acts, and starts over there when it is elsewhere: it never chooses an organisation, and two windows seen side by side are not covered.
- Where a second factor is required, joining and choosing ask for none: the person gave theirs when they signed in.
- A person who leaves an organisation, or is removed from it, is signed out on the browsers that acted there, and stays signed in on the others.
- Held by `test/integration/several-memberships.test.ts`, and in [the operations suite](../../tests/operations/README.md) on the Background `test/in-several`.

## What would reverse it

People who must work in two organisations side by side all day, in two tabs: the organisation then belongs in the address.
