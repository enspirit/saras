// node scripts/demo-mailbox.ts <url> [demo] — connects the mailbox of the stack (world/mailbox) to
// the organisation of a demo on a saras server, as its administrator would in the interface, has the
// conversations of that demo delivered to it, fetches it and sorts its mail. The demo is named by its
// seed (scripts/demo/demos.ts): the one of every shape when none is. Part of `emb run demo`, after the seed: the access to a mailbox is sealed with
// the server's own APP_SECRET, so it is given to the server, not carried by a seed.
import { DEMO_ACCOUNT, caller, serverGiven } from './demo/api.ts';
import { demoAsked } from './demo/demos.ts';
import { connectMailbox } from './demo/mailbox.ts';

/** The stack has one mailbox, and an address is connected once on the installation: that another organisation holds it is said, with what to do. */
function heldElsewhere(e: unknown): never {
  if (!String(e).includes('mailboxes.alreadyConnected')) throw e;
  console.error(
    [
      'The mailbox of the stack is held by another organisation of this database, and a mailbox is connected once:',
      'the demo organisation is there, without it. Disconnect the mailbox where it is, and run the demo again.',
      'On the development stack, whose database is disposable, it is most likely the Background the operations',
      'suite left: `S=empty emb run storage:db.seed` empties the database, then `emb run demo`.',
    ].join('\n'),
  );
  process.exit(1);
}

const url = serverGiven('demo-mailbox.ts');
const demo = demoAsked();
const call = caller(url);
await call('POST', '/auth/login', { email: DEMO_ACCOUNT.email, password: DEMO_ACCOUNT.password });
const fetched = await connectMailbox(call, demo).catch(heldElsewhere);
if (fetched === 0) {
  console.error('The mailbox of the stack is connected, but no email was fetched from it.');
  process.exit(1);
}
console.log(`The mailbox of the stack is connected to the demo organisation: ${fetched} emails.`);
