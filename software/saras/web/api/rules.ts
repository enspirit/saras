// Rules: what gives a thread its values without a member (decision 0071). The sorting lines are the one there is, a table of lines.
import type { RuleApplied, RuleKind, SortingLineGiven, SortingLine, SortingLineWritten, SortingLineTakenBack } from '../../shared/rule.ts';
import type { RulesOfEmail } from '../../shared/rules-of-email.ts';
import { api } from '../api.ts';
import { operation } from '../operation.ts';
import { kept } from '../kept.ts';

/** The sorting lines the member sees, kept by the browser between pages, until the member changes one (../kept.ts). */
export const readSortingLines: () => Promise<SortingLine[]> = kept('rules', () => api<SortingLine[]>('GET', '/sorting-lines'));
/** ReadRulesOfEmail: the rules that sorted the conversation of an email, and the headers they read. */
export const readRulesOfEmail = (emailId: number): Promise<RulesOfEmail> => api<RulesOfEmail>('GET', `/emails/${emailId}/rules`);
/** WriteSortingLine: what the threads a line speaks of are given, from now on and now, the rule applied. */
export const writeSortingLine = operation({ name: 'WriteSortingLine', forgets: ['rules'], call: (given: SortingLineGiven) => api<SortingLineWritten>('POST', '/sorting-lines', given) });
/** TakeBackSortingLine: what WriteSortingLine did, taken back where nobody changed it since. */
export const takeBackSortingLine = operation({ name: 'TakeBackSortingLine', forgets: ['rules'], call: (id: number, taken: SortingLineTakenBack) => api<RuleApplied>('POST', `/sorting-lines/${id}/take-back`, taken) });
/** ForgetSortingLine: a line taken away. */
export const forgetSortingLine = operation({ name: 'ForgetSortingLine', forgets: ['rules'], call: (id: number) => api('DELETE', `/sorting-lines/${id}`) });
/** ApplyRule: the rule gives now what it gives, to the threads it speaks of; how many it moved. */
export const applyRule = operation({ name: 'ApplyRule', forgets: ['rules'], call: (kind: RuleKind) => api<RuleApplied>('POST', `/rules/${kind}/apply`) });
