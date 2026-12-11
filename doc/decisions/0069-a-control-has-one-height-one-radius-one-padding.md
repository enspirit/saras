# 0069 — A control has one height, one radius, one padding

## Context

The filters of the process were built in a few days, widget by widget: a switch round as a pill and 34 px tall, a filter on a grey ground with square corners and 36 px, *More filters* and *Clear* at 28 px without a frame, *Keep as a board* at 28 px with one. Five things on one line, four heights, three radii, three grounds. The product owner called it ugly from the point of view of a design system, and was right.

It was not that line alone. An audit of the sheets found, each drawn by hand in the sheet of the component that needed it: five crosses (a chip, a search field, a selection, a value in a menu, a value picked), four menus (the values of an attribute, the grouped menu, the pick menu of a condition, the conditions said), three switches (the segmented one, the views of an email, the path of the workflow), and four quiet buttons. Fields had one radius and buttons another. The tokens named the three heights of a control, and nothing said what a control was.

## Decision

**Whatever is pressed or typed in is a control, and a control is made of what the design system has.**

- **One height in three steps**: 28 px in a tool bar, a row or a menu; 36 px on the line of a title and in a form; 44 px for the one action of a screen. Controls on one line have one height: the filters of the process are all 36 px.
- **One radius**, `--control-radius` (the brand's); what a control holds, a segment or the row of a menu, has `--control-radius-inner`. **A pill is a label**, a value, a state, a badge, and never a control: the switch and the path of the workflow lose theirs.
- **One padding per height**, `--control-pad-sm`, `-md`, `-lg`.
- **One of each thing**: `Button` (with `trailing` for the value it has, `ghost`, `flush`), `ClearButton` for every cross, `Segmented` for every switch, `Menu` for whatever opens under a button, `Joined` for controls that are one thing in one frame. The filter bar, the attribute bar, the selection bar, the conditions of a board, the search field, the chips, the recipients, the views of an email and the path of the workflow are built from them.
- **The style guide has a card of the controls side by side**, at each height, with the filters, the attributes and a menu: where a difference is seen before it is shipped.

## Alternatives

- **Fix the line of the filters only.** Rejected: the next widget would have been drawn by hand again, and the audit shows that it is what happened each time.
- **Pills for controls, as the switch had.** Rejected: values and states are pills already, and a filter holds values; a pill in a pill reads as nothing. The brand sets one radius, and it is the buttons'.
- **Small controls (28 px) on the line of a title.** Not taken: the product owner had asked for that line to be taller, and 36 px is what a title of 22 px stands beside.
- **A row of a menu as tall as a medium control.** Not taken: a menu of fifteen values would scroll where it does not have to. To revisit for touch.

## Consequences

- A brand's radius now reaches the fields, the switch and the path of the workflow, which had their own.
- The rows of the menu of an attribute are 28 px where they were 36.
- `test/unit/design-system.test.ts` holds that no component draws a cross of its own, and that nothing pressed and as tall as a control is a pill.
- What is still drawn by hand and is not a control of a line: the eye of a password field, the action of a toast, the colour swatches.

## What would reverse it

A control that needs a height between two steps on a line where it stands alone, which would then be a fourth step for all and not a number in its sheet.
