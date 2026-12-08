// The mail server saras hands its own mail to, for a stack that has no container to run
// world/fakesmtp in: it accepts everything, delivers nothing and keeps nothing.
import { createServer } from 'node:net';
import type { Server } from 'node:net';

/** What is answered to a line of the client. Within a message, only its end is answered. */
function answerTo(line: string, state: { message: boolean }): string | null {
  if (state.message) {
    if (line !== '.') return null;
    state.message = false;
    return '250 accepted, and not delivered';
  }
  const command = line.slice(0, 4).toUpperCase();
  if (command === 'DATA') state.message = true;
  return command === 'DATA' ? '354 go on' : command === 'QUIT' ? '221 bye' : '250 ok';
}

export function mailSink(): Server {
  return createServer((socket) => {
    const state = { message: false };
    let pending = '';
    socket.on('error', () => socket.destroy());
    socket.write('220 the mail sink of the stack\r\n');
    socket.on('data', (chunk) => {
      const lines = (pending + chunk.toString('latin1')).split('\r\n');
      pending = lines.pop() ?? '';
      for (const line of lines) {
        const answer = answerTo(line, state);
        if (answer) socket.write(`${answer}\r\n`);
        if (answer?.startsWith('221')) socket.end();
      }
    });
  });
}
