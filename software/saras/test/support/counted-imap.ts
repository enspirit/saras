// What an IMAP server is asked, counted: a relay in front of the server of the tests, which reads
// the commands a client sends and passes everything on. A turn is what was asked since the last.
import { createConnection, createServer } from 'node:net';
import type { AddressInfo, Socket } from 'node:net';

/** What an IMAP server was asked in a turn: the connections opened, and the commands that list (SEARCH) and that read (FETCH). */
export interface Asked {
  connections: number;
  searches: number;
  fetches: number;
}

const nothing = (): Asked => ({ connections: 0, searches: 0, fetches: 0 });

/** A command a client sends: its tag, then its name, after UID when it goes by UID. */
const COMMAND = /^\S+ (?:UID )?(SEARCH|FETCH)\b/gim;

/** Passes on what a client and a server say to each other, counting what the client asks. */
const relayed = (port: number, count: (name: string, bytes?: number) => void) => (client: Socket): void => {
  const server = createConnection(port, '127.0.0.1');
  client.on('data', (chunk) => {
    for (const [, name] of chunk.toString('latin1').matchAll(COMMAND)) count(name!.toUpperCase());
    server.write(chunk);
  });
  server.on('data', (chunk) => (count('', chunk.length), client.write(chunk)));
  for (const [one, other] of [[client, server], [server, client]] as const) one.on('close', () => other.destroy()).on('error', () => other.destroy());
};

export async function countedImap(port: number) {
  let asked = nothing();
  let received = 0;
  const count = (name: string, bytes = 0): void => void (bytes ? (received += bytes) : (asked[name === 'SEARCH' ? 'searches' : 'fetches'] += 1));
  const pass = relayed(port, count);
  const relay = createServer((client) => ((asked.connections += 1), pass(client)));
  await new Promise<void>((resolve) => relay.listen(0, '127.0.0.1', resolve));
  relay.unref();
  const turn = (): Asked => [asked, (asked = nothing())][0]!;
  /** `received`: how many bytes the server sent, since the last time it was asked. */
  return { port: (relay.address() as AddressInfo).port, turn, received: (): number => [received, (received = 0)][0]! };
}
