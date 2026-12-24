# 0158 — Help is behind a question mark, and opens in a dialog

## Context

The page of the sorting rules had to say which rule applies when several match a conversation, and said it in a paragraph above its tables: three lines on a wide screen, seven on a phone, read once and in the way ever after. The product owner asked for less text on the screens, and for one pattern for contextual help.

## Decision

**What explains a screen is not written on it: a question mark beside the words it explains opens it in a dialog.**

- **`HelpButton` is the one there is**: a ghost button with the glyph `circle-question-mark`, after a title (`help` of a `PageHeader`) or a label. Its name is the question it answers, and so is the title of its dialog, an `infoDialog`.
- **What must be read before acting stays on the screen**: a warning, an error, a refusal, what an empty screen says.
- **It holds for what is written from now on.** The introductions and hints already on other screens move when their screen is next changed, or when asked.

## Alternatives

- **A paragraph on the screen**, muted. What was built first, and refused.
- **A tooltip.** A phone has no pointer to hover with, and it holds no list.
- **A disclosure that unfolds in place** (`Disclosure`). It moves what is under it, and its closed line is still a line of text on the screen.
- **A light bulb.** It says a tip as much as help; a question mark is read as help everywhere.

## Consequences

- The page of the rules has its help after its title, for the moment its tab shows. The style guide shows the button among the dialogs.
- `CLAUDE.md` and [the design](../4-design.md) say the rule. No test holds it: whether a sentence explains or warns is read, not computed.

## What would reverse it

Members who ask what the help already says: then it is not found, and that screen needs better labels before it needs its paragraph back.
