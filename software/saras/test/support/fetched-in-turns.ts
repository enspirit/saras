// A mailbox of each kind, fetched turn after turn by a fetching of its own, with what each turn
// asked of its host and of the database: what the tests of decision 0061 hold a fetch to. The
// host is the IMAP server of the tests behind a relay that counts, or a stand-in of Gmail or of
// Microsoft Graph.
import { createSync } from '../../src/domain/mailboxes/fetch-mailbox.ts';
import type { SyncResult } from '../../src/domain/mailboxes/fetch-mailbox.ts';
import type { By } from '../../src/domain/mailboxes/computations/reading.ts';
import { mailboxKept } from '../../src/domain/mailboxes/state/mailboxes.ts';
import { loadConfig } from '../../src/tooling/config.ts';
import type { Fetch } from '../../src/tooling/fetch.ts';
import { createOpenRouter } from '../../src/tooling/llm/openrouter.ts';
import { createMailService } from '../../src/tooling/mail/mail-service.ts';
import { createClient, signUp } from './client.ts';
import { countedDb } from './counted-db.ts';
import { countedImap } from './counted-imap.ts';
import { gmailHost } from './gmail-host.ts';
import { graphHost } from './graph-host.ts';
import type { Held, Spent } from './mail-of-a-host.ts';
import { startStack } from './stack.ts';
import type { Stack } from './stack.ts';

export type Kind = 'imap' | 'google' | 'microsoft';

/** A host as a turn sees it: what it is given to hold, what it was asked, and how much it allows from now on. */
interface Host {
  watched: string;
  fetchImpl?: Fetch;
  holds: (...messages: Held[]) => void;
  turn: () => Spent;
  allows: (amount: number) => void;
  /** How many lists the host answers a turn, and the messages it fails to hand over: of the stand-ins only. */
  allowsLists: (lists: number) => void;
  fails: (...ids: string[]) => void;
  connect: () => Promise<number>;
}

const raw = (m: Held): string[] => [
  m.folder === 'sent' || m.fromMe ? 'From: me@corp.example' : 'From: "Hugo Petit" <hugo@client.example>', `To: ${m.folder === 'sent' ? 'hugo@client.example' : 'me@corp.example'}`,
  `Subject: ${m.subject}`, `Message-ID: ${m.messageId}`, ...(m.inReplyTo ? [`In-Reply-To: ${m.inReplyTo}`] : []), `Date: ${m.at.toUTCString()}`, '', `Bonjour, ${m.subject}.`,
];

/** The IMAP server of the stack, behind a relay that counts what it is asked: a call is a command that lists or reads. */
async function imapHost(stack: Stack, as: ReturnType<typeof createClient>): Promise<Host> {
  const relay = await countedImap(stack.imapAccount.imapPort);
  const holds = (...messages: Held[]): void => messages.forEach((m) => stack.placed(m.folder === 'sent' ? 'Sent' : 'INBOX', m.read ? ['\\Seen'] : [], m.at, raw(m).join('\r\n')));
  const turn = (): Spent => {
    const { searches, fetches } = relay.turn();
    return { calls: searches + fetches, lists: searches, read: fetches, units: 0 };
  };
  const connect = async (): Promise<number> => (await as('POST', '/mailboxes/imap', { ...stack.imapAccount, imapPort: relay.port })).body.id;
  return { watched: 'INBOX', holds, turn, allows: () => {}, allowsLists: () => {}, fails: () => {}, connect };
}

/** A mailbox at a host, kept as a sign-in there leaves it: its access sealed, good for an hour. */
const atHost = (stack: Stack, kind: Kind) => async (): Promise<number> => {
  const sealed = stack.vault.seal({ accessToken: 'access', refreshToken: 'refresh', expiresAt: Date.now() + 3_600_000 });
  const made = await stack.db.one<{ id: number }>(
    `INSERT INTO accounts (org_id, user_id, kind, email, config_enc) SELECT m.org_id, m.user_id, $1, 'me@corp.example', $2 FROM memberships m LIMIT 1 RETURNING id`,
    [kind, sealed],
  );
  return made!.id;
};

