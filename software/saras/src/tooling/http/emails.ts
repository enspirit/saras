// Routes: the emails of the boxes, the addresses met in them, one email as it was written and its files, and the
// corrections of how they were sorted, and the title a member gives a thread. The operations are in domain/sorting; that emails
// are read, in domain/emails.
import type { Response } from 'express';
import type { AttachedFile } from '../../domain/model/mailbox.ts';
import { listEmails } from '../../domain/emails/list-emails.ts';
import { listKnownAddresses } from '../../domain/emails/list-known-addresses.ts';
import { readAttachedFile } from '../../domain/emails/read-attached-file.ts';
import { readEmailAsWritten } from '../../domain/emails/read-email-as-written.ts';
import { readEmail } from '../../domain/emails/read-email.ts';
import { run } from '../../domain/operation.ts';
import { Refusal } from '../../domain/refusal.ts';
import { moveEmail } from '../../domain/sorting/move-email.ts';
import { isStep } from '../../../shared/workflow.ts';
import { bulkMoveEmail } from '../../domain/sorting/bulk-move-email.ts';
import { mergeThreads } from '../../domain/sorting/merge-threads.ts';
import { separateThread } from '../../domain/sorting/separate-thread.ts';
import { nameThread } from '../../domain/sorting/name-thread.ts';
import { emailFor } from '../../domain/emails/state/emails.ts';
import { markEmailsRead } from '../../domain/emails/mark-emails-read.ts';
import { actorOf, done } from './route.ts';
import type { Handle, Route } from './route.ts';

const box: Handle = async ({ world }, req, res) => void res.json(await run(world, listEmails, actorOf(req), req.query.box, req.query.search));

/** What was typed in a line of recipients, which travels in the address as a search does. */
const known: Handle<{ search?: string }> = async ({ world }, req, res, { search }) => void res.json(await run(world, listKnownAddresses, actorOf(req), search));

const read: Handle = async ({ world }, req, res) => void res.json(await run(world, readEmail, actorOf(req), req.params.id));

/**
 * What an email shown as it was written may do, whatever its HTML says once rebuilt: run
 * nothing, ask no host for anything but an image (shown as a mail client shows it, decision
 * 0091), say nowhere where it is read from, send no form, and be no origin of ours. Its links
 * open in a tab of their own. It is the one answer a page of ours may frame.
 */
const AS_WRITTEN = {
  'content-security-policy': "sandbox allow-popups allow-popups-to-escape-sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data: https: http:; form-action 'none'; frame-ancestors 'self'",
  'x-frame-options': 'SAMEORIGIN',
  'referrer-policy': 'no-referrer',
};

const asWritten: Handle = async ({ world }, req, res) => void res.set(AS_WRITTEN).type('html').send(await run(world, readEmailAsWritten, actorOf(req), req.params.id));

/** The files a browser shows without running anything of them. Every other is saved, never opened: an HTML or SVG file would be a page of ours. */
const SHOWN = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'application/pdf', 'text/plain']);

/** A file name as a header carries it (RFC 5987). */
const named = (name: string): string => `filename*=UTF-8''${encodeURIComponent(name || 'file').replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`;

/** Hands a file over as it is saved, never opened: what an AI agent asks for. */
export const saved = (res: Response, { name, content }: Pick<AttachedFile, 'name' | 'content'>): void =>
  void res.set('content-disposition', `attachment; ${named(name)}`).type('application/octet-stream').send(content);

const file: Handle = async ({ world }, req, res) => {
  const { name, type, content } = await run(world, readAttachedFile, actorOf(req), req.params.id, req.params.index);
  const kind = type.split(';')[0]?.trim().toLowerCase() ?? '';
  const shown = SHOWN.has(kind);
  res.set('content-disposition', `${shown ? 'inline' : 'attachment'}; ${named(name)}`).type(shown ? kind : 'application/octet-stream').send(content);
};

const correctSorting: Handle = async ({ world }, req, res) => {
  const status = String(req.body.status);
  if (!isStep(status)) {
    // An email one may not see is not found, whatever else is wrong with the request.
    await emailFor(world.db, actorOf(req), req.params.id);
    throw new Refusal('invalid', 'emails.invalidStatus');
  }
  await run(world, moveEmail, actorOf(req), req.params.id, status);
  done(res);
};

const name: Handle<{ id: number; title?: string }> = async ({ world }, req, res, { id, title }) => {
  await run(world, nameThread, actorOf(req), id, title);
  done(res);
};

/** Conversations merged into the one of an email: each named by an email of it, in the body. */
const merge: Handle<{ id: number; ids: number[] }> = async ({ world }, req, res, { id, ids }) => void res.json(await run(world, mergeThreads, actorOf(req), id, ids));

const separate: Handle<{ id: number }> = async ({ world }, req, res, { id }) => {
  await run(world, separateThread, actorOf(req), id);
  done(res);
};

/** Several emails at once: which, in the body (ticked, or all of a view), never in the address. */
const correctSelection: Handle = async ({ world }, req, res) => void res.json(await run(world, bulkMoveEmail, actorOf(req), req.body.selection, req.body.status));

/** Emails read, or to be read again: which, in the body, never in the address. */
const markRead: Handle<{ ids: number[]; read: boolean }> = async ({ world }, req, res, given) => {
  await run(world, markEmailsRead, actorOf(req), given);
  done(res);
};

export const EMAILS: Route[] = [
  { method: 'get', path: '/emails', handle: box },
  { operation: 'ListKnownAddresses', handle: known },
  // Before the routes of one email, whose number would otherwise be read as "selection".
  { method: 'post', path: '/emails/selection/status', handle: correctSelection },
  { method: 'get', path: '/emails/:id', handle: read },
  { method: 'get', path: '/emails/:id/html', handle: asWritten },
  { method: 'get', path: '/emails/:id/attachments/:index', handle: file },
  { method: 'post', path: '/emails/:id/status', handle: correctSorting },
  { operation: 'NameThread', handle: name },
  { operation: 'MergeThreads', handle: merge },
  { operation: 'SeparateThread', handle: separate },
  { operation: 'MarkEmailsRead', handle: markRead },
];
