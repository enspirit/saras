// Routes: what an AI agent asks, with the key to a board a member gave it (decision 0160). They know no session, and no route
// of a member knows a key: a key opens what is here, and nothing else.
import type { RequestHandler } from 'express';
import { keysAllowed, opens } from '../../domain/delegating/computations/board-keys.ts';
import { listDelegatedConversations } from '../../domain/delegating/list-delegated-conversations.ts';
import { proposeDelegatedReply } from '../../domain/delegating/propose-delegated-reply.ts';
import { readDelegatedBoard } from '../../domain/delegating/read-delegated-board.ts';
import { readDelegatedConversation } from '../../domain/delegating/read-delegated-conversation.ts';
import { readDelegatedFile } from '../../domain/delegating/read-delegated-file.ts';
import { setDelegatedValue } from '../../domain/delegating/set-delegated-value.ts';
import { keyWith } from '../../domain/delegating/state/board-keys.ts';
import { run } from '../../domain/operation.ts';
import { accepted } from '../../domain/refusal.ts';
import type { World } from '../../domain/world.ts';
import { saved } from './emails.ts';
import { delegateOf, done } from './route.ts';
import type { Handle, Route } from './route.ts';

/** Lets an agent through when its key opens its board now, and says who gave it and what it opens. */
export const agentsOnly = ({ db }: World): RequestHandler => async (req, _res, next) => {
  const secret = /^Bearer (.+)$/.exec(String(req.headers.authorization ?? ''))?.[1];
  const found = secret ? await keyWith(db, secret) : undefined;
  accepted(opens(found?.state));
  accepted(keysAllowed(found!.delegate.actor.organization));
  req.delegate = found!.delegate;
  next();
};

const board: Handle = async ({ world }, req, res) => void res.json(await run(world, readDelegatedBoard, delegateOf(req)));

const list: Handle<{ search?: string; most?: number }> = async ({ world }, req, res, asked) => void res.json(await run(world, listDelegatedConversations, delegateOf(req), asked));

const read: Handle<{ id: number; whole?: boolean }> = async ({ world }, req, res, { id, whole }) => void res.json(await run(world, readDelegatedConversation, delegateOf(req), id, whole));

const file: Handle<{ id: number; index: number }> = async ({ world }, req, res, { id, index }) => saved(res, await run(world, readDelegatedFile, delegateOf(req), id, index));

const propose: Handle<{ id: number; text: string }> = async ({ world }, req, res, { id, text }) => void res.status(201).json(await run(world, proposeDelegatedReply, delegateOf(req), id, text));

const set: Handle<{ id: number; key: string; value: string | null }> = async ({ world }, req, res, { id, key, value }) => {
  await run(world, setDelegatedValue, delegateOf(req), id, key, value);
  done(res);
};

export const AGENTS: Route[] = [
  { operation: 'ReadDelegatedBoard', handle: board, for: 'agents' },
  { operation: 'ListDelegatedConversations', handle: list, for: 'agents' },
  { operation: 'ReadDelegatedConversation', handle: read, for: 'agents' },
  { operation: 'ReadDelegatedFile', handle: file, for: 'agents' },
  { operation: 'ProposeDelegatedReply', handle: propose, for: 'agents' },
  { operation: 'SetDelegatedValue', handle: set, for: 'agents' },
];
