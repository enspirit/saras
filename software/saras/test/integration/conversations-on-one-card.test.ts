// Conversations merged into one card (decision 0157): what the card holds, what joins it later, what its mailbox is told of it, and
// what each conversation is again once they are separated.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sendAndLeave } from '../support/client.ts';
import { mergingIn } from '../../src/domain/emails/state/merged.ts';
import { forgetBinned, told } from '../../src/domain/emails/state/told.ts';
import { ARCHIVE, move, onAStack, saying, toldOfTheQuote, whereIsTheQuote } from '../support/mailbox-told.ts';
import type { Begun } from '../support/mailbox-told.ts';

interface Line { id: number; emailId: number; subject: string; title: string | null; messages: number; status: string; fromAddr: string; attributes: Record<string, { value: string }> }

const cards = async ({ me }: Pick<Begun, 'me'>): Promise<Line[]> => (await me('GET', '/threads?box=all')).body.threads;
const card = async (it: Begun, subject: RegExp): Promise<Line> => (await cards(it)).find((line) => subject.test(line.subject))!;
const [QUOTE, THANKS, MEETING] = [/devis/, /Merci/, /rendez-vous/];
const subjectsIn = async ({ me }: Begun, thread: number): Promise<string[]> => (await me('GET', `/threads/${thread}`)).body.map((e: Line) => e.subject);
const merge = async ({ me }: Begun, into: Line, ...others: Line[]): Promise<number> => {
  const merged = await me('POST', `/emails/${into.emailId}/merge`, { ids: others.map(({ emailId }) => emailId) });
  assert.equal(merged.status, 200, JSON.stringify(merged.body));
  return merged.body.conversations;
};
const separate = async ({ me }: Begun, { emailId }: Line): Promise<void> => assert.equal((await me('POST', `/emails/${emailId}/separate`)).status, 200);

/** Marc writes again, in the conversation he began. */
const marcAgain = [
  'From: "Marc Dubois" <marc@partner.example>', 'To: me@corp.example', 'Subject: Re: Merci pour hier', 'Message-ID: <merci-2@partner.example>', 'In-Reply-To: <merci-1@partner.example>',
  `Date: ${new Date(Date.now() + 60_000).toUTCString()}`, '', 'Une question encore.',
];

/** The quote, in our camp, has taken the thanks, which has a value for a topic. */
async function quoteAndThanks(it: Begun): Promise<{ topic: string; quote: Line; thanks: Line }> {
  const { me } = it;
  const topic: string = (await me('POST', '/attributes', { name: 'Topic', values: ['Sales', 'Billing'] })).body.key;
  const [quote, thanks] = [await card(it, QUOTE), await card(it, THANKS)];
  await move(me, quote.emailId, 'ours');
  await me('PUT', `/emails/${thanks.emailId}/attributes/${topic}`, { value: '2' });
  assert.equal(await merge(it, quote, thanks), 2);
  return { topic, quote, thanks };
}

test('two conversations are one card, which keeps its title, its step and who began it, and is given the value it lacks', onAStack(async (it) => {
  const { topic, quote, thanks } = await quoteAndThanks(it);
  const one = await card(it, QUOTE);
  assert.deepEqual([(await cards(it)).length, one.id, one.status, one.messages, one.fromAddr, one.attributes[topic]], [3, quote.id, 'ours', 2, 'claire@client.example', { value: '2' }], 'though Marc wrote first');
  assert.deepEqual((await it.me('GET', '/threads?box=all')).body.counts, { sort: 2, ours: 1, waiting: 0, closed: 0, dropped: 0 });
  assert.deepEqual(await subjectsIn(it, thanks.id), await subjectsIn(it, quote.id), 'the address of the one merged opens the card');
}));

