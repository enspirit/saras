# 0097 — A rule is written as When, Only if, Then

> **Changes the dialog of [0081](0081-a-line-of-the-senders-gives-values-and-is-written-from-any-email.md)**, whose fields grew with [0089](0089-a-sorting-line-may-speak-of-the-subject.md), [0090](0090-a-sorting-line-may-speak-of-newsletters.md) and [0096](0096-a-sorting-line-may-answer-a-reply.md).

## Context

The dialog of a sorting line showed every field for every line: what it answers, the steps of a reply, who, the subject, newsletters only, the mailbox, the step, the values. A line names one or two of them. The product owner asked to rank the dialog again, and not to show everything every time, since more conditions will come. Four candidates were drawn ([the canvas](https://claude.ai/artifact/GARgfDT3jhVJpn1MyJTD15)); the product owner chose *When, Only if, Then*, and the pre-filled dialogs in the same shape.

## Decision

- **Three parts, in reading order**, each under its title (`FormSection`): *When*, a conversation starts or they reply, and for a reply the steps it stands in; *Only if*, the conditions; *Then*, the step and the values.
- **The conditions are a list one adds to**, the one the filters of a board use (`ConditionList`): who wrote (an address, a domain, a pattern), words of the subject, newsletters, the mailbox. Only those a line has are there, and nothing is written between two: all of them hold.
- **Every line of the dialog has the same three columns** (`FormLine`): a name, a control of the form's height, and what takes the line away. A condition is such a line, and so are the step given and each value given (`ValuePairs`, one under another), so that names, controls and bins align from *Only if* to *Then*.
- **One word per thing, in the dialog and in the table**: *When*, *From*, *Subject has*, *Mailbox*, *Goes to*, in that order in both; a *rule*, where the interface said a *line*.
- **A dialog opened from an email starts with the conditions it comes from**: the address or domain, the subject, newsletters, and the mailbox the email arrived in. A new line starts with an empty *From*.
- **Taking *From* away is *anyone*; taking the mailbox away is every mailbox**, which only an administrator may write: the server says so to anyone else.

## Alternatives

- **A sentence that grows** (*When a conversation starts from … put it in …*). Rejected: it reads well with two clauses and wraps badly with four.
- **Two steps, the event first.** Rejected for now: one more click for every line, for two events; it may come back when the mailbox rules share the events.
- **A list of what the rule catches, beside the conditions.** Kept for later: it needs an observation of its own.
- **A field per condition, hidden when empty.** Rejected: each new condition would be one more field in every dialog.

## Consequences

- `web/pages/line-conditions.ts` holds the conditions; `line-fields.ts` the three parts. `FormSection`, `FormLine` and `FormLines` join the design system; the conditions of a board and of a prompt take the same lines, without the box around each nor the *and* between two.
- `boards.orValue` loses its `+`, which the button's icon already draws.
- Nothing changes on the server, in the specification or in what a line is.

## What would reverse it

A rule whose conditions depend on one another (one condition offered only once another is there), which a flat list does not say; or members who never find *Add a condition*.
