# 0129 — The workflow is chosen on "Stands in"

> **Supersedes, of [0109](0109-an-organisation-chooses-its-workflow-in-its-settings.md),** where the workflow is chosen: Settings → Organisation. The rest of [0066](0066-an-organisation-chooses-the-words-of-its-workflow.md) stands.

## Context

The workflow is the words the values of **Stands in** are said in: its steps. The attribute has a page of its own, under Configuration → Sorting, which showed those words as fixed and their colours as the only thing to change, while the choice of the words was elsewhere, in the settings of the organisation. An administrator who looked at the steps did not find what names them; one who looked at the settings found a choice about sorting among the name of the organisation and its deletion. The product owner asked for the workflow to be chosen on **Stands in**.

## Decision

**An administrator chooses the workflow on the page of the attribute *Stands in***, in a card of its own above the form of its colours.

- **The same choice** as in 0109: each workflow under its name, with the steps of its path in its own words, the one in force chosen. Choosing another applies it at once, says it was saved, and shows the page again, the values of the form in the new words.
- **Settings → Organisation** holds its name and its deletion.

## Alternatives

- **Keep it in Settings → Organisation** (0109). The choice stays among the other choices of the organisation, away from the steps it names.
- **Both places.** One act in two places, as *I have seen everything* was ([0108](0108-i-have-seen-everything-is-said-in-one-place.md)).
- **The workflow as a field of the form, applied on Save.** The colours of the values would be saved with it, and the values shown in the old words until then. Kept at once, as before.

## Consequences

- No operation, no specification, no migration: the browser alone. ChooseWorkflow is the same.
- US-24, US-63 and the attributes' stories say so; so does [the design](../4-design.md).

## What would reverse this

The labels of the steps becoming the organisation's own, typed on this page: then the workflows offered are what the values start from, and the choice is a way to fill them, not a card of its own.
