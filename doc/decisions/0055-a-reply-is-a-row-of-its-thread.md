# 0055 — A reply is a row of its thread, and the reply area is closed until asked

> **Partly supersedes [0051](0051-the-emails-of-a-thread-are-the-rows-of-one-sheet.md)**: the reply area is no longer shown with the thread, nor under it; it no longer answers the latest email until told otherwise, and no notice says which email it answers.

## Context

The reply area was a panel docked under the thread, open as soon as a thread to answer was shown ([0051](0051-the-emails-of-a-thread-are-the-rows-of-one-sheet.md)). It gave way before the email, and scrolled by itself. With a long email and a long reply, each had half a pane and a scroll of its own; the email being answered was read through a slot. A thread of seven emails began with six rows already read, the one to answer under them. A reply to an earlier email was written at the bottom of the pane, far from that email, under a notice that named it.

Twelve ways were drawn side by side before one was kept: the middle of the thread folded, or all but the last email; the reply area half the pane at most, under the email, or beside it; open at once, or closed until asked.

## Decision

- **The middle of a long thread stands behind its number.** The first email shows, and the last two: how the thread began and where it stands. The others fold into one row that says how many they are; a click makes every email a row again, and the address says so (`all`). A number stands for three emails at least. An email unfolded, answered, or with a draft waiting is never behind it (`web/pages/thread-fold.ts`).
- **The reply area is closed until asked.** A thread is opened to be read. **Reply** opens it: at the end of the sheet, for the latest email received; on the row of any email received, for that one. The address names the email answered (`reply=`), and none while the reply area is closed.
- **The reply is written on the sheet, as the row under the email it answers**, whichever email that is: the emails written since follow it. The reply area is the page of that row. It has no scroll of its own: the editor is as long as its text, and the thread scrolls as one. **Send stays at the bottom of the pane** for as long as any of the reply is in view.
- **What waits for an email is a row under it**: the draft kept for it (whose, its first words, when), or, for the latest email, the proposal the AI prepared. A click resumes it in the reply area.
- **Close folds the reply back to that row.** Nothing is lost: what was written is kept as a draft before the thread is shown again ([0053](0053-a-draft-is-kept-as-it-is-written.md)).
- **One reply is written at a time.** Reply on another email closes the one being written, kept as its draft, and opens the other: both show, each under its email.
- **Once sent, the reply is an email of the thread, at its date** ([0042](0042-a-sent-reply-is-an-email-of-its-thread.md)), and the thread is shown as one just opened: the reply area closed, and the latest email unfolded and in view, which is the reply. The email it answered folds: it was read, and what was just written is what the member looks for.
- **Shown again, a thread is where it was scrolled to**, and the reply being written is in view: folding a row, closing the reply or keeping a draft does not send the reader back to the top.
- **On the getting-started path, the reply area opens by itself** once the first email is put in our camp: there the reply is the next thing to try.

## Alternatives

- **Fold every email but the last.** Rejected: our last reply says where the conversation stands, and the first email what it is about; a number in the middle hides neither.
- **Keep the panel, half the pane at most.** Rejected: two scrolls remain, and a long reply is written in the smaller one.
- **The reply area beside the email.** Rejected: beside the list, the pane is not wide enough for two columns to read in, and a phone would need another way in any case.
- **Open at once, under the latest email.** Rejected: a thread is as often opened to read or to move; an editor that takes the focus stands in the way of both, and a row says what waits in one line.
- **Let each member choose among these.** Rejected: one thread view to learn, to document and to hold right; the cases that called for a variant (a long thread, a long email, a long reply, an earlier email) are all met by this one.

## Consequences

- Writing a reply takes one click more than before. A draft or a proposal that waits is one click away too, and is read before it is opened.
- A thread opened no longer puts the member in an editor: `/` reaches the search field again, which [0051](0051-the-emails-of-a-thread-are-the-rows-of-one-sheet.md) had given up.
- Every draft of a thread shows, under its email; an email with a draft is read whole when its thread is opened, for its first words.
- In a step no reply is written from, a draft still shows as a panel under its email, unfolded: no row there would resume it.
- Send stays in view through `position: sticky`, which needs the sheet to clip its corners without being a scrolling area (`overflow: clip`).
- `ReplyDock` is `ReplyArea`, a page of the sheet; `Reading` holds nothing docked.

## What would reverse it

Members who open a thread to answer it far more often than to read it, and for whom the click is one too many: the reply area would then open at once under the latest email, the rest as it is. Or a pane wide enough for an email and its reply side by side: the reply area could then stand beside the email it answers.
