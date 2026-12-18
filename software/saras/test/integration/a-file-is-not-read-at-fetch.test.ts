// Over IMAP a fetch reads nothing of the files a message carries (decision 0061): its structure
// says their name, their type and their size, and the text is read by its parts. Held against the
// IMAP server of the tests behind a relay that counts: what is kept of a message is what reading
// it whole keeps, the bytes of its files never travel, and the commands do not grow with the messages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { simpleParser } from 'mailparser';
import type { IncomingEmail } from '../../src/domain/model/email.ts';
import { createImapProvider } from '../../src/tooling/mail/imap.ts';
import { parsedToEmail } from '../../src/tooling/mail/imap/message.ts';
import { byShape } from '../../src/tooling/mail/imap/reader.ts';
import { countedImap } from '../support/counted-imap.ts';
import { startMailbox } from '../support/mailbox.ts';

const FILE = Buffer.alloc(150_000, 'saras ');
const base64 = (content: Buffer): string => content.toString('base64').replace(/(.{76})/g, '$1\r\n');
const part = (headers: string[], body: string): string[] => ['--mix', ...headers, '', body];
const pdf = (name = 'filename="devis.pdf"'): string[] => part(['Content-Type: application/pdf', `Content-Disposition: attachment; ${name}`, 'Content-Transfer-Encoding: base64'], base64(FILE));
const text = (said: string): string[] => part(['Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: quoted-printable'], said);
const message = (subject: string, parts: string[], more: string[] = []): string =>
  ['From: "Claire Martin" <claire@client.example>', 'To: me@corp.example', `Subject: ${subject}`, `Message-ID: <${subject}@client.example>`, ...more, 'MIME-Version: 1.0', 'Content-Type: multipart/mixed;', ' boundary="mix"', '', ...parts, '--mix--', ''].join('\r\n');

const BOTH = ['Content-Type: multipart/related; boundary="rel"', '', '--rel', 'Content-Type: multipart/alternative; boundary="alt"', '',
  '--alt', 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: quoted-printable', '', 'Bonjour, voici le devis de l=27=C3=A9t=C3=A9.',
  '--alt', 'Content-Type: text/html; charset=iso-8859-1', 'Content-Transfer-Encoding: quoted-printable', '', '<p>Bonjour, voici le devis de l=27=E9t=E9. <img src=3D"cid:logo@client"></p>', '--alt--',
  '--rel', 'Content-Type: image/png; name="logo.png"', 'Content-ID: <logo@client>', 'Content-Disposition: inline; filename="logo.png"', 'Content-Transfer-Encoding: base64', '', 'iVBORw0KGgo=', '--rel--'];

/** Messages that carry a file, of several shapes; and one that carries none. */
const RAW = [
  message('a-text-and-a-file', [...text('Le devis est joint, =C3=A0 bient=C3=B4t.'), ...pdf()], ['List-Id: <news.client.example>', 'References: <a@x> <b@x>', 'In-Reply-To: <b@x>']),
  message('html-with-its-image-and-two-files', [...part(BOTH, ''), ...pdf(), ...part(['Content-Type: text/plain; name="notes.txt"', 'Content-Disposition: attachment; filename="notes.txt"'], 'Total: 1200 EUR')]),
  message('a-file-named-oddly', [...text('Voir le fichier.'), ...pdf(`filename*=utf-8''devis%20%22%C3%A9t%C3%A9%22%0D%0AX-Injected%3A%20yes.pdf`)]),
  message('the-file-first', [...pdf(), ...text('Le texte vient apr=C3=A8s.')]),
  ['From: claire@client.example', 'To: me@corp.example', 'Subject: no-file', 'Message-ID: <no-file@client.example>', '', 'Bonjour.'].join('\r\n'),
];

/** What reading a message whole keeps of it, with the date it was read at left out: the messages say none. */
const kept = ({ date: _, ...email }: IncomingEmail) => email;
const sizesOf = (email: IncomingEmail): number[] => email.attachments.map((file) => file.size);

