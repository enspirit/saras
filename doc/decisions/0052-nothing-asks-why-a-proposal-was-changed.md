# 0052 — Nothing asks why a proposal was changed

## Context

A member who changed a proposal written with a prompt was asked why, in one line under the text. The reason was kept with the reply, given to the AI for that member's next proposals with the same prompt, and listed beside the prompt for the administrators, who were to fold into the instructions what held for everyone. **Settings → AI & privacy** said who read it.

The loop was not ready. A reason was written once, in passing, and then steered every later proposal of its author, with no place to read it again, correct it or take it back. A line such as "I am on first-name terms with this client" was sent with proposals for every other client. The administrators got a list to read, and nothing told what had already been folded into a prompt. And the field stood in the way of the reply: it appeared on the first change, between the text and the button that sends it.

## Decision

- **Nothing asks why.** The reply area holds no such field, and a reply, sent or kept as a draft, records none.
- **Nothing a member said of an earlier proposal is sent to the AI.** A proposal is written from the prompt, the email, the signature, and what the member wrote for this reply.
- **No list of corrections is told**: the observation ReadCorrections is gone, with its place beside the instructions of a prompt and its sentence in Settings.
- **Whether a proposal was edited is still recorded**, and counted by prompt: how often a prompt is used and how often its proposal is changed is what an administrator has to tell which instructions to rework.
- **The column `replies.change_reason` stays, unused.** The reasons given so far are kept there and read by nothing; a server of the version before still finds its column.

## Alternatives

- **Keep the field and stop sending the reasons to the AI.** Rejected: the member would be asked for something that changes nothing for them.
- **Hide the field and keep the rest.** Rejected: the reasons already given would go on steering proposals, with no way left to see why.
- **Erase the reasons given so far**, by a migration. Not done here: it is the deletion of what members wrote, and it is the product owner's to ask for.

## Consequences

- A member who always makes the same change to the proposals of a prompt has one way to stop making it: ask an administrator to change the instructions.
- A proposal prepared for a shared mailbox is written with its owner's signature, and nothing else of them ([deviation 12](../2-deviations.md)).
- A page of the version before that still sends a reason is answered as before, and the reason is dropped.

## What would reverse it

A way to learn from changes that a member can see and take back: for instance preferences a member writes for themselves, by prompt, that they read and edit in their settings; or a comparison of the proposal with what was sent, that an administrator reads by prompt, with no sentence asked of anybody.
