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

const HOST = '127.0.0.1';
const IMAP_PORT = 1143;
const SMTP_PORT = 1025;
const PASSWORD = 'testpass';

/** Every sample email in the inbox, the oldest first as a mailbox has them, each dated from now; and the folders a reply or a draft is filed in, empty. */
const asItStarts = () => ({
  INBOX: { messages: [...CLIENTS, ...AUTOMATED].sort((a, b) => b.hoursAgo - a.hoursAgo).map(message) },
  '': { separator: '/', folders: { Sent: { 'special-use': '\\Sent' }, Drafts: { 'special-use': '\\Drafts' } } },
});

const imap = hoodiecrow({ plugins: ['ID', 'UIDPLUS', 'SPECIAL-USE', 'LITERALPLUS'], storage: asItStarts() });

/** Puts the mailbox back as it starts: what was filed, flagged or taken away since is forgotten, and its messages are numbered anew. */
function putBack(): void {
  Object.assign(imap, { storage: asItStarts(), folderCache: {}, uidnextCache: {} });
  imap.indexFolders();
}

/** Accepts one password; says what it was given to send, and sends nothing. */
const smtp = new SMTPServer({
  disabledCommands: ['STARTTLS'],
  allowInsecureAuth: true,
  onAuth: (auth, _session, done) => (auth.password === PASSWORD ? done(null, { user: auth.username }) : done(new Error('Invalid login'))),
  onData: (stream, session, done) => {
    stream.on('data', () => {});
    stream.on('end', () => {
      console.log(`A reply to ${session.envelope.rcptTo.map((to) => to.address).join(', ')} was handed to the mailbox of the stack; it goes nowhere.`);
      done();
    });
  },
});

// What the IMAP server writes leaves at once. It answers a command in several small writes, and each would otherwise
// wait some forty milliseconds for the one before to be acknowledged: a third of a second per conversation with saras.
imap.server.on('connection', (socket: { setNoDelay(on: boolean): unknown }) => socket.setNoDelay(true));

imap.listen(IMAP_PORT, HOST, () => console.log(`IMAP on ${HOST}:${IMAP_PORT}, ${CLIENTS.length + AUTOMATED.length} sample emails in the inbox`));
smtp.listen(SMTP_PORT, HOST, () => console.log(`SMTP on ${HOST}:${SMTP_PORT}`));

/** The one thing asked of the mailbox from outside saras: to be put back. Any other request is not found. */
const PUT_BACK_PORT = Number(process.env.MAILBOX_PUT_BACK_PORT ?? 0);
if (PUT_BACK_PORT) {
  const control = createServer((request, response) => {
    const asked = request.method === 'POST' && request.url === '/put-back';
    if (asked) putBack();
    response.writeHead(asked ? 204 : 404).end();
  });
  control.listen(PUT_BACK_PORT, () => console.log(`Put back on request, on port ${PUT_BACK_PORT}`));
}

for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => process.exit(0));
