# 0107 — An email shows the images its message carries

> **Supersedes, of [0091](0091-an-email-shows-its-images-but-not-the-one-that-only-tracks.md) and [0013](0013-an-email-is-shown-as-written-in-a-document-that-does-nothing.md),** the rule that an image an email refers to by `cid:` is not shown. The rest of both stands.

## Context

An email shown as written showed its hosted images (0091), but not those its message carries as files and its HTML names by Content-ID (`<img src="cid:…">`): the logo of an Outlook signature (`image001.png`), an image pasted in Gmail. saras keeps the description of a file and never its content, and the document is served in a sandbox that is no origin of ours, which may ask nothing of saras. The product owner, reading Gmail mail in Klaro Inbox, asked for those images: a signature or a screenshot showed only its alternative text, or nothing.

## Decision

**When the HTML of an email names files of its message, ReadEmailAsWritten reads them again from the mailbox and puts them in the document as data**, as it already shows an image the HTML carries in itself (`data:image/…`).

- **One reading of the message**: every Content-ID the HTML names, each once, at most twenty, asked of the mailbox at once (`MailProvider.files`, which also hands over a file opened from the header: `ReadAttachedFile` asks it for one place). An IMAP mailbox fetches the message once; Gmail reads it once, and asks apart for each file it keeps apart.
- **Only an image a browser shows without running anything of it** becomes data: PNG, JPEG, GIF, WebP. An SVG, or anything else, is held back as before.
- **A file is shown whatever its size**: it is read by whoever opens the email, from their own mailbox, and tells its sender nothing. The rule on what only tracks is for images hosted elsewhere.
- **A mailbox that cannot hand files over, or does not answer, shows the email without them**: the document is never refused for its images. What failed is logged by the numbers of the email and its mailbox, nothing of the mail.
- **Nothing is kept.** The document is served `no-store`, as it was.

## Alternatives

- **Generalise ReadAttachedFile**: the frame asks `/api/emails/:id/attachments/…` for each image. A sandboxed frame has no origin: its requests are cross-site, and the session cookie (`SameSite=Lax`) does not go with them; letting it would mean `allow-same-origin`, which 0013 rules out, or a cookie any site may send. What was generalised is what both need of the mailbox: `attachment` became `files`, by place or by Content-ID.
- **An address that carries its own key**, signed with `APP_SECRET`, for each image. The frame could ask for it without a cookie; but anybody holding the address could, for as long as it lasts, and it is one more secret in an address, which no log must hold.
- **Keeping the Content-IDs at fetch, and the images too.** saras keeps the description of a file only: keeping an image is keeping content of a mail, erased with it past retention. The Content-ID alone would save nothing: the mailbox is read either way.
- **Keeping 0091**: the names in the header open them. What the product owner asked to change.

## Consequences

- Opening an email whose HTML names files reads its mailbox: ReadEmailAsWritten takes its transactions itself (`within_call`), and holds none while it asks. An email without such an image asks nothing more.
- Gmail and IMAP mailboxes show them; a Microsoft mailbox keeps no HTML, and hands no file over (deviation 15).
- Past retention, the HTML is erased, and nothing is read.
- US-25 says so. A server of the previous version shows the same emails without those images.

## What would reverse this

Opening an email made slow by its mailbox: images then come after the document, by an address of their own. Or a mailbox that charges for each reading.
