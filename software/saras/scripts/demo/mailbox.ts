// The mailbox of sample emails (world/mailbox), as the organisation of a demo is given it: connected
// through the API, as its administrator would in the interface, given the conversations of the
// demo as mail servers would deliver them, fetched, and sorted. A demo in one language first has the
// sample emails the mailbox starts with taken away: they are in two. The access to a mailbox is sealed
// with the server's own APP_SECRET, so it is given to the server, not carried by a seed.
import type { Call } from './api.ts';
import type { Demo } from './demo.ts';
import { deliver, empty } from './post.ts';
import { sortSome } from './sorting.ts';

/** The mailbox of sample emails, as the server reaches it: a mail server of its own machine. */
const MAILBOX = {
  email: 'me@corp.example',
  username: 'testuser',
  password: 'testpass',
  imapHost: '127.0.0.1',
  imapPort: 1143,
  imapSecure: false,
  smtpHost: '127.0.0.1',
  smtpPort: 1025,
  smtpSecure: false,
  shared: true,
};

/** How many emails the organisation of who is signed in holds, all boxes together. */
export async function emailsHeld(call: Call): Promise<number> {
  const { counts } = await call<{ counts: Record<string, number> }>('GET', '/emails');
  return Object.values(counts).reduce((sum, count) => sum + count, 0);
}

/** Fetches the mailbox until nothing is left to come: a fetch takes a limited number of emails, the most recent first. */
async function fetchWhole(call: Call, mailbox: number | undefined): Promise<void> {
  for (let pass = 0; pass < 10; pass += 1) {
    const { toCome } = await call<{ toCome: number }>('POST', `/mailboxes/${mailbox}/fetch`);
    if (!toCome) return;
  }
}

/**
 * Connects the mailbox to the organisation of who is signed in, has the conversations of the demo delivered to it, fetches it,
 * sorts its mail, and says how many emails the organisation then holds. Connected first: a mailbox that another organisation
 * holds is refused before it is given anything, or has anything taken away.
 */
export async function connectMailbox(call: Call, demo: Demo): Promise<number> {
  const connected = await call('POST', '/mailboxes/imap', { ...MAILBOX, displayName: demo.organisation.name });
  const door = { host: MAILBOX.imapHost, port: MAILBOX.imapPort, user: MAILBOX.username, password: MAILBOX.password };
  if (!demo.samples) await empty(door);
  await deliver(demo.conversations, door, { as: demo.organisation.name });
  // As far back as the sample emails and the conversations go.
  await call('PUT', `/mailboxes/${connected.id}/folder`, { folder: 'INBOX', days: 14, unreadOnly: false });
  await fetchWhole(call, connected.id);
  await sortSome(call, demo, connected.id!);
  return emailsHeld(call);
}
