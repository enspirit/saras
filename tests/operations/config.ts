// How the suite meets saras: what opspicy cannot know of the system it runs against.
//
// The type is imported from where opspicy's image has it: Node drops the line when it runs the
// file, and `emb run operations:lint` type-checks it in that image.
import type { Configure } from '/opt/opspicy/src/configuration.ts';

const configure: Configure = ({ env, dbagent }) => {
  const seeded = dbagent(env('STORAGE_API'));
  const mailbox = env('MAILBOX_API');

  /** The mailbox of the stack as it starts: a reply or a flag an earlier case handed it is gone. */
  const mailboxPutBack = async (): Promise<void> => {
    const answer = await fetch(`${mailbox}/put-back`, { method: 'POST' });
    if (!answer.ok) throw new Error(`the mailbox was not put back: ${answer.status}`);
  };

  return {
    // The front door, as the suite's container reaches it.
    api: env('SARAS_API'),

    // Every case installs a seed, which empties the database. Only the development stack (a mocked
    // world) and the stack under the suites say it may: the QA stack, which holds real data, does not.
    mayEmptyTheDatabase: process.env.OPERATIONS_MAY_EMPTY_THE_DATABASE === 'yes',

    // A Background is the world a case starts from: the database in a seed of software/storage,
    // installed by dbagent, and the mailbox of the stack as it starts. Both beside the front door.
    // The mailbox first: a seed holds emails fetched from it as it starts.
    background: async (seed) => {
      await mailboxPutBack();
      await seeded(seed);
    },

    // What the state.yml files say the database shows of the state is read there, and never written.
    database: env('DATABASE_URL'),

    // saras counts wrong guesses by origin, and is told the origin by its proxy.
    originHeader: 'x-forwarded-for',

    // Somebody is signed in by the session the seed holds for them (the token world.yml names),
    // which costs no call; by their address and their password where they have no such session,
    // on another browser say; or, the software, by its token as a header of every call (the
    // scheme world.yml names). The stack requires no second factor: a sign-in that waits for one
    // is a Background's, and the browser of who it is for is given its cookie.
    signIn: async (browser, actor, name) => {
      // An AI agent, by the key a member gave it, whose hash the Background holds.
      if (typeof actor.key === 'string') {
        browser.header('authorization', `Bearer ${actor.key}`);
        return;
      }
      if (actor.scheme === 'bearer') {
        browser.header('authorization', `Bearer ${env('SOFTWARE_TOKEN')}`);
        return;
      }
      // One step short of signed in: the browser holds the sign-in that waits for a second factor,
      // which the server gives it as a cookie once a password is accepted.
      if (typeof actor.signIn === 'string') {
        browser.cookie('signin', actor.signIn);
        return;
      }
      // Where the Background holds no session of that token, they are simply not signed in.
      if (typeof actor.session === 'string') {
        browser.cookie('sid', actor.session);
        return;
      }
      const { email, password } = actor as { email: string; password: string };
      const answer = await browser.call('POST', '/api/auth/login', { email, password });
      if (answer.status !== 200) throw new Error(`"${name}" cannot sign in: ${answer.status} ${JSON.stringify(answer.body)}`);
    },

    // A refusal says why in a code the interface translates (specification/access/types.elo).
    refusal: { type: 'Refusal', code: (body) => (body as { code?: unknown } | null)?.code },

    // Nothing is waited for: under the suites the server starts nothing that outlives its answer.
    // What an operation leaves to be done is in the state it leaves, and is the software's to do,
    // which the suite asks for as an operation of its own (FetchMailbox).
  };
};

export default configure;