test('an answer to either conversation joins the card; separated, each has its own again, with what came since', onAStack(async (it) => {
  const { stack, me, mailbox } = it;
  const { topic, quote, thanks } = await quoteAndThanks(it);
  stack.arrives('INBOX', marcAgain);
  await me('POST', `/mailboxes/${mailbox}/fetch`);
  assert.deepEqual([(await cards(it)).length, (await card(it, QUOTE)).messages], [3, 3], 'what answers the conversation merged joins the card');
  await sendAndLeave(me, thanks.emailId, { html: '<p>De rien.</p>', to: ['marc@partner.example'], cc: [] });
  assert.equal((await card(it, QUOTE)).messages, 4, 'and so does a reply to it');

  await separate(it, quote);
  const [again, theirs] = [await card(it, QUOTE), await card(it, THANKS)];
  assert.deepEqual([again.status, again.messages, again.attributes], ['ours', 1, {}]);
  assert.deepEqual([theirs.id, theirs.status, theirs.messages, theirs.attributes[topic]], [thanks.id, 'sort', 3, { value: '2' }], 'with what arrived and what left in it since, where it stood');
}));

test('a card that took others is taken with them, and all are separated at once', onAStack(async (it) => {
  const [quote, thanks, meeting] = [await card(it, QUOTE), await card(it, THANKS), await card(it, MEETING)];
  assert.equal(await merge(it, thanks, meeting), 2);
  assert.equal(await merge(it, quote, thanks), 3);
  assert.deepEqual([(await cards(it)).length, (await subjectsIn(it, meeting.id)).length], [2, 3]);
  await separate(it, meeting);
  assert.deepEqual((await cards(it)).map(({ id, messages }) => [id, messages]).sort(), [...await cards(it)].map(({ id }) => [id, 1]).sort());
  assert.equal((await cards(it)).length, 4);
}));

test('a board counts one card, and a conversation merged twice at the same moment is merged once', onAStack(async (it) => {
  const { me } = it;
  const board = (await me('POST', '/boards', { name: 'All', shared: false, mode: 'list', filter: {} })).body.id;
  const counted = async (): Promise<number> => (await me('GET', '/boards')).body.find((b: { id: number }) => b.id === board).count;
  const [quote, thanks, meeting] = [await card(it, QUOTE), await card(it, THANKS), await card(it, MEETING)];
  assert.equal(await counted(), 4);
  const both = await Promise.all([[quote, thanks], [meeting, thanks]].map(([into, other]) => me('POST', `/emails/${into!.emailId}/merge`, { ids: [other!.emailId] })));
  assert.deepEqual(both.map(({ status }) => status), [200, 200]);
  const left = await cards(it);
  assert.equal(left.reduce((sum, { messages }) => sum + messages, 0), 4, 'every email is on one card');
  assert.equal(await counted(), left.length);
}));

test('the mailbox is told what a conversation merged is now: archived with the card, and put back once it leaves it', onAStack(async (it) => {
  const { stack, me, mailbox, software, due } = it;
  await saying(me, mailbox, ARCHIVE);
  const [quote, thanks] = [await card(it, QUOTE), await card(it, THANKS)];
  await move(me, thanks.emailId, 'closed');
  await due();
  await software();
  await merge(it, thanks, quote);
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack).map(({ folder }) => folder), ['Archive'], 'the card is solved, and so is the quote');
  await separate(it, quote);
  await due();
  await software();
  assert.deepEqual(whereIsTheQuote(stack).map(({ folder }) => folder), ['INBOX'], 'the quote is to sort again');
}));

test('conversations of two mailboxes are not merged', onAStack(async (it) => {
  const [quote, thanks] = [await card(it, QUOTE), await card(it, THANKS)];
  const { stack, me } = it;
  // A second mailbox, which holds the thanks: what matters is that it is another.
  const [other] = await stack.db.query<{ id: number }>(`INSERT INTO accounts (org_id, user_id, email, kind, shared, config_enc) SELECT org_id, user_id, 'support@corp.example', kind, shared, config_enc FROM accounts RETURNING id`);
  await stack.db.run('UPDATE threads SET account_id = $1 WHERE id = $2', [other!.id, thanks.id]);
  await stack.db.run('UPDATE emails SET account_id = $1 WHERE thread_ref = $2', [other!.id, thanks.id]);
  const refused = await me('POST', `/emails/${quote.emailId}/merge`, { ids: [thanks.emailId] });
  assert.deepEqual([refused.status, refused.body.code], [400, 'emails.mergeOneMailbox']);
}));

