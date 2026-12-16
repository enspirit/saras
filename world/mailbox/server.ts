// The mailbox of the stack: a mail server holding the sample emails, and an outgoing server
// that keeps what it is given to send. Nothing leaves the machine, and nothing is kept when
// it stops.
//
//   IMAP  127.0.0.1:1143   user `testuser`, password `testpass`, no TLS
//   SMTP  127.0.0.1:1025   the same password, no TLS
//
// On 127.0.0.1 only: it runs in the network of the saras container, for which it is a local
// mail server, the one kind saras lets be without TLS.
//
// Where MAILBOX_PUT_BACK_PORT is set, and there only (the stack under the suites), it also
// listens on that port to be put back as it starts: `POST /put-back`. A suite asks it before
// each case, as it has the database put in a seed. Nothing of a mail is told or taken there.
import { createServer } from 'node:http';
import hoodiecrow from 'hoodiecrow-imap';
import { SMTPServer } from 'smtp-server';
import { AUTOMATED, CLIENTS } from './emails.ts';
import { message } from './messages.ts';

const COMPONENT = 'mailbox';
/** One line of the stand-in's own log, as the server's: an event name and counts, never an address or a message (decision 0062). */
const say = (msg: string, fields: Record<string, unknown> = {}, level = 'debug'): void => void process.stdout.write(`${JSON.stringify({ time: new Date().toISOString(), level, msg, component: COMPONENT, ...fields })}\n`);


const HOST = '127.0.0.1';
const IMAP_PORT = 1143;
const SMTP_PORT = 1025;
const PASSWORD = 'testpass';

/** Every sample email in the inbox, the oldest first as a mailbox has them, each dated from now; and the folders a reply or a draft is filed in, and the one saras archives in when a mailbox rule asks it to (decision 0098), empty. */
const asItStarts = () => ({
  INBOX: { messages: [...CLIENTS, ...AUTOMATED].sort((a, b) => b.hoursAgo - a.hoursAgo).map(message) },
  '': { separator: '/', folders: { Sent: { 'special-use': '\\Sent' }, Drafts: { 'special-use': '\\Drafts' }, Archive: { 'special-use': '\\Archive' }, Trash: { 'special-use': '\\Trash' } } },
});

const imap = hoodiecrow({ plugins: ['ID', 'UIDPLUS', 'SPECIAL-USE', 'LITERALPLUS', 'MOVE'], storage: asItStarts() });

/** Puts the mailbox back as it starts: what was filed, flagged or taken away since is forgotten, and its messages are numbered anew. */
function putBack(): void {
  Object.assign(imap, { storage: asItStarts(), folderCache: {}, uidnextCache: {} });
  imap.indexFolders();
}

/** Accepts one password; says what it was given to send, and sends nothing. */
const smtp = new SMTPServer({
  disabledCommands: ['STARTTLS'],
  allowInsecureAuth: true,
  onConnect: (_session, done) => {
    say('command.received', { protocol: 'smtp', command: 'CONNECT' });
    done();
  },
  onMailFrom: (_address, _session, done) => {
    say('command.received', { protocol: 'smtp', command: 'MAIL' });
    done();
  },
  onRcptTo: (_address, _session, done) => {
    say('command.received', { protocol: 'smtp', command: 'RCPT' });
    done();
  },
  onAuth: (auth, _session, done) => (auth.password === PASSWORD ? done(null, { user: auth.username }) : done(new Error('Invalid login'))),
  onData: (stream, session, done) => {
    stream.on('data', () => {});
    stream.on('end', () => {
      // What was handed over is counted, never addressed: whoever it was to is nobody's to read in a log (decision 0062).
      say('message.accepted', { recipients: session.envelope.rcptTo.length });
      done();
    });
  },
});

// What the IMAP server writes leaves at once. It answers a command in several small writes, and each would otherwise
// wait some forty milliseconds for the one before to be acknowledged: a third of a second per conversation with saras.
// The commands a client sends, read on the socket and never changed: the name of each, never what it carries (a folder, a
// correspondent). Served at debug: they are the calls the stand-in serves (decision 0062).
const IMAP_LINE = /^\S+ (?:UID )?(CAPABILITY|LOGIN|AUTHENTICATE|ID|ENABLE|NAMESPACE|LIST|LSUB|STATUS|SELECT|EXAMINE|CLOSE|EXPUNGE|SEARCH|FETCH|STORE|COPY|MOVE|IDLE|NOOP|LOGOUT|STARTTLS)\b(.*)$/;

/** Who an argument names is masked: this stand-in holds synthetic mail, but its log is read like the server's. */
const masked = (text: string): string => text.replace(/[^\s"()<>]+@[^\s"()<>]+/g, '[address]').replace(/\s+/g, ' ').trim().slice(0, 200);

/** A line the client sends, as its command and what it asks: the command is read on the socket and never changed. LOGIN's password is never logged. */
const commandOf = (line: string): { command: string; arguments: string } | null => {
  const match = IMAP_LINE.exec(line.replace(/\r$/, ''));
  if (!match) return null;
  const [, command = '', rest = ''] = match;
  return { command, arguments: command === 'LOGIN' || command === 'AUTHENTICATE' ? '[hidden]' : masked(rest) };
};

imap.server.on('connection', (socket: { setNoDelay(on: boolean): unknown; on(event: 'data', fn: (chunk: Buffer) => void): unknown }) => {
  socket.setNoDelay(true);
  socket.on('data', (chunk) => {
    for (const line of chunk.toString('latin1').split('\n')) {
      const asked = commandOf(line);
      if (asked) say('command.received', { protocol: 'imap', ...asked });
    }
  });
});

imap.listen(IMAP_PORT, HOST, () => say('server.listening', { protocol: 'imap', port: IMAP_PORT, messages: CLIENTS.length + AUTOMATED.length }, 'info'));
smtp.listen(SMTP_PORT, HOST, () => say('server.listening', { protocol: 'smtp', port: SMTP_PORT }, 'info'));

/** The one thing asked of the mailbox from outside saras: to be put back. Any other request is not found. */
const PUT_BACK_PORT = Number(process.env.MAILBOX_PUT_BACK_PORT ?? 0);
if (PUT_BACK_PORT) {
  const control = createServer((request, response) => {
    const asked = request.method === 'POST' && request.url === '/put-back';
    if (asked) putBack();
    say('mailbox.restored', { asked });
    response.writeHead(asked ? 204 : 404).end();
  });
  control.listen(PUT_BACK_PORT, () => say('server.listening', { protocol: 'control', port: PUT_BACK_PORT }, 'info'));
}

for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => process.exit(0));
