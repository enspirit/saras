// The conversations of the demo: what the mailbox of sample emails (world/mailbox) is given besides
// the twenty emails it starts with, so that the demo shows a thread of every shape. Threads of two,
// three, four, seven and ten emails, beside those of one the mailbox starts with; started by them or by us; answered in turn or in any order;
// between two parties or several, with us writing or only in copy; with emails of two lines and of
// two screens; and standing in every step,
// whoever wrote last: answering an email and saying whose turn it is are two things.
// Each file of ./conversations/ holds one family of them. scripts/demo/post.ts delivers them.
import { CROWDS } from './conversations/crowds.ts';
import { LENGTHY } from './conversations/lengthy.ts';
import { LONG } from './conversations/long.ts';
import { UNEVEN } from './conversations/uneven.ts';
import { SHORT } from './conversations/short.ts';
import { STARTED_BY_US } from './conversations/started-by-us.ts';
import type { Conversation } from './conversation.ts';

export const CONVERSATIONS: Conversation[] = [...SHORT, ...STARTED_BY_US, ...LONG, ...UNEVEN, ...CROWDS, ...LENGTHY];