async function fetched(raws: string[]) {
  const { imap, smtp, imapAccount: at } = await startMailbox(raws.map((raw) => ({ raw })), {});
  for (const server of [imap.server, smtp.server]) server.unref();
  const relay = await countedImap(at.imapPort);
  const server = (port: number) => ({ host: '127.0.0.1', port, secure: false, user: at.username, pass: at.password });
  const provider = createImapProvider({ email: at.email, display_name: '' }, { imap: server(relay.port), smtp: server(at.smtpPort) });
  const ids = raws.map((_, i) => `1:${i + 1}`);
  const { emails } = await provider.reading((reader) => reader.read('INBOX', ids));
  return { emails, asked: relay.turn(), received: relay.received(), provider };
}

test('what is kept of a message that carries files is what reading it whole keeps: its text, its HTML with its images, and of each file its name, its type and its size', async () => {
  const { emails } = await fetched(RAW);
  for (const [i, raw] of RAW.entries()) {
    const whole = { ...parsedToEmail(await simpleParser(raw), `1:${i + 1}`), read: false };
    const sizeless = (email: IncomingEmail) => ({ ...kept(email), attachments: email.attachments.map(({ size: _, ...file }) => file) });
    assert.deepEqual(sizeless(emails[i]!), sizeless(whole), whole.subject);
    sizesOf(whole).forEach((size, at) => assert.ok(Math.abs(sizesOf(emails[i]!)[at]! - size) <= 3, `${whole.subject}: the size of file ${at}, within what base64 pads`));
  }
  assert.match(emails[1]!.bodyHtml, /src="data:image\/png;base64,iVBORw0KGgo="/, 'the image the text shows is read');
  assert.deepEqual(emails[1]!.attachments.map((file) => file.name), ['logo.png', 'devis.pdf', 'notes.txt']);
  assert.equal(emails[2]!.attachments[0]!.name, 'devis "été"\r\nX-Injected: yes.pdf', 'a name is a name, and ends no header');
});

test('no byte of a file travels: five messages and 600,000 bytes of files are read in a few thousand', async () => {
  const { received, asked } = await fetched(RAW);
  assert.ok(received < 20_000, `${received} bytes were received`);
  assert.deepEqual(asked, { connections: 1, searches: 0, fetches: 5 }, 'the structures, the message without a file whole, and one command a shape');
});

test('fifty messages that carry a file are read in two commands, as five are', async () => {
  const fifty = Array.from({ length: 50 }, (_, i) => message(`m${i}`, [...text(`Message ${i}.`), ...part(['Content-Type: application/pdf', 'Content-Disposition: attachment; filename="f.pdf"', 'Content-Transfer-Encoding: base64'], base64(FILE.subarray(0, 40_000)))]));
  const { emails, asked, received } = await fetched(fifty);
  assert.deepEqual(emails.map((email) => [email.subject, email.bodyText, email.attachments[0]!.name]), fifty.map((_, i) => [`m${i}`, `Message ${i}.`, 'f.pdf']));
  assert.deepEqual(asked, { connections: 1, searches: 0, fetches: 2 });
  assert.ok(received < 100_000, `${received} bytes were received, of 2,700,000 held`);
});

test('a file is still handed over when a member asks for it, whole', async () => {
  const { provider } = await fetched(RAW.slice(0, 1));
  const file = await provider.files!({ providerId: '1:1', folder: 'INBOX' }, [{ place: 0 }]).then(([one]) => one);
  assert.deepEqual([file!.name, file!.type, file!.content.equals(FILE)], ['devis.pdf', 'application/pdf', true]);
});

test('the messages of the three most common shapes are read by their parts, a command each; those of any other shape, whole', () => {
  const plans = [{ uid: 1, parts: ['1'] }, { uid: 2, parts: ['1'] }, { uid: 3, parts: ['1.1', '1.2'] }, { uid: 4, parts: ['2'] }, { uid: 5, parts: ['2'] }, { uid: 6, parts: ['3'] }, { uid: 7, parts: null }, { uid: 8, parts: ['1.1', '1.2'] }];
  const { shapes, whole } = byShape(plans);
  assert.deepEqual([...shapes], [['1', [1, 2]], ['1.1,1.2', [3, 8]], ['2', [4, 5]]]);
  assert.deepEqual(whole, [6, 7]);
});
