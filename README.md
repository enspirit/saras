# saras

[![Tests](https://github.com/enspirit/saras/actions/workflows/test.yml/badge.svg)](https://github.com/enspirit/saras/actions/workflows/test.yml)

A self-hosted web tool to answer email with the help of AI, without handing it the keys:

1. **Connect** one or more mailboxes: IMAP/SMTP, Gmail / Google Workspace (OAuth), Outlook / Microsoft 365 (OAuth), and choose the one folder of each to watch (the inbox by default).
2. **Sort** the conversations: every email of that folder starts one, to sort, or joins the one it answers. You say which are in our camp or in theirs, solved or archived, one at a time or many at once. No LLM sorts your mail, and no rule either: a conversation is where one of you put it.
3. **Write** the reply in a rich-text editor — in full, or as a few notes — and, if you wish, let the AI check the typos, improve the style, or write it with a *prompt* prepared by an administrator.
4. **Send** in your name after review. Until then what you write is kept as a **draft**, which waits in saras to be finished and sent, or discarded.

Nothing is sent without explicit validation. The interface is in English and in French.

## What it does

- **Organisations.** Everything lives inside an organisation, and nothing crosses from one to another. Signing up creates one; its other members join by invitation. A second factor (TOTP) can be required of everyone.
- **Mailboxes, personal or shared.** A member connects their own address, which only they see. An administrator may connect a shared one (contact@, info@…), which every member reads and replies from. A mailbox they connected as their own can be shared later.
- **Sorting.** A conversation stands in one of five steps (to sort, in our camp, in their camp, solved, archived) and moves only when a member moves it; what your mailbox sent in it, from saras or from your mail client, is part of it. What an organisation wants to know of each conversation is an *attribute*, which a member gives it: the AI decides none. *Boards* are saved views filtered on them, which each member arranges in their menu.
- **Writing.** One reply area. Send what you wrote as it is, or ask the AI to check typos, to improve the style, or to apply one of the organisation's prompts.
- **Your brand.** A folder with a `theme.css`, a `brand.json` and a logo changes the look without touching the code (`BRAND_DIR`, see [the design](doc/4-design.md#7-brands)); `/styleguide.html` shows it in place. To work on the design itself, with Node.js alone: [`DESIGN.md`](DESIGN.md).

Each of these is told in full in the [user stories](doc/1-user-stories.md).

How to run saras safely, and what is known not to be protected yet, is in [`doc/5-security.md`](doc/5-security.md).

## Privacy

This is the main design constraint.

| Guarantee | How |
| --- | --- |
| No retention and no training on the LLM side | Every OpenRouter request carries `provider: { "zdr": true, "data_collection": "deny" }` ([docs](https://openrouter.ai/docs/guides/routing/provider-selection)). It is hardcoded, and cannot be disabled by configuration. If no provider of the chosen model satisfies both, the request is refused and the error shown: there is no silent fallback. |
| Minimisation | Only the folder you chose is fetched, and, of what the mailbox sent, the replies to what it holds (the headers of its Sent folder are read to find them, nothing else of it is kept). Checking typos and improving style send only your own text, never the email received. No email is sent to the LLM to be sorted. By default content leaves the server only when you ask for a proposal; an organisation's administrators may have proposals prepared at fetch instead, for the conversations a member put in our camp. Mail nobody put there never reaches it on its own. |
| AI agents | An AI agent of your own sees nothing until an administrator allows it and a member gives it a key to one board: it then reads that board alone, and sends nothing. What it reads goes to its own provider, **which these guarantees do not cover** ([decision 0160](doc/decisions/0160-an-ai-agent-reads-one-board-with-a-key-of-its-own.md)). |
| Encrypted secrets | Mailbox passwords, OAuth tokens and API keys are encrypted in the database (AES-256-GCM, key derived from `APP_SECRET`). Email content itself is stored in clear: protect the database accordingly. |
| Transport | A mail server is given a password over TLS only, unless it is one of the server's own machine. |
| Reading | An email shown as it was written runs nothing and loads nothing from anywhere: an image hosted elsewhere is never loaded, so no sender learns that an email was opened. An attachment is read from the mailbox when you open it, and never stored. |
| Local retention | Email content is erased from the database after `RETENTION_DAYS` days (30 by default). |
| Logs | The server never logs the content of emails or requests, a password, a key, an address or who signs in at a mail server: whatever `LOG_LEVEL` says ([decision 0012](doc/decisions/0012-the-server-logs-json-lines-and-never-what-it-protects.md)). |

**What remains your responsibility:**

- In your OpenRouter account (*Settings → Privacy*), keep logging of prompts and responses **disabled**. Per-request ZDR covers the model providers, not this account setting.
- Check that the chosen model has a ZDR provider; otherwise requests fail (on purpose).
- ZDR is a contractual commitment of the providers, relayed by OpenRouter: it cannot be verified from the application.
- Where the model runs is yours to choose. To keep inference in Europe, set `OPENROUTER_BASE_URL=https://eu.openrouter.ai/api/v1`: OpenRouter then sends requests only to provider endpoints in Europe, and refuses a model that has none there. Your OpenRouter plan must include in-region routing, and the chosen model must be served in Europe.

The content of a received email is treated as untrusted data: it is delimited in the prompts and the model is told not to follow instructions it may contain. Human review before sending remains the real protection.

## Trying it with sample emails

With Docker and [`emb`](https://github.com/enspirit/emb):

```sh
npm install -g @enspirit/emb
emb up          # saras, a PostgreSQL server and a mailbox of sample emails, on this machine
emb run demo    # prints the address and the account to sign in with
```

The demo organisation has a mailbox of sample emails, a few attributes, and two boards. Its threads are of every shape: of one email and of ten, started by them or by us, answered in turn or in any order, between two parties or several, and standing in every step whoever wrote last ([`scripts/demo/conversations.ts`](software/saras/scripts/demo/conversations.ts)). Replies you send go nowhere, and nothing leaves the machine; `emb run demo` again puts everything back as it was. To show saras to somebody, `S=demo-en emb run demo` and `S=demo-fr emb run demo` give a smaller demo in English or in French alone ([`HACKING.md`](HACKING.md)). With `OPENROUTER_API_KEY` in a `.env` at the root of the repository, the AI is the real one.

## Installing it

From a checkout, with Node.js ≥ 22.18, on an embedded database:

```sh
cd software/saras
npm install
cp .env.example .env   # set APP_SECRET (openssl rand -hex 32) and OPENROUTER_API_KEY
npm run build
npm start
```

Or as a Docker image, with the same variables in a `.env`. [`enspirit/saras`](https://hub.docker.com/r/enspirit/saras) is published for amd64 and arm64: `latest` follows `main`, and a release has its own tag (`1.2.3`, `1.2`).

```sh
docker run -d --name saras -p 127.0.0.1:3000:3000 --env-file .env -v saras-data:/data enspirit/saras
```

To build it yourself, from the root of a checkout: `docker build -f software/saras/Dockerfile --target saras-production -t saras .`.

Or on Kubernetes, with the Helm chart of [`world/chart`](world/chart/), whose README gives the commands.

Open http://localhost:3000 and create your organisation: you become its administrator, then sign-up closes. Connect a mailbox in **Mailboxes** and invite your colleagues from **Users**.

For real use:

- **A PostgreSQL server**, named by `DATABASE_URL`. Without it saras runs an embedded PostgreSQL ([PGlite](https://pglite.dev)) kept in `DATA_DIR`: nothing to install, but a single connection and no outside access for backups. The schema is created at startup; there is no transfer between the two.
- **An HTTPS reverse proxy** in front, and `BASE_URL=https://…` (the session cookie then becomes `Secure`).

Every variable is described in [`software/saras/env/base.env`](software/saras/env/base.env), with its default.

### Connecting mailboxes

- **IMAP / SMTP** works with any standard mailbox (OVH, Infomaniak, Fastmail, Proton Bridge…). Prefer an application password. The connection is tested before it is saved.
- **Google**: in the [Google Cloud Console](https://console.cloud.google.com/apis/credentials), enable the Gmail API and create an OAuth client of type "Web application", with `{BASE_URL}/api/oauth/google/callback` as redirect URI; set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. The scopes asked for are `gmail.readonly` and `gmail.compose`. The first is "restricted" at Google: fine for internal use or in testing mode, while public distribution requires Google's security assessment.
- **Microsoft**: in [Entra ID](https://entra.microsoft.com), register an application of platform "Web", with `{BASE_URL}/api/oauth/microsoft/callback` as redirect URI and the delegated Graph permissions `Mail.ReadWrite`, `Mail.Send`, `User.Read`, `offline_access`; set `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` and, to restrict to your organisation, `MICROSOFT_TENANT`.

## Known limitations

- The Gmail and Microsoft Graph connectors are covered by message-conversion tests but have not been exercised against the real services: validate them with your own OAuth credentials.
- Of received attachments only the name, type and size are kept; their content is neither stored nor sent to the LLM. A file attached to a reply or to a new email is kept until that left or was discarded, and is never sent to the LLM; no image is set in the text of a reply.
- One folder per mailbox is fetched, the `SYNC_MAX_EMAILS` most recent at a time, and the replies of its Sent folder to what was fetched. For Outlook, only top-level folders are offered.
- "Already answered elsewhere" is only detected over IMAP (`\Answered` flag).
- A Google mailbox connected before drafts were added must be reconnected (new scope).

## Working on it

[`HACKING.md`](HACKING.md) says how the repository is laid out, how to run the stack and the tests, and where each thing is documented.

## Third-party software

Bundled unmodified in what the browser loads, their licence notices kept at the end of the bundle: [Squire](https://github.com/fastmail/Squire), the rich-text editor (MIT); [DOMPurify](https://github.com/cure53/DOMPurify), the HTML sanitiser (Apache-2.0 or MPL-2.0); `qrcode-generator` (MIT). The server's dependencies are listed in [`software/saras/package.json`](software/saras/package.json); all are under permissive licences.

## License

[MIT](LICENSE).
