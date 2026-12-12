// Routes: writing an email that answers none, keeping it as a draft, sending it, taking it back or hurrying it, dropping it, and the files attached to it.
// The operations are in domain/composing: a route translates the request and calls one.
import type { Request } from 'express';
import { attachFileToNewEmail } from '../../domain/composing/attach-file-to-new-email.ts';
import { discardNewEmail } from '../../domain/composing/discard-new-email.ts';
import { readNewEmail } from '../../domain/composing/read-new-email.ts';
import { removeFileFromNewEmail } from '../../domain/composing/remove-file-from-new-email.ts';
import { saveNewEmailAsDraft } from '../../domain/composing/save-new-email-as-draft.ts';
import { sendNewEmail } from '../../domain/composing/send-new-email.ts';
import { sendNewEmailNow } from '../../domain/composing/send-new-email-now.ts';
import { undoSendNewEmail } from '../../domain/composing/undo-send-new-email.ts';
import { addressesGiven, clipped } from '../../domain/given.ts';
import type { NewEmailGiven } from '../../domain/model/new-email.ts';
import { run } from '../../domain/operation.ts';
import { deliverWhenDue } from '../leaving.ts';
import { actorOf, done } from './route.ts';
import type { Handle, Route } from './route.ts';

/** The longest subject kept: a line of a header holds no more. */
const SUBJECT_AT_MOST = 250;

const newEmailGiven = (req: Request): NewEmailGiven => ({
  mailboxId: req.body.mailboxId,
  subject: clipped(req.body.subject, SUBJECT_AT_MOST),
  html: req.body.html,
  to: addressesGiven(req.body.to),
  cc: addressesGiven(req.body.cc),
  bcc: addressesGiven(req.body.bcc),
  step: req.body.step,
  attributes: req.body.attributes,
});

const read: Handle = async ({ world }, req, res) => void res.json(await run(world, readNewEmail, actorOf(req)));

const saveAsDraft: Handle = async ({ world }, req, res) => {
  await run(world, saveNewEmailAsDraft, actorOf(req), newEmailGiven(req));
  done(res);
};

/** The new email is leaving: this server hands it over when its time is up, and the clock of any server if this one stopped meanwhile. */
const send: Handle = async ({ world }, req, res) => {
  const leaving = await run(world, sendNewEmail, actorOf(req), newEmailGiven(req));
  deliverWhenDue(world, leaving.leavesAt, 'newEmail');
  res.json({ ok: true, ...leaving });
};

const undoSend: Handle = async ({ world }, req, res) => {
  await run(world, undoSendNewEmail, actorOf(req));
  done(res);
};

const sendNow: Handle = async ({ world }, req, res) => void res.json({ ok: true, ...(await run(world, sendNewEmailNow, actorOf(req))) });

const discard: Handle = async ({ world }, req, res) => {
  await run(world, discardNewEmail, actorOf(req));
  done(res);
};

const attachFile: Handle = async ({ world }, req, res) => {
  const { name, type, content } = req.body;
  res.status(201).json({ ok: true, file: await run(world, attachFileToNewEmail, actorOf(req), { name, type, content }) });
};

const removeFile: Handle = async ({ world }, req, res) => {
  await run(world, removeFileFromNewEmail, actorOf(req), req.body.fileId);
  done(res);
};

export const COMPOSING: Route[] = [
  { operation: 'ReadNewEmail', handle: read },
  { operation: 'SaveNewEmailAsDraft', handle: saveAsDraft },
  { operation: 'SendNewEmail', handle: send },
  { operation: 'UndoSendNewEmail', handle: undoSend },
  { operation: 'SendNewEmailNow', handle: sendNow },
  { operation: 'DiscardNewEmail', handle: discard },
  { operation: 'AttachFileToNewEmail', handle: attachFile },
  { operation: 'RemoveFileFromNewEmail', handle: removeFile },
];
