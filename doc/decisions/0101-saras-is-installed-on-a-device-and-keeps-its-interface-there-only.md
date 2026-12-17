# 0101 — saras is installed on a device, and keeps its interface there, never a mail

## Context

Members read and answer mail on a phone. saras was a page of a browser there: an address to type, the browser's bars around it, and the browser's own error page without a connection. A browser installs a web application that says what it is (a manifest) and answers without a connection (a service worker): an icon on the home screen, a window of its own.

What was already there made it cheap. The interface is one page whose addresses are after a `#`, so one address starts it all; a member signs in to saras itself, with a cookie the browser keeps; and every page loads only its own files (`default-src 'self'`), which covers a manifest and a worker served by saras.

Two things were open: what a device keeps, since a worker can keep anything a page reads; and how a member gets a new version, since a worker that answers from what it kept can show an old interface for days.

## Decision

**saras says how it is installed, and a worker keeps the files of its interface on the device: nothing the API answers is ever kept there.**

- **The manifest is said from the brand folder**, at `/manifest.webmanifest` (`src/tooling/http/manifest.ts`): the `name` of `brand.json`, an optional `shortName` for under the icon, and the colour of the page (`--brand-canvas` of `theme.css`, when it is a plain colour) for the screen a device shows while the application starts. An installation is installed under its own name. The icons are files of the brand folder, `icon-192.png`, `icon-512.png` and `icon-maskable.png` (which a phone of Apple takes too); what a brand lacks is the default brand's, as for every file of it.
- **The worker asks the server first, always** (`web/worker.ts`, served as `/sw.js`): what it kept answers only when the server cannot be reached. A new version is shown as soon as it is deployed, as before, and a designer still refreshes the page to see a change.
- **It keeps the files of the interface only**: a `GET` of the address of saras that is not under `/api`, whose answer does not say `no-store` (`web/kept-interface.ts`, a table of cases). Every answer of the API says `no-store` already. So no mail, no name of a sender, no list of threads is on a device: the server alone erases what it holds at the end of its retention, at a sign-out, at the end of a membership, and it could erase no copy.
- **Without a connection, saras says so** in its own words, with a way to try again, in place of the sign-in page or the browser's error: nobody was signed out.
- **What is kept is that of one build.** The worker is marked with a digest of the interface it was bundled with (`scripts/build.ts`), and forgets what another build kept when it takes over.
- **The colour around the page is the page's**: `theme-color` is read from the page as drawn, light or dark, since colours are written in the tokens only.

## Alternatives

- **Keep threads on the device, to read without a connection.** What members would ask for first. Not taken: a copy the server cannot erase breaks the retention saras promises, and a phone is what gets lost. It would be a decision of its own, with what erases the copy.
- **Answer from what was kept, and fetch the new version behind** (stale-while-revalidate, or a list of files kept at install). Faster on a slow network. Not taken: a member would work a day in an old interface against a new server, and it takes a prompt to reload at a calm moment, a second version alive beside the first, and a way out of a worker gone wrong. Asking the server first has none of these, and costs what a page costs today.
- **A manifest as a file of the brand folder.** No code. Not taken: the brands there are would be installed as "saras" until each wrote one, and the name would be said twice.
- **Colours of the manifest in `brand.json`.** Said twice again; the theme has them.
- **Notifications of new mail.** Left out on purpose: the server would have to send them, and what a locked screen may say of a mail is a decision of its own.

## Consequences

- A member installs saras from the menu of their browser (on a phone of Apple: Share, then *Add to Home Screen*). Nothing in the interface offers it yet.
- The interface is the same in a browser and installed. On a small screen it changed with this, see [the design](../4-design.md#5-components): the bar holds the steps where it is somebody's turn, the page keeps clear of a phone's notch, and what is pressed is taller under a finger.
- A sign-in at a mail host (Google, Microsoft) leaves the application and comes back to it by an address under `/api`, which the worker never answers. On a phone of Apple an installed application keeps its cookies apart from the browser: whether the way back finds the session there was not seen on a device, and is the first thing to try.
- A brand folder may hold the three icons and a `shortName`. Without them an installation is installed under its name, with the icon of saras.
- The chart, the image and the env files do not change: the worker is a file of `public/js/`, built with the rest. It needs HTTPS, or `localhost`; elsewhere saras is the page it was.
- A server of the previous version serves no worker: a device that had one keeps it, and it goes on asking the server first.

## What would reverse it

- If members ask to read mail in a train: keeping threads on the device, with what erases them, by a record of its own.
- If saras is seen to start slowly on a phone because every file is asked for again: answering from what was kept, with what tells a member of a new version.
- If a worker in the field is seen to keep a member on a broken interface: a worker that unregisters itself, served in its place.
