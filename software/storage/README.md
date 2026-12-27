# storage

The seeds: the datasets the stack's database is put into, loaded by [`dbagent`](https://github.com/enspirit/dbagent). It is responsible for one thing: that a named state of saras can be reached with one command, on a laptop and under the suites.

It also draws the schema of that database, as pages to read: `emb run storage:db.spy`.

It does not own the schema. saras migrates its database when it starts ([decision 0010](../../doc/decisions/0010-the-server-migrates-its-database-and-several-may-share-it.md)); the compose service `storage` waits for it, and a seed fills tables that are already there.

## Public interface

Its seeds, by id, its tasks, and the pages of the schema. Nothing else.

| Seed | Is | Load it with |
| --- | --- | --- |
| `demo` | One organisation, **Brightwater Consulting**: its administrator, the **Topic** and **Who** attributes a member gives an email, beside the **Priority** it was furnished with, two boards, a prompt. Not its mailbox, whose access a seed cannot carry (see Status). A slice: everything in it has an id from 900001 on. | `emb run demo`: added to whatever the database holds, or put back as it was, then its mailbox connected, and a few of its emails sorted as a member would |
| `demo-en`, `demo-fr` | The organisation of the demo in one language, to show saras to somebody: `demo-en` is the organisation of `demo`, and `demo-fr` is **Eauvive Conseil**, with everything of it in French (**Priorité**, **Sujet**, **Qui**, its boards, its prompt). Each has the ids of `demo` and its account: a demo takes the place of another, since the stack has one mailbox. | `S=demo-en emb run demo`, `S=demo-fr emb run demo`: the same, and the mailbox then holds the conversations of that demo only, in its language ([`scripts/demo/demos.ts`](../saras/scripts/demo/demos.ts)) |
| `empty` | Every table, with no row. The root every other seed inherits. | `emb run storage:db.seed`: **empties the database** |
| `test/base` | The Background of the [operations suite](../../tests/operations/README.md), which says what it holds: two organisations, their members, a mailbox with its emails fetched and what a fetch keeps of its folders, boards, prompts, attributes, an invitation and a link to a new password. Its hook gives the two tokens the suite knows, opens a session for each of its four people under a token the suite knows too, dates the emails from the day it is installed, and the last reading of its folders from their top, and numbers from 5001 what is made after it. | The suite, before every case: **empties the database** |
| `test/unfetched`, `test/unconnected` | `test/base` with no email fetched; with no mailbox. They hold the tables they empty and nothing else. | The same |
| `test/senders` | `test/unfetched` with four sorting lines, three of Atelier Nord and one of Bureau Sud, written by hand: what a fetch gives the threads a sender starts is specified on it. | The same |
| `test/senders-late` | `test/base` with four sorting lines written by hand, after the mail arrived: what applying a rule now gives the threads to sort is specified on it (`ApplyRule`). |
| `test/writes-at-fetch`, `test/refused-at-fetch` | `test/base` whose organisation writes its proposals at fetch, with a key of the stand-in of the language model (`world/llm`): written and kept, or refused by the model. | The same |
| `test/never-writes` | `test/base` whose organisation chose that the AI never writes: every help of the AI is refused. | The same |
| `test/password-changed`, `test/held-by-the-younger`, `test/held-out-of-reach`, `test/held-under-another-user` | The mailbox of the stack as somebody else holds it when it is contested: `test/base` with credentials its servers refuse since; `test/unfetched` with the mailbox in the other organisation, the younger, whose credentials work, cannot be tried, or are another user's. Each is a hook and holds no row. | The same |
| `test/operated` | `test/base` with Otto, Bureau Sud's only member, an operator of the installation: marked so in the database, which no route tells. The administration page is specified on it. | The same |
| `test/second-factor`, `test/signing-in-at-a-host`, `test/renewing-at-a-host` | `test/base` with what no case can leave by a call: a second factor for one member, his recovery codes and three sign-ins that wait for one, the secrets sealed as a mailbox's access is; two sessions that remember a sign-in begun at a mail host; a mailbox at Google, with the access the mail host of the stack gave to it, and its owner's session remembering a sign-in begun to renew it. Each is a hook and holds no row. | The same |
| `test/board-keys`, `test/board-keys-forbidden` | `test/base` where a member gave three AI agents a key to a board, one that opens, one expired, one paused; and the same once the organisation allows none any more. Each is a hook and holds no row. | The same |
| `test/merged` | `test/base` where a member merged one conversation into another, and where an email arrived in a second mailbox. A hook that holds no row. | The same |
| `test/in-several`, `test/last-in-the-other` | `test/base` with people of both organisations: two who are members of each, a third who has an account in one and is invited to the other; and the same, where one of them last acted in the organisation they joined. Each is a hook and holds no row. | The same |

