// Pure decisions about where an email stands.
import type { EmailStatus } from '../../model/email.ts';
import { accept, refuse } from '../../refusal.ts';
import { isStep } from '../../../../shared/workflow.ts';
import type { Verdict } from '../../refusal.ts';

/** DomPre of the three corrections a member may make to the sorting: the email is not replied. */
/** A move is to a step of the workflow, from any step: nothing forbids a move, the workflow only names the natural ones. */
export const mayMoveTo = (status: unknown): Verdict<true> => (isStep(status) ? accept(true) : refuse('invalid', 'emails.invalidStatus'));
