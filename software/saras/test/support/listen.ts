import type { AddressInfo, Server } from 'node:net';

/**
 * Listen on a free local port and return it. What the server writes leaves at once: the IMAP server of the tests answers
 * a command in several small writes, and each would otherwise wait some forty milliseconds for the one before to be
 * acknowledged (Nagle's algorithm meeting a delayed acknowledgement), six or seven times per conversation with a mailbox.
 */
export function listen(server: Server): Promise<number> {
  server.on('connection', (socket) => socket.setNoDelay(true));
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve((server.address() as AddressInfo).port)));
}

/** Stops a server, dropping the connections it still holds. */
export const closed = (server: { close(done: () => void): unknown }): Promise<void> => new Promise((resolve) => server.close(() => resolve()));