async function hostOf(kind: Kind, stack: Stack, as: ReturnType<typeof createClient>): Promise<Host> {
  if (kind === 'imap') return imapHost(stack, as);
  const host = kind === 'google' ? gmailHost([], 'INBOX') : graphHost([], 'inbox');
  return { watched: kind === 'google' ? 'INBOX' : 'inbox', fetchImpl: host.fetch, holds: host.holds, turn: host.turn, allows: host.allows, allowsLists: host.allowsLists, fails: host.fails, connect: atHost(stack, kind) };
}

/** What a turn did: what the fetch told, what the host was asked, and how many statements the database ran. */
export interface Turn {
  result: SyncResult;
  host: Spent;
  statements: number;
}

/** A mailbox of a kind connected to a stack of its own, watching its inbox, and a fetching that counts what it asks of the database. */
async function connected(kind: Kind, held: Held[], limit: number) {
  const stack = await startStack({ messages: [], env: { SYNC_INTERVAL_MINUTES: '0' } });
  const me = createClient(() => stack.url);
  await signUp(me, 'bob@corp.example');
  const host = await hostOf(kind, stack, me);
  host.holds(...held);
  const id = await host.connect();
  await stack.db.run(`UPDATE accounts SET folder = $1, folder_name = 'Inbox' WHERE id = $2`, [host.watched, id]);
  const counted = countedDb(stack.db);
  const config = loadConfig({ APP_SECRET: 'test-secret-test-secret-test-secret-0123', OPENROUTER_API_KEY: 'sk-or-test', OPENROUTER_BASE_URL: 'http://127.0.0.1:9', OPENROUTER_MODEL: 'test/model', SYNC_MAX_EMAILS: String(limit) });
  const mail = createMailService({ db: stack.db, vault: stack.vault, config, fetchImpl: host.fetchImpl });
  const sync = createSync({ db: counted.db, mail, config, llm: createOpenRouter({ baseUrl: config.openrouter.baseUrl }), vault: stack.vault });
  return { stack, host, id, counted, sync };
}

/** What is known of the folders of the mailbox: an hour made to pass since they were read from their top, and when they last were, the folder watched first. */
const foldersOf = (stack: Stack, watched: string) => ({
  /** The mailbox fetches only what is unread, from now on. */
  unreadOnly: (): Promise<number> => stack.db.run('UPDATE accounts SET unread_only = true'),
  behind: async (): Promise<(string | null)[]> => (await stack.db.query<{ behind: string | null }>('SELECT behind FROM folder_marks ORDER BY folder = $1 DESC', [watched])).map((row) => row.behind),
  anHourLater: (): Promise<number> => stack.db.run(`UPDATE folder_marks SET whole_at = whole_at - interval '61 minutes'`),
  wholeAt: async (): Promise<number[]> => (await stack.db.query<{ whole_at: Date }>('SELECT whole_at FROM folder_marks ORDER BY folder = $1 DESC', [watched])).map((row) => new Date(row.whole_at).getTime()),
});

export async function mailboxInTurns(kind: Kind, held: Held[], limit = 50) {
  const { stack, host, id, counted, sync } = await connected(kind, held, limit);
  const measured = async (act: () => Promise<SyncResult>): Promise<Turn> => {
    void [host.turn(), counted.turn()];
    const result = await act();
    return { result, host: host.turn(), statements: counted.turn() };
  };
  const subjects = async (sent: boolean): Promise<string[]> => (await stack.db.query<{ subject: string }>('SELECT subject FROM emails WHERE sent = $1 ORDER BY date DESC, id DESC', [sent])).map((row) => row.subject);
  const mailbox = () => stack.db.transaction((tx) => mailboxKept(tx, id));
  return {
    ...{ sync, holds: host.holds, allows: host.allows, allowsLists: host.allowsLists, fails: host.fails, mailbox, stop: () => stack.stop(), received: () => subjects(false), sent: () => subjects(true), ...foldersOf(stack, host.watched) },
    /** One fetch of the mailbox, as the software asks for it, or a member. */
    fetch: (by: By = 'software'): Promise<Turn> => measured(async () => sync.syncAccount(await mailbox(), by)),
    /** What a look of the clock does, as measured: every mailbox, or those of which something is left. */
    clock: (what: 'syncAll' | 'syncLeft'): Promise<Turn> => measured(async () => (await sync[what](), { fetched: 0, toCome: 0, error: null })),
    /** The time its host is not to be asked until has passed. */
    later: (): Promise<number> => stack.db.run(`UPDATE accounts SET fetch_after = now() WHERE fetch_after IS NOT NULL`),
  };
}