Sign in to a demo, whichever it is, with `demo@saras.example` and `saras-demo-password`.

```sh
emb run demo                   # the demo: this seed, then the mailbox of the stack connected to it
S=demo-fr emb run demo         # the demo in French alone, in the place of the one that was there (S=demo-en: in English)
emb run storage:demo.rebuild   # rebuild data/demo, data/demo-en and data/demo-fr by setting each organisation up through the API
emb run storage:test.rebuild   # rebuild data/test/base by arriving at the suite's Background through the API
emb run storage:db.repl        # psql on the stack's database
K8S_NAMESPACE=<ns> emb run storage:db.pfw   # the PostgreSQL of a saras release on Kubernetes, on localhost:5432: SARAS_POSTGRES_SERVICE names its Service (saras-postgresql by default). Prints no password
emb run storage:db.tables      # the tables, fewest dependencies first
emb run storage:db.spy         # the schema as pages: open software/storage/schema/spy/index.html
S=<seed> emb run storage:db.apply   # add a seed as a slice: nothing else is emptied
S=<seed> emb run storage:db.seed    # install a seed: EMPTIES every table first. Asks to type "empty"
S=<seed> emb run storage:db.flush   # write the database as a seed
```

`db.spy` has [SchemaSpy](https://schemaspy.org) read the schema of the stack's database, as the server migrated it, and write tables, columns, constraints and diagrams in `schema/spy/`, made anew each time and never committed. The development stack mounts `schema/`, so the pages are read from the checkout: the service publishes no port to serve them on. They say what the schema is and nothing of what the database holds, not even how many rows.

Other components reach it at `http://storage:9292`, on the compose network only: `POST /seeds/apply?id=demo`, `POST /seeds/install?id=empty`.

The stack without containers has no dbagent: [`world/local`](../../world/local/) installs the same seeds with a stand-in of its own, which does `POST /seeds/install` and nothing else. dbagent is the reference of what a seed is, and CI runs the operations suite with both on `main`.

## Depends on

| | |
| --- | --- |
| `enspirit/dbagent` | The image, pinned in `docker-compose.base.yml`. It reads `data/`, mounted, and holds SchemaSpy, which writes in `schema/`, mounted by `docker-compose.devel.yml`. |
| PostgreSQL | The stack's database. |
| [`software/saras`](../saras/) | The schema, which it migrates when it starts. And the way to the demo's state: `scripts/demo-organisation.ts` sets the organisation of a demo up through the API, which is what `demo.rebuild` flushes. |
| [`tests/operations`](../../tests/operations/) | The way to the state of `test/base`: `backgrounds/base.ts` arrives at it through the API, which is what `test.rebuild` flushes. |
| [`world/mailbox`](../../world/mailbox/) | The mailbox `test/base` has connected and fetched. |

## Must not

1. **Be deployed, routed or published.** Its seed endpoint empties tables. The service has no published port and no image of ours.
2. **Empty a database without being asked twice.** Every task that installs asks for a word to be typed; the demo is applied, which empties nothing but the demo itself.
3. **Hold a secret that opens anything real.** What the demo seed carries is listed under Status, and is all of it.
4. **Hold what another agent controls.** The emails of the demo are the mailbox's ([`world/mailbox`](../../world/mailbox/)): saras fetches them, and the seed has none.
5. **Be written by hand.** A seed's rows are flushed from a state that was arrived at through the API: `demo.rebuild`, `test.rebuild`. The hooks and `metadata.json` are authored, and so is a file that says a table is empty (`[]`), which is all `test/unfetched` and `test/unconnected` hold.

## Harness

`emb run storage:demo.rebuild` is also its test: in a stack of its own, it installs `empty`, applies each seed of a demo twice, and signs in as the demo account. CI runs `emb run demo` on `main`, for each of the three demos in turn, on a development stack it starts for it (the script of the demo is not in the image that ships): it fails the day the seed no longer fits the schema, and no image is published that day. The seeds under `test/` are held by the operations suite, which installs one before every case.

## Status

> **In flight:** the rows of `demo-en` and `demo-fr` were written from those of `demo`, the names of `demo-fr` put in French as `scripts/demo/demos.ts` says them, on a machine without Docker: `emb run storage:demo.rebuild` was not run since, and is to be. `test/base/00042-folder_marks.json` was flushed alone, from a fetch of `test/unfetched` on [the stack of processes](../../world/local/), with [decision 0061](../../doc/decisions/0061-a-folder-is-read-two-ways.md): `emb run storage:test.rebuild` was not run since, and is to be.

- **The demo's mailbox is not in the seed.** The access to a mailbox is sealed with the server's `APP_SECRET`: a seed could carry it for one secret only. So the seed holds the organisation, and `emb run demo` connects the mailbox of the stack through the API, whatever the secret.
- **What the seed carries that looks like a credential**, and is one only for the demo: the hash of the published demo password.
- **Two tables are the server's alone, and in no seed**: `schema_migrations`, the ledger of what was applied to the schema, and `scheduled_tasks`, when what the server does on its own is next due. `empty` does not name them, so installing a seed leaves them as they are: emptied, the ledger would have the server apply every migration again. A new table of that kind is left out of `empty` the same way.
- **The demo wants the one mailbox of the stack**, and a mailbox is connected once on the installation ([decision 0030](../../doc/decisions/0030-a-mailbox-is-connected-once-on-the-installation.md)). On a database where another organisation holds it, which is what the operations suite leaves, `emb run demo` applies the organisation, says that its mailbox is held elsewhere, and fails: empty the development database first (`S=empty emb run storage:db.seed`), or disconnect the mailbox where it is.
- **`rake db:spy`, run by hand in the container, prints the password of the database**: dbagent 3.11.0 echoes the command it gives SchemaSpy, `-p` and all. `emb run storage:db.spy` keeps that line from the terminal and from emb's log of the task; use it rather than the rake task.
- **The pages miss two things**, which SchemaSpy 6.2.4 asks PostgreSQL 16 for in the words of an older one, and says so in two errors each time: the comment of the database, and the routines. The schema has neither.
- **Under the suites the pages stay in the container**: only the development stack mounts `schema/`.
- **A seed under `test/` carries the access to a mailbox**, which the demo cannot: it is sealed with the `APP_SECRET` of `software/saras/env/test.env`, so it opens the mailbox of the stack under the suites, and nothing anywhere else. Three hooks carry credentials that open nothing at all, sealed the same way: a password the mailbox no longer has, a port where nothing listens, a user it does not know. A fourth, `test/second-factor`, carries two secrets of a second factor sealed the same way, which are nobody's anywhere. A fifth, `test/renewing-at-a-host`, carries an access to a mailbox at Google as the mail host of the stack gives one ([`world/mailhost`](../../world/mailhost/)): Google knows nothing of it.
