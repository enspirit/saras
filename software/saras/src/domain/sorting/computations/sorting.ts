// Pure decisions about where an email stands.
import { accept, refuse } from '../../refusal.ts';
import { isStep } from '../../../../shared/workflow.ts';
import type { Verdict } from '../../refusal.ts';

/** A move is to a step of the workflow, from any step: nothing forbids a move, the workflow only names the natural ones. */
export const mayMoveTo = (status: unknown): Verdict<true> => (isStep(status) ? accept(true) : refuse('invalid', 'emails.invalidStatus'));

/** The title a member gives a thread, without the spaces around it: none, when nothing is left, and its subject is shown again. */
export const titleGiven = (given: unknown): string | null => (typeof given === 'string' && given.trim() ? given.trim() : null);
