# 0160 — An AI agent reads one board, with a key of its own

> **Superseded in part by [0161](0161-one-api-and-permissions-say-who-may-do-what.md)**: an agent has no routes nor operations of its own; it asks the one API there is, whose permissions say what a key may do. What a key is, who makes one, when it opens and what it lets do stand.

## Context

A member who works with an AI agent, Claude Code say, wants it to help with their mail: read the security reports that arrive, open their files, say which come first, draft the replies. Nothing let it. The only way in was a member's session, which opens every mailbox they may use, sends, moves and deletes: too much for a program that reads what strangers write, and whose own provider reads it with it. The product owner asked for one way for any agent, with a board as the guardrail: a small context, and a scope that keeps the rest private.

## Decision

**A member gives an AI agent a key to one board. With it, the agent reads the conversations of that board and proposes replies, and nothing else.**

- **The board is asked at every request.** What an agent names, a conversation or a file, is looked for on the board as it filters then, among what the member may see then (`src/domain/delegating/within-board.ts`). What is outside does not exist for it (404). A conversation on the board is read whole, the replies sent in it too.
- **A board that filters otherwise pauses its key**, until its member confirms it: the filter is kept with the key. Without that, an administrator who widens a shared board would widen, unknown to its member, what an agent reads.
- **Off until an administrator allows it** (AllowBoardKeys), for the whole organisation. An agent sends what it reads to its own provider, on which saras cannot impose zero retention: it is the one way out of saras for the content of an email that carries no such clause, so an organisation chooses it, and the screen that makes a key says so. Allowed no more, every key stops at once.
- **What it writes is a proposal**, not a draft: it waits where the proposals of the AI wait, a member reads it, changes it, sends it or discards it. It is refused while a member's draft waits, and takes the place of the proposal before it. It is text: its HTML is what saras makes of it.
- **It may set the values its key names**, a priority say, and never where a conversation stands. A rule on a value, a case that archives or deletes included, answers a value an agent gave as it does any other: the screen says so.
- **A key ends**: a year at most, ninety days unless said otherwise; revoked by its member; gone with its board or with the membership of who made it. It is told once, and only its hash is kept.
- **The routes of an agent know no session, and those of a member no key** (`for: 'agents'` in `src/tooling/http/route.ts`): a route made later is shut to agents unless it says otherwise.
- **It is told little**: thirty conversations of a line or two, a text without the earlier emails it repeats, files by name until asked for. What an agent reads costs its context.
- **A command-line tool**, one file without dependency (`software/saras/cli/`), which the server hands over at `/agent/saras.mjs`: an agent that runs commands needs nothing installed. It prints nothing a terminal would obey, and names a file it saves itself: both are chosen by who wrote the email. Its words are in English only: its reader is a program.

## Alternatives

- **Generalise the session**, the closest concept there is: a session limited to a board, sent as a token. A session opens every route but those that would refuse it: each of today's hundred, and each one to come, would have to remember it. Forgetting one gives away a mailbox. A key opens what is written for it.
- **Generalise the software's token**: it acts for nobody, in every organisation.
- **Export `.eml` files.** The agent gets the headers, the HTML, the history and the files at once, which is the context a board is there to spare, and copies no key takes back. Nothing comes back from it either: no proposal, no value.
- **IMAP to a board**, or a label in Gmail: the mailbox's password or token opens the whole mailbox.
- **An MCP server.** Asked for by the assistants that run no command, on the web and on a phone; those sign in with OAuth, which is another decision. It would tell what these operations tell: it is what comes next, not another way.
- **Drafts rather than proposals.** An email has one draft, a member's: an agent would write over it, or wait for it.

## Consequences

- The specification has a module `delegating`, an agent `Assistant`, and AllowBoardKeys in `settings`; the stories, US-9A.
- The schema: `board_keys`, and `organizations.board_keys`, false for all there are. A server of the previous version reads neither.
- What ends a session, and what it does to a key: the end of a membership and the deletion of a person or of an organisation take both (the foreign keys). An organisation reset allows keys no more, and its boards take their keys with them. A password changed or reset closes sessions and **no key**, as a key is not that password: a member who fears a theft revokes theirs. ExpireSessions leaves the keys that expired, which their member sees as such until they revoke them.
- Retention holds: a text erased is erased for an agent; what it copied is its own to erase.
- The demo and its seeds hold no key; `test/board-keys` holds three.
- **Not protected: the agent itself.** An email may tell it what to do. What it may then do here is propose and set the values its key names; what it may do elsewhere, on the machine it runs on, is that machine's to limit ([Security, R8](../5-security.md#r8-an-ai-agent-reads-what-strangers-write)).

## What would reverse it

Members who make keys to a board that shows everything, since the one they need is too narrow: the board is then no guardrail. Or an organisation that needs its agents on an assistant without a command line: the OAuth of MCP then makes the keys, and this screen goes.
