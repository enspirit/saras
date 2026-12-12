// A list of threads is ordered by when somebody else last wrote in each, and a thread says whether
// its newest email is ours: sent by the mailbox, or the copy it received of what it sent (doc/7-us-and-them.md).
// An answer of ours leaves its thread where it was in the list (decision 0048), and the thread says who
// wrote that answer and when, as it says when it began (decision 0049).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient, signUp } from '../support/client.ts';
import type { ApiClient } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

interface Line { id: number; subject: string; snippet: string; date: string; started: string; lastFromName: string; lastFromAddr: string; lastDate: string; lastIsOurs: boolean }

const soon = (minutes: number): string => new Date(Date.now() + minutes * 60_000).toUTCString();

/** An email of the conversation of the quote, or of another when `answers` is null: who wrote it, where from, and what. */
const written = (from: string, id: string, minutes: number, text: string, answers: string | null = '<devis-1@client.example>'): string[] => [
  `From: ${from}`, 'To: me@corp.example', `Subject: ${answers ? 'Re: Demande de devis pour 20 licences' : 'Autre chose'}`, `Message-ID: <${id}>`,
  ...(answers ? [`References: ${answers}`, `In-Reply-To: ${answers}`] : []), `Date: ${soon(minutes)}`, 'Content-Type: text/plain; charset=utf-8', '', text,
];

const threads = async (me: ApiClient): Promise<Line[]> => (await me('GET', '/threads?box=all')).body.threads;
const order = async (me: ApiClient): Promise<number[]> => (await threads(me)).map((t) => t.id);
const quote = async (me: ApiClient): Promise<Line> => (await threads(me)).find((t) => /devis/.test(t.subject))!;

/** A mailbox fetched, where somebody else wrote after the quote: its thread is not the most recent. */
async function begun(): Promise<{ stack: Stack; me: ApiClient; arrives: (folder: string, lines: string[]) => Promise<unknown> }> {
  const stack = await startStack();
  const me = createClient(() => stack.url);
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  const mailbox = await connectInbox(me, stack.imapAccount);
  const arrives = async (folder: string, lines: string[]): Promise<unknown> => (await stack.arrives(folder, lines), me('POST', `/mailboxes/${mailbox}/fetch`));
  await arrives('INBOX', written('paul@autre.example', 'autre@autre.example', 1, 'Bonjour.', null));
  return { stack, me, arrives };
}

test('an answer of ours leaves its thread where it was in the list, and is told as ours', async () => {
  const { stack, me, arrives } = await begun();
  try {
    const [before, thread] = [await order(me), await quote(me)];
    assert.ok(!thread.lastIsOurs && before[0] !== thread.id, 'a thread somebody else wrote last, and not the most recent');
    await arrives('Sent', written('"Moi Test" <me@corp.example>', 'reponse@corp.example', 2, 'Voici notre offre.'));
    const answered = await quote(me);
    assert.deepEqual([answered.lastIsOurs, answered.date, answered.snippet], [true, thread.date, 'Voici notre offre.'], 'it tells our answer, and is dated from the email answered');
    assert.deepEqual(await order(me), before, 'answering moved it neither up nor down');
    assert.deepEqual([answered.started, answered.lastFromName, answered.lastFromAddr, answered.lastDate > answered.date], [thread.started, 'Moi Test', 'me@corp.example', true], 'it began when it did, and says who wrote last, and when');
  } finally {
    await stack.stop();
  }
});

test('the copy the mailbox received of what it sent is ours too; an email from its address that it did not send is theirs, as when somebody else writes again', async () => {
  const { stack, me, arrives } = await begun();
  try {
    const [before, thread] = [await order(me), await quote(me)];
    await arrives('Sent', written('"Moi Test" <me@corp.example>', 'reponse@corp.example', 2, 'Voici notre offre.'));
    await arrives('INBOX', written('"Moi Test" <ME@corp.example>', 'reponse@corp.example', 3, 'Voici notre offre, en copie.'));
    assert.deepEqual([(await quote(me)).lastIsOurs, (await quote(me)).snippet, await order(me)], [true, 'Voici notre offre, en copie.', before], 'ours by the Message-ID of what was sent, and the thread where it was');
    await arrives('INBOX', written('"Le scanner" <me@corp.example>', 'scan@corp.example', 4, 'Un document numérisé.'));
    assert.deepEqual([(await quote(me)).lastIsOurs, (await order(me))[0]], [false, thread.id], 'the mailbox did not send it: theirs, whatever its address, and the thread is the most recent');
    await arrives('INBOX', written('"Claire Martin" <claire@client.example>', 'devis-2@client.example', 5, 'Merci, pouvez-vous ajouter 5 licences ?'));
    assert.deepEqual([(await quote(me)).lastIsOurs, (await order(me))[0]], [false, thread.id], 'she writes again: the thread is the most recent');
  } finally {
    await stack.stop();
  }
});
