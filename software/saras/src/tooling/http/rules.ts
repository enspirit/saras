// Routes: the rules of the organisation, of which the sorting lines. The operations are in domain/rules;
// what each is given is checked against the type the specification gives it.
import type { SortingLineGiven, SortingLineTakenBack } from '../../../shared/rule.ts';
import { applyRule } from '../../domain/rules/apply-rule.ts';
import { forgetSortingLine } from '../../domain/rules/forget-sorting-line.ts';
import { listSortingLines } from '../../domain/rules/list-sorting-lines.ts';
import { readRulesOfEmail } from '../../domain/rules/read-rules-of-email.ts';
import { writeSortingLine } from '../../domain/rules/write-sorting-line.ts';
import { takeBackSortingLine } from '../../domain/rules/take-back-sorting-line.ts';
import { run } from '../../domain/operation.ts';
import { actorOf, done } from './route.ts';
import type { Handle, Route } from './route.ts';

const list: Handle = async ({ world }, req, res) => void res.json(await run(world, listSortingLines, actorOf(req)));

const ofEmail: Handle<{ id: number }> = async ({ world }, req, res, { id }) => void res.json(await run(world, readRulesOfEmail, actorOf(req), id));

const sort: Handle<SortingLineGiven> = async ({ world }, req, res, given) => void res.json(await run(world, writeSortingLine, actorOf(req), given));

const forget: Handle<{ id: number }> = async ({ world }, req, res, { id }) => {
  await run(world, forgetSortingLine, actorOf(req), id);
  done(res);
};

const takeBack: Handle<SortingLineTakenBack & { id: number }> = async ({ world }, req, res, { id, ...taken }) => void res.json(await run(world, takeBackSortingLine, actorOf(req), id, taken));

const apply: Handle<{ kind: string }> = async ({ world }, req, res, { kind }) => void res.json(await run(world, applyRule, actorOf(req), kind));

export const RULES: Route[] = [
  { operation: 'ListSortingLines', handle: list },
  { operation: 'ReadRulesOfEmail', handle: ofEmail },
  { operation: 'WriteSortingLine', handle: sort },
  { operation: 'ForgetSortingLine', handle: forget },
  { operation: 'TakeBackSortingLine', handle: takeBack },
  { operation: 'ApplyRule', handle: apply },
];
