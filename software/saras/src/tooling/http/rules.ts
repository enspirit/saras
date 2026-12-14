// Routes: the rules of the organisation, of which the senders. The operations are in domain/rules;
// what each is given is checked against the type the specification gives it.
import type { SenderGiven, SenderTakenBack } from '../../../shared/rule.ts';
import { applyRule } from '../../domain/rules/apply-rule.ts';
import { forgetSender } from '../../domain/rules/forget-sender.ts';
import { listSenders } from '../../domain/rules/list-senders.ts';
import { sortSender } from '../../domain/rules/sort-sender.ts';
import { takeBackSender } from '../../domain/rules/take-back-sender.ts';
import { run } from '../../domain/operation.ts';
import { actorOf, done } from './route.ts';
import type { Handle, Route } from './route.ts';

const list: Handle = async ({ world }, req, res) => void res.json(await run(world, listSenders, actorOf(req)));

const sort: Handle<SenderGiven> = async ({ world }, req, res, given) => void res.json(await run(world, sortSender, actorOf(req), given));

const forget: Handle<{ id: number }> = async ({ world }, req, res, { id }) => {
  await run(world, forgetSender, actorOf(req), id);
  done(res);
};

const takeBack: Handle<SenderTakenBack & { id: number }> = async ({ world }, req, res, { id, ...taken }) => void res.json(await run(world, takeBackSender, actorOf(req), id, taken));

const apply: Handle<{ kind: string }> = async ({ world }, req, res, { kind }) => void res.json(await run(world, applyRule, actorOf(req), kind));

export const RULES: Route[] = [
  { operation: 'ListSenders', handle: list },
  { operation: 'SortSender', handle: sort },
  { operation: 'ForgetSender', handle: forget },
  { operation: 'TakeBackSender', handle: takeBack },
  { operation: 'ApplyRule', handle: apply },
];
