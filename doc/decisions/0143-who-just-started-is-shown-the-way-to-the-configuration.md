# 0143 — Who just started is shown the way to the configuration

## Context

Getting started ends on the board ([0137](0137-an-organisation-is-furnished-from-what-bothers-its-founder.md)). The configuration, where everything proposed is changed by hand, is behind the name of who is signed in, which a newcomer has no reason to press. Starting over is in Settings → Organisation, behind the password and the name typed ([0141](0141-an-organisation-is-reset-to-be-furnished-again.md)): right for an organisation that holds months of sorting, heavy for one made five minutes ago by somebody trying answers.

The product owner asked for a closable widget at the foot of the menu after a recent start: the way to the configuration, starting over without that ceremony, and, when closed, a word on where the configuration stays.

## Decision

**For seven days after an organisation is furnished, its administrator is shown a tip in the menu, and may reset it with a confirmation alone.**

- **The tip** (`NavTip`) sits above who is signed in, on a wide screen, for the administrator on the browser that ended the path. It leads to the configuration and offers *Start over*. Its × sends it away for good, and a notice then says the configuration stays behind their name.
- **An organisation says when it was last furnished** (`organizations.furnished_at`, migration 0055): ApplyFurnishing notes it, a reset clears it.
- **ResetOrganization asks neither password nor name of who gives neither, while the organisation was furnished seven days ago at most.** Given either, or later, it asks both as before. The browser's tip lasts the same seven days.

## Alternatives

- **No ceremony at all for a reset.** An administrator's session can already delete every rule and board one by one; but a reset does it in one request, to months of sorting, and the deletion beside it asks.
- **The browser alone decides**, the server resetting whoever asks without a password. What protects an organisation would be a flag in a browser's storage.
- **Say in the profile that the organisation was just furnished**, and show the tip on every browser. One fact more told to every member at every page, for a tip that only who went through the path needs.
- **Generalise ApplyFurnishing with a way to wipe first**: 0141 says why not.

## Consequences

- One column, null for every organisation there is; no table, no operation. A server of the version before neither reads nor writes it: an organisation it furnishes is asked the ceremony.
- A wrong guess is counted of who asks with nothing once the seven days passed, as of a wrong password.
- The tip is not shown on a phone, whose menu has no foot; the page of the configuration is listed there.
- The seeds were made before: their organisations were furnished never, and are asked the ceremony.

## What would reverse this

Administrators who reset by mistake within the week: then the tip asks the name too, or is no place to start over from.
