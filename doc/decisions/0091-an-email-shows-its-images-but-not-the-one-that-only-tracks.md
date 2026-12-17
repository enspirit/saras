# 0091 — An email shows its images, but not the one that only tracks

> **Superseded in part by [0107](0107-an-email-shows-the-images-its-message-carries.md):** an image an email refers to by `cid:` is shown.

> **Supersedes, of [0013](0013-an-email-is-shown-as-written-in-a-document-that-does-nothing.md),** the rule that no image hosted elsewhere is loaded. The rest of 0013 stands: the document is rebuilt from a list, and runs nothing.

## Context

Decision 0013 held back every image an email did not carry in itself, with no button to load them, since loading one tells its host that the email was opened, when, and from which address. It named what would reverse it: members asking for hosted images. The product owner asked for them, by default: a newsletter, an invoice or a signature made of hosted images showed only their alternative texts, and members went back to their mail client to see them.

## Decision

**An image hosted elsewhere is shown**, as a mail client that loads images shows it: written with `https:` or `http:`, or with no scheme, read as `https:`. The document's policy lets it ask any host for an image, and for nothing else (`img-src data: https: http:`).

**No request it makes says where it is made from.** The document is served with `Referrer-Policy: no-referrer`, says so in its head, and every image it shows carries `referrerpolicy="no-referrer"`: a host learns neither the address of the installation nor the number of the email.

**An image that shows nothing is still held back**: 0 or 1 pixel wide or high, by its attributes or its style, or hidden by its style. It is there only to tell the sender that the email was opened, and holding it back costs nothing a member can see. The member is told when one was.

## Alternatives

- **Keeping 0013**: no hosted image. What the product owner asked to reverse.
- **A button per email**, "Show images", as most mail clients do by default. It keeps the sender in the dark until a member chooses; it is one click on every newsletter, which is what was asked to go.
- **A setting**, per member or organisation, images shown or not. A second way the interface behaves, to document, to test and to explain; it can be added if members ask for the old behaviour back.
- **Fetching images through the server**, as some webmails do. The sender would no longer see the member's address, only the server's, but would still learn the email was opened; and the server would fetch, on behalf of a stranger, any address an email names. Not without a decision of its own on what it may reach.
- **Showing every hosted image, pixels included.** A pixel shows nothing: loading it serves only the sender.

## Consequences

- Opening an email shown as written may tell its sender, through a visible image, that it was opened, when, and from the member's network address. A tracker that is a visible image (a logo with a code in its address) is not caught; only those that show nothing are. "Text only" loads nothing.
- `hostedImagesHeld` of `ReadEmail` says that such a pixel was held back, no longer that any hosted image was; its name stays, and the specification's types do not change.
- An image an email refers to by `cid:` is still not shown in the HTML: it is a file of the message, opened from the header.
- The user story US-25 and the design of the reading pane say so; a server of the previous version shows the same emails without their images.

## What would reverse this

Members, or an operator, who want no sender to know when an email was opened: a choice made per email or per organisation, said for what it tells the sender. Or images used to reach what a browser should not (an address of the member's own network): the policy then narrows to `https:`, or images go through a proxy.
