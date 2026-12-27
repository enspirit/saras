// Routes: the mailboxes of an organisation. The operations are in domain/mailboxes.
import { clipped } from '../../domain/given.ts';
import { chooseArchiveFolder } from '../../domain/mailboxes/choose-archive-folder.ts';
import { chooseWatchedFolder } from '../../domain/mailboxes/choose-watched-folder.ts';
import { beginHostSignIn } from '../../domain/mailboxes/begin-host-sign-in.ts';
import { connectMailboxByHostSignIn } from '../../domain/mailboxes/connect-mailbox-by-host-sign-in.ts';
import { connectMailboxByServers } from '../../domain/mailboxes/connect-mailbox-by-servers.ts';
import { changeMailboxServers } from '../../domain/mailboxes/change-mailbox-servers.ts';
import { disconnectMailbox } from '../../domain/mailboxes/disconnect-mailbox.ts';
import { fetchMailboxFromTheTop } from '../../domain/mailboxes/fetch-mailbox-from-the-top.ts';
import { fetchMailboxNow } from '../../domain/mailboxes/fetch-mailbox-now.ts';
import { nameMailbox } from '../../domain/mailboxes/name-mailbox.ts';
import { listMailFolders } from '../../domain/mailboxes/list-mail-folders.ts';
import { renewMailboxPassword } from '../../domain/mailboxes/renew-mailbox-credentials.ts';
import { shareMailbox } from '../../domain/mailboxes/share-mailbox.ts';
import { listMailboxes } from '../../domain/mailboxes/list-mailboxes.ts';
import { readMailboxServers } from '../../domain/mailboxes/read-mailbox-servers.ts';
import { run } from '../../domain/operation.ts';
import { Refusal } from '../../domain/refusal.ts';
import { errorMessage } from '../errors.ts';
import { isSignInPage } from '../mail/hosts.ts';
import { lookupMailHost } from '../mail/lookup.ts';
import type { MessageCode } from '../messages.ts';
import { actorOf, done } from './route.ts';
import type { Handle, Route } from './route.ts';

const list: Handle = async ({ world }, req, res) => void res.json(await run(world, listMailboxes, actorOf(req)));

const connectByServers: Handle = async ({ world }, req, res) => void res.status(201).json({ id: (await run(world, connectMailboxByServers, actorOf(req), req.body)).id });

/** Who hosts the mail of an address, from its domain's MX records: the connection page uses it to propose the right way in. */
const mailHost: Handle = async (_http, req, res) => void res.json(await lookupMailHost(clipped(req.query.email, 320)));

const folders: Handle = async ({ world }, req, res) => void res.json(await run(world, listMailFolders, actorOf(req), req.params.id));

const watchFolder: Handle = async ({ world }, req, res) => {
  const folder = await run(world, chooseWatchedFolder, actorOf(req), req.params.id, req.body);
  res.json({ ok: true, folder: folder.id, folderName: folder.name });
};

const renewByPassword: Handle = async ({ world }, req, res) => {
  await run(world, renewMailboxPassword, actorOf(req), req.params.id, req.body.password);
  done(res);
};

const servers: Handle = async ({ world }, req, res) => void res.json(await run(world, readMailboxServers, actorOf(req), req.params.id));

const changeServers: Handle = async ({ world }, req, res) => {
  await run(world, changeMailboxServers, actorOf(req), req.params.id, req.body);
  done(res);
};

const name: Handle = async ({ world }, req, res) => {
  await run(world, nameMailbox, actorOf(req), req.params.id, req.body.displayName);
  done(res);
};

const archiveFolder: Handle = async ({ world }, req, res) => void res.json(await run(world, chooseArchiveFolder, actorOf(req), req.params.id, req.body ?? {}));

const share: Handle = async ({ world }, req, res) => {
  await run(world, shareMailbox, actorOf(req), req.params.id);
  done(res);
};

const disconnect: Handle = async ({ world }, req, res) => {
  await run(world, disconnectMailbox, actorOf(req), req.params.id);
  done(res);
};

const fetchNow: Handle = async ({ world }, req, res) => void res.json(await run(world, fetchMailboxNow, actorOf(req), req.params.id));
const fetchFromTheTop: Handle = async ({ world }, req, res) => void res.json(await run(world, fetchMailboxFromTheTop, actorOf(req), req.params.id));

/** The browser leaves saras here: for the sign-in page of a mail host, whatever was asked, and for nowhere else. */
const signInAtHost: Handle = async ({ world }, req, res) => {
  const address = await run(world, beginHostSignIn, actorOf(req), req.user.sid, String(req.params.kind), req.query.shared === '1', req.query.renew);
  if (!isSignInPage(world.config.mailHostsStandIn, address)) throw new Error('a member is sent to the sign-in page of a mail host, and nowhere else');
  res.redirect(address);
};

/** Where the member lands after the host: the outcome travels in the URL, as a message code and its technical detail when there is one. */
const backToMailboxes = (code?: MessageCode, detail = ''): string => `/#/mailboxes${code ? `?error=${encodeURIComponent(code)}&detail=${encodeURIComponent(detail)}` : ''}`;

const backFromHost: Handle = async ({ world, fetchImpl }, req, res) => {
  const { state, code, error } = req.query;
  try {
    await run(world, connectMailboxByHostSignIn, actorOf(req), req.user.sid, { kind: String(req.params.kind), remembered: req.user.oauth_state, state, code, error }, fetchImpl);
    res.redirect(backToMailboxes());
  } catch (e) {
    if (e instanceof Refusal) res.redirect(backToMailboxes(e.problem.code, String(e.problem.params.detail ?? '')));
    else res.redirect(backToMailboxes('oauth.failed', errorMessage(e)));
  }
};

export const MAILBOXES: Route[] = [
  { method: 'get', path: '/mailboxes', handle: list },
  { method: 'post', path: '/mailboxes/imap', handle: connectByServers },
  { method: 'get', path: '/mail/host', handle: mailHost },
  { method: 'get', path: '/mailboxes/:id/folders', handle: folders },
  { method: 'put', path: '/mailboxes/:id/folder', handle: watchFolder },
  { method: 'put', path: '/mailboxes/:id/password', handle: renewByPassword },
  { method: 'get', path: '/mailboxes/:id/servers', handle: servers },
  { method: 'put', path: '/mailboxes/:id/servers', handle: changeServers },
  { method: 'put', path: '/mailboxes/:id/name', handle: name },
  { method: 'put', path: '/mailboxes/:id/archive-folder', handle: archiveFolder },
  { method: 'put', path: '/mailboxes/:id/shared', handle: share },
  { method: 'delete', path: '/mailboxes/:id', handle: disconnect },
  { method: 'post', path: '/mailboxes/:id/fetch', handle: fetchNow },
  { method: 'post', path: '/mailboxes/:id/fetch-from-the-top', handle: fetchFromTheTop },
  { method: 'get', path: '/oauth/:kind/start', handle: signInAtHost },
  { method: 'get', path: '/oauth/:kind/callback', handle: backFromHost },
];