test('separated before the mailbox is told of the card, each conversation is again what the mailbox had been told of it', onAStack(async (it) => {
  const { stack, me, mailbox, software, due } = it;
  await saying(me, mailbox, ARCHIVE);
  const [quote, thanks, meeting] = [await card(it, QUOTE), await card(it, THANKS), await card(it, MEETING)];
  await move(me, thanks.emailId, 'closed');
  await due();
  await software();
  const toldOf = async ({ id }: Line): Promise<string | null> => (await stack.db.query<{ place: string | null }>('SELECT told_place AS place FROM threads WHERE id = $1', [id]))[0]!.place;
  for (const [into, other] of [[thanks, quote], [quote, thanks]] as const) {
    await merge(it, into, other);
    await separate(it, quote);
    assert.deepEqual([(await toldOfTheQuote(stack))!.place, await toldOf(thanks)], [null, 'archive'], 'saras archived the thanks alone: what the member archived by hand is not put back');
  }
  await merge(it, thanks, quote);
  await due();
  await software();
  await merge(it, thanks, meeting);
  await separate(it, thanks);
  assert.deepEqual([(await toldOfTheQuote(stack))!.place, await toldOf(meeting)], ['archive', null], 'the quote was archived with the card, the meeting not yet');
}));

test('a conversation merged while its mailbox puts it in the bin is not forgotten: its emails are on the card', onAStack(async (it) => {
  const { stack, me } = it;
  const [quote, thanks] = [await card(it, QUOTE), await card(it, THANKS)];
  await move(me, thanks.emailId, 'dropped');
  const [read] = await stack.db.query<{ thread: number; since: string; seen: string }>('SELECT id AS thread, tell_since::text AS since, now()::text AS seen FROM threads WHERE id = $1', [thanks.id]);
  await merge(it, quote, thanks);
  await told(stack.db, { ...read!, toldPlace: null }, { place: 'bin' });
  assert.equal(await forgetBinned(stack.db, [thanks.id]), 0);
  await separate(it, quote);
  assert.deepEqual([(await cards(it)).length, (await card(it, THANKS)).id], [4, thanks.id]);
}));

test('conversations are not merged while a reply in one of them is leaving', onAStack(async (it) => {
  const { me } = it;
  const [quote, thanks, meeting] = [await card(it, QUOTE), await card(it, THANKS), await card(it, MEETING)];
  await merge(it, thanks, meeting);
  await move(me, quote.emailId, 'closed');
  assert.equal((await me('POST', `/emails/${meeting.emailId}/send`, { html: '<p>Entendu.</p>', to: ['marc@partner.example'], cc: [] })).status, 200);
  for (const [into, other] of [[quote, thanks], [thanks, quote]] as const) {
    const refused = await me('POST', `/emails/${into.emailId}/merge`, { ids: [other.emailId] });
    assert.deepEqual([refused.status, refused.body.code], [409, 'emails.mergeLeaving']);
  }
  assert.equal((await me('POST', `/emails/${meeting.emailId}/undo-send`)).status, 200);
  assert.equal(await merge(it, quote, thanks), 3, 'taken back, it stops nothing');
}));

test('a fetch keeps nothing while conversations of its mailbox are merged: it waits, and neither waits for the other', onAStack(async (it) => {
  const { stack, me, mailbox } = it;
  stack.arrives('INBOX', marcAgain);
  let kept = false;
  const fetching = await stack.db.transaction(async (tx) => {
    await mergingIn(tx, mailbox);
    const answer = me('POST', `/mailboxes/${mailbox}/fetch`).then(() => (kept = true));
    await new Promise((resolve) => setTimeout(resolve, 500));
    assert.equal(kept, false);
    return { answer };
  });
  await fetching.answer;
  assert.equal((await card(it, THANKS)).messages, 2);
}));
