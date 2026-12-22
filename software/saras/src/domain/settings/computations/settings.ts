// Pure decisions about settings.
import { WRITING } from '../../../../shared/organization.ts';
import type { Writing } from '../../../../shared/organization.ts';
import { FURNISHED_ATTRIBUTES, FURNISHED_REPLIES, FURNISHED_RULES, repliesOf, rulesOf } from '../../../../shared/furnishing.ts';
import type { Furnishing } from '../../../../shared/furnishing.ts';
import { isWorkflow } from '../../../../shared/workflow.ts';
import type { WorkflowKey } from '../../../../shared/workflow.ts';
import { accept, refuse } from '../../refusal.ts';
import type { Verdict } from '../../refusal.ts';
import { clipped } from '../../given.ts';

/** ReqPre of choosing a model: it is named "provider/model", or not at all (then the one above applies). */
export function modelGiven(value: unknown): Verdict<string | null> {
  const model = clipped(value, 200);
  if (model && !/^[\w.:-]+\/[\w.:-]+$/.test(model)) return refuse('invalid', 'settings.invalidModel');
  return accept(model || null);
}

/** ReqPre of ChooseWriting: on demand, at fetch, or at fetch and filed in the mailbox. Nothing sends by itself. */
export const writingGiven = (value: unknown): Verdict<Writing> => (WRITING.includes(value as Writing) ? accept(value as Writing) : refuse('invalid', 'organization.invalidWriting'));

/** ReqPre of ChooseWorkflow: one of the workflows saras offers. */
export const workflowGiven = (value: unknown): Verdict<WorkflowKey> => (isWorkflow(value) ? accept(value) : refuse('invalid', 'organization.invalidWorkflow'));

/** What ApplyFurnishing applies of a furnishing: the workflow, the attributes, the rules, what a board splits by, and the replies. */
export type FurnishingApplied = Pick<Furnishing, 'workflow' | 'attributes' | 'rules' | 'split' | 'replies'>;

/** Of what is given as a list, what is known, each once and in the order it is offered; nothing, when something of it is not known or it is no list. */
const known = <T extends string>(offered: readonly T[], given: unknown): T[] | undefined =>
  Array.isArray(given) && given.every((one) => offered.includes(one)) ? offered.filter((one) => given.includes(one)) : undefined;

/**
 * ReqPre of ApplyFurnishing: a workflow saras offers, attributes it furnishes, and rules it furnishes, none when none is said. A rule
 * its attributes do not allow is refused: putting newsletters aside goes with the type. So is a split by what is not asked for, and a reply of a category without the category.
 */
export function furnishingGiven(given: { workflow?: unknown; attributes?: unknown; rules?: unknown; split?: unknown; replies?: unknown }): Verdict<FurnishingApplied> {
  const attributes = known(FURNISHED_ATTRIBUTES, given.attributes);
  const rules = known(FURNISHED_RULES, given.rules ?? []);
  if (!isWorkflow(given.workflow)) return refuse('invalid', 'organization.invalidWorkflow');
  const split = attributes?.find((attribute) => attribute === given.split) ?? null;
  if (!attributes || !rules || rules.some((rule) => !rulesOf(attributes).includes(rule))) return refuse('invalid', 'organization.invalidFurnishing');
  const replies = known(FURNISHED_REPLIES, given.replies ?? []);
  if ((given.split ?? null) !== split || !replies || replies.some((reply) => !repliesOf(attributes).includes(reply))) return refuse('invalid', 'organization.invalidFurnishing');
  return accept({ workflow: given.workflow, attributes, rules, split, replies });
}
