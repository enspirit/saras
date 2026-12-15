# 0087 — A prompt is a ready reply, and an organisation may use no AI at all

## Context

A prompt tells the AI how to write a reply: its name, when to use it, its instructions, and the emails it suits by their attributes ([user stories](../1-user-stories.md)). Everything about writing went through the AI, so an organisation without a key had nothing to help it write, and one that wanted no AI had no way to say so: *When the AI writes a proposal* offered *when I ask* or *at fetch*.

Many replies are the same reply every time: a delivery delay, an acknowledgement, a polite refusal. What they need is a text with a few passages to fill, not a model. A second system beside the prompts, *templates*, would have given members two lists to choose from and administrators two pages to keep, for one question: how do we answer this kind of email? The exploration of the directions is in [the mockup](https://claude.ai/artifact/Hp8hddj9K6ExuA5nCRBc2e), where the product owner chose the model of one and the menu of another.

## Decision

**A prompt is a ready reply: it has a text to insert, advice for the AI, or both. An organisation may choose that the AI never writes.**

- **A ready reply has a text, instructions, or both.** The text is the reply as it should leave, the passages that change between square brackets: `[first name]`, `[order number]`. The instructions are today's, now optional when there is a text. Neither alone is required; one of them is.
- **Members see the text** of each ready reply, as they see its name and when to use it, since they insert it. The instructions stay the administrators'.
- **Inserting needs no AI.** The editor's toolbar has a *Ready replies* menu, of those that have a text, the one that suits the email first, by its attributes as before. Choosing one puts its text where the cursor is. A new email has it too.
- **The AI writes in the shape of the text.** *Write with* a ready reply that has a text gives the AI the text as a model to follow, its passages in brackets to fill from the email where the email says them and to leave where it does not. A ready reply with instructions and no text is what a prompt was: the AI writes the whole reply.
- **Blanks are filled in a dialog.** The composer already counts the passages in square brackets still to complete, whoever wrote them: the AI writes one where information is missing. It now offers to fill them in one dialog: each blank once, `[first name]` and `[my name]` (`[prénom]`, `[mon nom]`) given at once from the sender and the member. Nothing of it goes to the AI.
- ***Never* is a third way of writing.** `writing` takes `never` beside `none` (when asked) and `fetch`. Under *never*, no operation of the organisation asks the LLM: CheckTypos, ImproveStyle, WriteWithPrompt, RequestProposals and the proposals at fetch are refused, or prepare nothing. The interface shows no AI at all, not even the notice that the AI is not set up. Ready replies, their attributes and the dialog stay. A key that was set stays sealed and unused.

## Alternatives

- **Generalise the prompts** (taken). A template is what a prompt with a text and no instructions would be: a name, when to use it, the emails it suits. Two columns, one now optional and one new, are a migration, not a second model.
- **Templates beside the prompts.** Two lists in the composer, two forms in Writing, and two ways of saying which emails each suits: the second model [0072](0072-a-member-writes-an-email-that-answers-none.md) made of a reply, and [0078](0078-what-a-member-writes-is-kept-in-one-table.md) had to undo.
- **A kind per ready reply** (text, AI, or both, chosen first). What the mockup called A. The kind is said by what is filled in; asking for it first is a question more for nothing.
- **Parts written by the AI inside a text** (B). The most powerful, and two kinds of blanks to learn, with long instructions squeezed into a chip in the middle of a sentence.
- ***Never* as the absence of a key.** A key may be the server's, shared by every organisation; an organisation that wants none cannot unset it. And a missing key is a lack to fix, which the interface says; *never* is a choice, which it does not.

## Consequences

- Migration 0035 adds `prompts.reply_text`, empty by default, and lets `system_prompt` be empty. A server of the previous version reads the prompts as before, ignores the text, and is never given a prompt without instructions unless this version made one: it would then send instructions that say nothing, which the rules of a reply it adds still frame.
- `organizations.automation` takes `never`. A server of the previous version reads it as neither `none` nor `fetch`: it prepares nothing at fetch, and still answers the help asked for. Both run side by side only while one replaces the other.
- What sweeps a prompt sweeps its text with it, being a column of it: the deletion of an organisation. The seeds keep their texts empty, which is what an existing prompt has; giving the demo's ready replies texts is a change of `scripts/demo/demos.ts` and a rebuild of its seeds, left for later.
- The specification of CreatePrompt, EditPrompt, ListPrompts, ChooseWriting, CheckTypos, ImproveStyle, WriteWithPrompt and RequestProposals says it.
- The interface calls them *ready replies*; the code, the API and the specification keep *prompt*, which is the name of the module.

## What would reverse it

Administrators who write long texts and want each passage handled apart, some by the AI and some kept word for word: then B's parts written by the AI inside a text. Members under *never* who ask for the spelling check alone: then *never* lets that one help through, which sends only what they wrote.
