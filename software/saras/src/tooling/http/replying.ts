// Routes: writing a reply with the AI's help, sending it, keeping it as a draft, and discarding that. The operations
// are in domain/replying: a route translates the request and calls one.
import type { Request } from 'express';
import type { Proposal } from '../../../shared/reply.ts';
import { addressesGiven } from '../../domain/given.ts';
import { run } from '../../domain/operation.ts';
import type { Operation } from '../../domain/operation.ts';
import { Refusal } from '../../domain/refusal.ts';
import { checkTypos } from '../../domain/replying/check-typos.ts';
import { discardDraft } from '../../domain/replying/discard-draft.ts';
import { requestProposals } from '../../domain/replying/request-proposals.ts';
import { improveStyle } from '../../domain/replying/improve-style.ts';
import { saveReplyAsDraft } from '../../domain/replying/save-reply-as-draft.ts';
import { sendReply } from '../../domain/replying/send-reply.ts';
import { writeWithPrompt } from '../../domain/replying/write-with-prompt.ts';
import { emailFor } from '../../domain/emails/state/emails.ts';
import type { Actor } from '../../domain/world.ts';
import { actorOf } from './route.ts';
import type { Handle, Route } from './route.ts';

/** The help asked for says which of the three operations it is. */
const ASSISTANCE: Record<string, Operation<'within_call', [Actor, { emailId: unknown; html: unknown; promptId: unknown }], Proposal>> = { typos: checkTypos, style: improveStyle, prompt: writeWithPrompt };

const assist: Handle = async ({ world }, req, res) => {
  const help = Object.hasOwn(ASSISTANCE, String(req.body.action)) ? ASSISTANCE[String(req.body.action)] : undefined;
  if (!help) {
    // An email one may not see is not found, whatever else is wrong with the request.
    await emailFor(world.db, actorOf(req), req.params.id);
    throw new Refusal('invalid', 'assist.invalidAction');
  }
  res.status(201).json(await run(world, help, actorOf(req), { emailId: req.params.id, html: req.body.html, promptId: req.body.promptId }));
};

const replyGiven = (req: Request) => ({
  emailId: req.params.id,
  html: req.body.html,
  to: addressesGiven(req.body.to),
  cc: addressesGiven(req.body.cc),
  bcc: addressesGiven(req.body.bcc),
  proposalId: Number(req.body.proposalId) || 0,
  markAs: req.body.markAs,
});

const send: Handle = async ({ world }, req, res) => void res.json({ ok: true, ...(await run(world, sendReply, actorOf(req), replyGiven(req))) });

const saveAsDraft: Handle = async ({ world }, req, res) => void res.json({ ok: true, ...(await run(world, saveReplyAsDraft, actorOf(req), replyGiven(req))) });

const discard: Handle = async ({ world }, req, res) => {
  await run(world, discardDraft, actorOf(req), req.params.id);
  res.json({ ok: true });
};

/** A member asks for the proposals of a mailbox now: the software writes them, as the mailbox's owner. */
const request: Handle = async ({ world }, req, res) => void res.json({ error: await run(world, requestProposals, actorOf(req), req.params.id) });

export const REPLYING: Route[] = [
  { method: 'post', path: '/emails/:id/assist', handle: assist },
  { method: 'post', path: '/emails/:id/send', handle: send },
  { method: 'post', path: '/emails/:id/save-as-draft', handle: saveAsDraft },
  { method: 'post', path: '/emails/:id/discard-draft', handle: discard },
  { operation: 'RequestProposals', handle: request },
];
